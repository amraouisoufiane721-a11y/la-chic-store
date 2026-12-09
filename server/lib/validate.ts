import type { Category, Product, StoreSettings } from '../../src/lib/types';
import { HttpError } from './http';
import { LOCAL_BASE, isLocalStorage } from './store';

export type ProductFields = Omit<Product, 'id' | 'slug' | 'createdAt' | 'updatedAt'>;
export type CategoryFields = Pick<Category, 'name' | 'image'>;

const fail = (message: string): never => {
  throw new HttpError(400, 'validation', message);
};

export function asRecord(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(`${label} : objet attendu.`);
  return value as Record<string, unknown>;
}

function str(value: unknown, label: string, min: number, max: number): string {
  if (typeof value !== 'string') fail(`${label} : texte attendu.`);
  const trimmed = (value as string).trim();
  if (trimmed.length < min || trimmed.length > max) {
    fail(`${label} : entre ${min} et ${max} caractères.`);
  }
  return trimmed;
}

function int(value: unknown, label: string, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    fail(`${label} : nombre entier entre ${min} et ${max}.`);
  }
  return value as number;
}

function bool(value: unknown, label: string): boolean {
  if (typeof value !== 'boolean') fail(`${label} : valeur oui/non attendue.`);
  return value as boolean;
}

function list(value: unknown, label: string, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(value)) fail(`${label} : liste attendue.`);
  const items = (value as unknown[]).map((v, i) => str(v, `${label} (élément ${i + 1})`, 1, maxLen));
  if (items.length > maxItems) fail(`${label} : ${maxItems} éléments maximum.`);
  return [...new Set(items)];
}

/** Accepte les photos de notre stockage public et les images de démonstration Pexels. */
export function isAllowedImageUrl(url: string): boolean {
  if (typeof url !== 'string' || url.length > 2000) return false;
  try {
    const u = new URL(url);
    if (u.protocol === 'https:' && (u.hostname.endsWith('.public.blob.vercel-storage.com') || u.hostname === 'images.pexels.com')) {
      return true;
    }
  } catch {
    return false;
  }
  return isLocalStorage() && url.startsWith(`${LOCAL_BASE}/public/`);
}

export function validateProductFields(input: unknown, categoryIds: Set<string>): ProductFields {
  const r = asRecord(input, 'Produit');
  const price = int(r.price, 'Prix', 0, 1_000_000);
  let discountPrice: number | null = null;
  if (r.discountPrice !== null && r.discountPrice !== undefined && r.discountPrice !== '') {
    discountPrice = int(r.discountPrice, 'Prix remisé', 1, 1_000_000);
    if (discountPrice >= price) fail('Le prix remisé doit être inférieur au prix normal.');
  }
  const categoryId = str(r.categoryId, 'Catégorie', 1, 100);
  if (!categoryIds.has(categoryId)) fail('Catégorie inconnue.');
  const images = list(r.images ?? [], 'Photos', 10, 2000);
  for (const img of images) {
    if (!isAllowedImageUrl(img)) fail('Photo non autorisée : utilisez le téléversement depuis le tableau de bord.');
  }
  return {
    name: str(r.name, 'Nom', 1, 120),
    price,
    discountPrice,
    description: typeof r.description === 'string' ? r.description.slice(0, 5000) : fail('Description : texte attendu.'),
    categoryId,
    sizes: list(r.sizes ?? [], 'Tailles', 20, 12),
    colors: list(r.colors ?? [], 'Couleurs', 20, 30),
    stock: int(r.stock, 'Stock', 0, 100_000),
    images,
    featured: bool(r.featured ?? false, 'Vedette'),
    newArrival: bool(r.newArrival ?? false, 'Nouveauté'),
    published: bool(r.published ?? true, 'Publié'),
  };
}

export function validateCategoryFields(input: unknown): CategoryFields {
  const r = asRecord(input, 'Catégorie');
  let image: string | undefined;
  if (r.image) {
    if (typeof r.image !== 'string' || !isAllowedImageUrl(r.image)) fail('Image de catégorie non autorisée.');
    image = r.image as string;
  }
  return { name: str(r.name, 'Nom de la catégorie', 1, 60), image };
}

const SETTINGS_LIMITS: Record<keyof StoreSettings, number> = {
  storeName: 80,
  whatsappNumber: 15,
  instagramUrl: 300,
  facebookUrl: 300,
  threadsUrl: 300,
  instagramHandle: 60,
  address: 200,
  mapsUrl: 300,
  deliveryInfo: 500,
  announcementText: 300,
  followersLabel: 30,
};

/** Valide un patch partiel des réglages : seules les clés connues sont acceptées. */
export function validateSettingsPatch(input: unknown): Partial<StoreSettings> {
  const r = asRecord(input, 'Réglages');
  const out: Partial<StoreSettings> = {};
  for (const [key, value] of Object.entries(r)) {
    if (!(key in SETTINGS_LIMITS)) fail(`Réglage inconnu : ${key}.`);
    const k = key as keyof StoreSettings;
    const max = SETTINGS_LIMITS[k];
    if (typeof value !== 'string') fail(`${key} : texte attendu.`);
    let v = (value as string).trim();
    if (v.length > max) fail(`${key} : ${max} caractères maximum.`);
    if (k === 'whatsappNumber') v = v.replace(/[^0-9]/g, '');
    if (/url$/i.test(k) && v && !/^https:\/\//.test(v)) fail(`${key} : le lien doit commencer par https://`);
    out[k] = v as never;
  }
  return out;
}

export function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'item';
}

export function uniqueSlug(base: string, taken: Set<string>): string {
  let slug = base;
  let i = 2;
  while (taken.has(slug)) slug = `${base}-${i++}`;
  return slug;
}
