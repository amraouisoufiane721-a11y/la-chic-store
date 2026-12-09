import { SEED_CATEGORIES, SEED_PRODUCTS } from '../../src/lib/seedData';
import { DEFAULT_SETTINGS } from '../../src/lib/config';
import type { Category, Product, StoreSettings } from '../../src/lib/types';
import { HttpError } from './http';
import {
  asRecord,
  slugify,
  uniqueSlug,
  validateCategoryFields,
  validateProductFields,
  validateSettingsPatch,
} from './validate';
import { ConflictError, deleteOwnPublicObject, getObject, isOwnPublicUrl, putObject } from './store';

export const CATALOG_PATH = 'catalog/catalog.json';
const MAX_IMPORT_HASHES = 50;

/** Document complet, stocké dans le store public. `imports` ne sort jamais vers les visiteurs. */
export interface CatalogDoc {
  version: number;
  updatedAt: string;
  products: Product[];
  categories: Category[];
  settings: StoreSettings;
  imports: string[];
}

export interface PublicCatalog {
  version: number;
  updatedAt: string;
  products: Product[];
  categories: Category[];
  settings: StoreSettings;
}

export function seedDoc(): CatalogDoc {
  return {
    version: 0,
    updatedAt: new Date(0).toISOString(),
    products: structuredClone(SEED_PRODUCTS),
    categories: structuredClone(SEED_CATEGORIES),
    settings: { ...DEFAULT_SETTINGS },
    imports: [],
  };
}

export function publicView(doc: CatalogDoc): PublicCatalog {
  return {
    version: doc.version,
    updatedAt: doc.updatedAt,
    products: doc.products,
    categories: doc.categories,
    settings: doc.settings,
  };
}

function parseDoc(body: Buffer): CatalogDoc {
  const raw = JSON.parse(body.toString('utf8')) as Partial<CatalogDoc>;
  return {
    version: typeof raw.version === 'number' ? raw.version : 0,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date(0).toISOString(),
    products: Array.isArray(raw.products) ? raw.products : [],
    categories: Array.isArray(raw.categories) ? raw.categories : [],
    settings: { ...DEFAULT_SETTINGS, ...(raw.settings ?? {}) },
    imports: Array.isArray(raw.imports) ? raw.imports : [],
  };
}

export async function readCatalog(fresh = false): Promise<{ doc: CatalogDoc; etag: string | null }> {
  const obj = await getObject('public', CATALOG_PATH, fresh);
  if (!obj) return { doc: seedDoc(), etag: null };
  return { doc: parseDoc(obj.body), etag: obj.etag };
}

async function writeCatalog(doc: CatalogDoc, etag: string | null): Promise<void> {
  await putObject('public', CATALOG_PATH, Buffer.from(JSON.stringify(doc), 'utf8'), {
    contentType: 'application/json',
    cacheControlMaxAge: 60,
    allowOverwrite: true,
    ifMatch: etag ?? undefined,
  });
}

function nowIso() {
  return new Date().toISOString();
}

function categoryIdsOf(categories: Category[]): Set<string> {
  return new Set(categories.map((c) => c.id));
}

function findIndex<T extends { id: string }>(items: T[], id: string, label: string): number {
  const i = items.findIndex((x) => x.id === id);
  if (i < 0) throw new HttpError(404, 'not_found', `${label} introuvable.`);
  return i;
}

function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function applyAction(doc: CatalogDoc, action: string, payload: unknown): CatalogDoc {
  const p = asRecord(payload ?? {}, 'Données');
  const next: CatalogDoc = { ...doc, products: [...doc.products], categories: [...doc.categories] };
  const catIds = categoryIdsOf(next.categories);

  switch (action) {
    case 'product.save': {
      const fields = validateProductFields(p.fields, catIds);
      const taken = new Set(next.products.map((x) => x.slug));
      if (typeof p.id === 'string' && p.id) {
        const i = findIndex(next.products, p.id, 'Produit');
        const current = next.products[i];
        next.products[i] = { ...current, ...fields, updatedAt: nowIso() };
      } else {
        const now = nowIso();
        const product: Product = {
          ...fields,
          id: newId('prod'),
          slug: uniqueSlug(slugify(fields.name), taken),
          createdAt: now,
          updatedAt: now,
        };
        next.products.unshift(product);
      }
      return next;
    }
    case 'product.delete': {
      const id = str(p.id, 'Identifiant');
      findIndex(next.products, id, 'Produit');
      next.products = next.products.filter((x) => x.id !== id);
      return next;
    }
    case 'product.duplicate': {
      const id = str(p.id, 'Identifiant');
      const i = findIndex(next.products, id, 'Produit');
      const source = next.products[i];
      const now = nowIso();
      const taken = new Set(next.products.map((x) => x.slug));
      const copy: Product = {
        ...source,
        id: newId('prod'),
        name: `${source.name} (copie)`,
        slug: uniqueSlug(`${source.slug}-copie`, taken),
        published: false,
        createdAt: now,
        updatedAt: now,
      };
      next.products.unshift(copy);
      return next;
    }
    case 'category.save': {
      const fields = validateCategoryFields(p.fields);
      const taken = new Set(next.categories.map((c) => c.slug));
      if (typeof p.id === 'string' && p.id) {
        const i = findIndex(next.categories, p.id, 'Catégorie');
        const slug = uniqueSlug(slugify(fields.name), new Set([...taken].filter((s) => s !== next.categories[i].slug)));
        next.categories[i] = { ...next.categories[i], ...fields, slug };
      } else {
        next.categories.push({ ...fields, id: newId('cat'), slug: uniqueSlug(slugify(fields.name), taken) });
      }
      return next;
    }
    case 'category.delete': {
      const id = str(p.id, 'Identifiant');
      findIndex(next.categories, id, 'Catégorie');
      const used = next.products.filter((x) => x.categoryId === id).length;
      if (used > 0) {
        throw new HttpError(409, 'category_in_use', `Cette catégorie contient ${used} produit(s). Déplacez-les avant de la supprimer.`);
      }
      next.categories = next.categories.filter((x) => x.id !== id);
      return next;
    }
    case 'settings.save': {
      next.settings = { ...next.settings, ...validateSettingsPatch(p.settings ?? {}) };
      return next;
    }
    case 'catalog.reset': {
      const seed = seedDoc();
      next.products = seed.products;
      next.categories = seed.categories;
      next.settings = seed.settings;
      return next;
    }
    case 'catalog.import': {
      const hash = str(p.importHash, 'Empreinte de sauvegarde');
      if (hash.length < 32 || hash.length > 128) throw new HttpError(400, 'validation', 'Empreinte de sauvegarde invalide.');
      if (doc.imports.includes(hash)) {
        throw new HttpError(409, 'already_imported', 'Cette sauvegarde a déjà été importée. Aucune donnée n\'a été modifiée.');
      }
      if (!Array.isArray(p.categories) || !Array.isArray(p.products)) {
        throw new HttpError(400, 'validation', 'Sauvegarde invalide : produits et catégories attendus.');
      }
      const categories: Category[] = (p.categories as unknown[]).map((c, i) => {
        const r = asRecord(c, `Catégorie ${i + 1}`);
        const f = validateCategoryFields(r);
        return { id: str(r.id, 'Identifiant catégorie'), slug: slugify(f.name), name: f.name, image: f.image };
      });
      const ids = categoryIdsOf(categories);
      const taken = new Set<string>();
      const products: Product[] = (p.products as unknown[]).map((item, i) => {
        const r = asRecord(item, `Produit ${i + 1}`);
        const f = validateProductFields(r, ids);
        const slug = uniqueSlug(typeof r.slug === 'string' && r.slug ? slugify(r.slug) : slugify(f.name), taken);
        taken.add(slug);
        return {
          ...f,
          id: str(r.id, 'Identifiant produit'),
          slug,
          createdAt: typeof r.createdAt === 'string' ? r.createdAt : nowIso(),
          updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : nowIso(),
        };
      });
      if (new Set(products.map((x) => x.id)).size !== products.length) {
        throw new HttpError(400, 'validation', 'Sauvegarde invalide : identifiants de produits en double.');
      }
      next.products = products;
      next.categories = categories;
      if (p.settings) next.settings = { ...next.settings, ...validateSettingsPatch(p.settings) };
      next.imports = [...doc.imports, hash].slice(-MAX_IMPORT_HASHES);
      return next;
    }
    default:
      throw new HttpError(400, 'unknown_action', 'Action inconnue.');
  }
}

/** Photos encore référencées par le catalogue. */
function referencedImages(doc: CatalogDoc): Set<string> {
  const refs = new Set<string>();
  for (const p of doc.products) for (const img of p.images) refs.add(img);
  for (const c of doc.categories) if (c.image) refs.add(c.image);
  return refs;
}

/** Supprime les photos retirées par cette modification (uniquement celles de notre stockage). */
async function removeOrphanImages(before: CatalogDoc, after: CatalogDoc): Promise<void> {
  const still = referencedImages(after);
  for (const url of referencedImages(before)) {
    if (still.has(url) || !isOwnPublicUrl(url)) continue;
    await deleteOwnPublicObject(url).catch((err) => console.error('[catalog] photo non supprimée', err));
  }
}

/** Actions qui touchent aux photos : nettoyage des orphelines après écriture. */
const IMAGE_ACTIONS = new Set(['product.save', 'product.delete', 'category.save', 'category.delete']);

/** Actions qui remplacent de grandes parties du catalogue : une sauvegarde privée est faite avant. */
const SNAPSHOT_ACTIONS = new Set(['catalog.import', 'catalog.reset']);

export async function mutateCatalog(expectedVersion: number, action: string, payload: unknown): Promise<CatalogDoc> {
  const { doc, etag } = await readCatalog(true);
  if (doc.version !== expectedVersion) {
    throw new HttpError(409, 'version_conflict', 'Le catalogue a été modifié ailleurs. Il a été rechargé : vérifiez puis réessayez.', {
      current: publicView(doc),
    });
  }
  if (SNAPSHOT_ACTIONS.has(action)) {
    await putObject('private', `backups/${Date.now()}-${action.replace('.', '-')}.json`, Buffer.from(JSON.stringify(doc), 'utf8'), {
      contentType: 'application/json',
      allowOverwrite: false,
    });
  }
  const next = applyAction(doc, action, payload);
  next.version = doc.version + 1;
  next.updatedAt = nowIso();
  try {
    await writeCatalog(next, etag);
  } catch (err) {
    if (err instanceof ConflictError) {
      throw new HttpError(409, 'version_conflict', 'Le catalogue a été modifié ailleurs. Rechargez puis réessayez.');
    }
    throw err;
  }
  if (IMAGE_ACTIONS.has(action)) await removeOrphanImages(doc, next);
  return next;
}

function str(value: unknown, label: string): string {
  if (typeof value !== 'string' || !value.trim()) throw new HttpError(400, 'validation', `${label} requis.`);
  return value.trim();
}

