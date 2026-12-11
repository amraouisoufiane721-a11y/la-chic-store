import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { STORAGE_KEYS } from '../lib/config';
import { readStorage, uid, writeStorage } from '../lib/storage';
import { SEED_CATEGORIES, SEED_PRODUCTS } from '../lib/seedData';
import { slugify } from '../lib/format';
import type { ActivityEntry, Category, Product } from '../lib/types';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

/** Résultat d'une opération : succès seulement après confirmation de la base. */
export type OpResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

export interface MigrationReport {
  products: number;
  categories: number;
  skippedProducts: number;
  skippedCategories: number;
  unlinkedProducts: number;
}

interface CatalogContextValue {
  products: Product[];
  categories: Category[];
  activity: ActivityEntry[];
  isSeeding: boolean;
  catalogError: string | null;
  getProduct: (slugOrId: string) => Product | undefined;
  getCategory: (id: string) => Category | undefined;
  productsByCategory: (categoryId: string) => Product[];
  relatedProducts: (product: Product, count?: number) => Product[];
  addProduct: (data: ProductInput) => Promise<OpResult<Product>>;
  updateProduct: (id: string, patch: Partial<Product>) => Promise<OpResult>;
  deleteProduct: (id: string) => Promise<OpResult>;
  duplicateProduct: (id: string) => Promise<OpResult<Product>>;
  addCategory: (data: CategoryInput) => Promise<OpResult<Category>>;
  updateCategory: (id: string, patch: Partial<Category>) => Promise<OpResult>;
  deleteCategory: (id: string) => Promise<{ ok: boolean; productCount: number; error?: string }>;
  importCatalog: (products: Product[], categories: Category[]) => Promise<OpResult<MigrationReport>>;
  resetToDemo: () => Promise<OpResult<MigrationReport>>;
  logActivity: (label: string) => void;
}

export type ProductInput = Omit<Product, 'id' | 'createdAt' | 'updatedAt'>;
export type CategoryInput = Omit<Category, 'id' | 'slug'> & { slug?: string };

const CatalogContext = createContext<CatalogContextValue | null>(null);

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function fail<T = undefined>(error: string): OpResult<T> {
  return { ok: false, error };
}

function dbError(error: { code?: string; message: string } | null | undefined): string {
  if (!error) return 'Aucune réponse de la base de données.';
  if (error.code === '23505') return 'Un produit ou une catégorie porte déjà ce nom (doublon).';
  if (error.code === '42501') return 'Accès refusé : reconnectez-vous en administrateur.';
  if (error.code === '23503') return 'Référence invalide (catégorie introuvable).';
  return `Erreur base de données : ${error.message}`;
}

function sortByCreatedDesc(items: Product[]): Product[] {
  return [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function checkCategoryRef(categoryId: string | undefined): string | null {
  if (categoryId && !UUID_RE.test(categoryId)) {
    return 'Catégorie non synchronisée avec la base : migrez le catalogue avant de continuer.';
  }
  return null;
}

/* ---- Supabase mapping (uuid rows <-> app types) ---- */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function productFromDb(row: any): Product {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    price: Number(row.price),
    discountPrice: row.discount_price === null ? null : Number(row.discount_price),
    description: row.description ?? '',
    categoryId: row.category_id ?? '',
    sizes: row.sizes ?? [],
    colors: row.colors ?? [],
    stock: row.stock ?? 0,
    images: row.images ?? [],
    featured: row.featured ?? false,
    newArrival: row.new_arrival ?? false,
    published: row.published ?? true,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function productToDb(p: Partial<Product>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const map: Partial<Record<keyof Product, string>> = {
    name: 'name',
    slug: 'slug',
    price: 'price',
    discountPrice: 'discount_price',
    description: 'description',
    categoryId: 'category_id',
    sizes: 'sizes',
    colors: 'colors',
    stock: 'stock',
    images: 'images',
    featured: 'featured',
    newArrival: 'new_arrival',
    published: 'published',
  };
  for (const [key, col] of Object.entries(map) as [keyof Product, string][]) {
    if (p[key] !== undefined) out[col] = p[key];
  }
  // Une catégorie vide doit être NULL pour la clé étrangère uuid.
  if (p.categoryId !== undefined) out.category_id = p.categoryId || null;
  return out;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function categoryFromDb(row: any): Category {
  return { id: row.id, name: row.name, slug: row.slug, image: row.image_url ?? undefined };
}

function categoryToDb(c: Partial<Category>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (c.name !== undefined) out.name = c.name;
  if (c.slug !== undefined) out.slug = c.slug;
  if (c.image !== undefined) out.image_url = c.image ?? null;
  return out;
}

/** Charge le catalogue complet depuis Supabase (source de vérité). */
async function fetchCatalog(): Promise<OpResult<{ products: Product[]; categories: Category[] }>> {
  const [catRes, prodRes] = await Promise.all([
    supabase.from('categories').select('*').order('created_at'),
    supabase.from('products').select('*').order('created_at', { ascending: false }),
  ]);
  if (catRes.error) return fail(dbError(catRes.error));
  if (prodRes.error) return fail(dbError(prodRes.error));
  return {
    ok: true,
    data: {
      products: sortByCreatedDesc((prodRes.data ?? []).map(productFromDb)),
      categories: (catRes.data ?? []).map(categoryFromDb),
    },
  };
}

/**
 * Migration : upsert par slug (aucun doublon), identifiants uuid générés par la base.
 * Les références catégorie sont re-liées via le slug. Rien n'est supprimé.
 */
async function migrateCatalog(
  products: Product[],
  categories: Category[]
): Promise<OpResult<MigrationReport>> {
  const catSlugs = categories.map((c) => c.slug);
  if (new Set(catSlugs).size !== catSlugs.length) return fail('Deux catégories ont le même slug.');
  const prodSlugs = products.map((p) => p.slug);
  if (new Set(prodSlugs).size !== prodSlugs.length) return fail('Deux produits ont le même slug.');

  // Insertion seulement : les lignes existantes (même slug) ne sont jamais écrasées ni supprimées.
  const { data: insertedCats, error: catError } = await supabase
    .from('categories')
    .upsert(
      categories.map((c) => ({ name: c.name, slug: c.slug, image_url: c.image ?? null })),
      { onConflict: 'slug', ignoreDuplicates: true }
    )
    .select('id, slug');
  if (catError || !insertedCats) return fail(dbError(catError));

  const { data: allCats, error: allCatsError } = await supabase.from('categories').select('id, slug');
  if (allCatsError || !allCats) return fail(dbError(allCatsError));

  const slugToId = new Map<string, string>(
    (allCats as { id: string; slug: string }[]).map((r) => [r.slug, r.id])
  );
  const localIdToSlug = new Map(categories.map((c) => [c.id, c.slug]));
  let unlinkedProducts = 0;

  const prodRows = products.map((p) => {
    const slug = localIdToSlug.get(p.categoryId);
    const categoryId = slug ? slugToId.get(slug) ?? null : null;
    if (p.categoryId && !categoryId) unlinkedProducts++;
    return {
      name: p.name,
      slug: p.slug,
      price: p.price,
      discount_price: p.discountPrice ?? null,
      description: p.description,
      category_id: categoryId,
      sizes: p.sizes,
      colors: p.colors,
      stock: p.stock,
      images: p.images,
      featured: p.featured,
      new_arrival: p.newArrival,
      published: p.published,
    };
  });

  const { data: insertedProds, error: prodError } = await supabase
    .from('products')
    .upsert(prodRows, { onConflict: 'slug', ignoreDuplicates: true })
    .select('slug');
  if (prodError || !insertedProds) return fail(dbError(prodError));

  return {
    ok: true,
    data: {
      products: insertedProds.length,
      categories: insertedCats.length,
      skippedProducts: prodRows.length - insertedProds.length,
      skippedCategories: categories.length - insertedCats.length,
      unlinkedProducts,
    },
  };
}

export function CatalogProvider({ children }: { children: ReactNode }) {
  // Avec Supabase, le catalogue démarre vide et ne lit JAMAIS le cache local :
  // le navigateur admin garde ses données intactes pour la migration.
  const [products, setProducts] = useState<Product[]>(() =>
    isSupabaseConfigured ? [] : readStorage<Product[]>(STORAGE_KEYS.products, SEED_PRODUCTS)
  );
  const [categories, setCategories] = useState<Category[]>(() =>
    isSupabaseConfigured ? [] : readStorage<Category[]>(STORAGE_KEYS.categories, SEED_CATEGORIES)
  );
  const [activity, setActivity] = useState<ActivityEntry[]>(() =>
    readStorage<ActivityEntry[]>(STORAGE_KEYS.activity, [])
  );
  const [isSeeding, setIsSeeding] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  // Supabase = source de vérité. Aucun repli sur les données de démonstration.
  useEffect(() => {
    if (!isSupabaseConfigured) {
      setIsSeeding(false);
      return;
    }
    fetchCatalog().then((res) => {
      if (res.ok && res.data) {
        setProducts(res.data.products);
        setCategories(res.data.categories);
        setCatalogError(null);
      } else if (!res.ok) {
        setCatalogError(res.error);
      }
      setIsSeeding(false);
    });
  }, []);

  // Cache local uniquement en mode local (sans Supabase).
  useEffect(() => {
    if (!isSupabaseConfigured) writeStorage(STORAGE_KEYS.products, products);
  }, [products]);
  useEffect(() => {
    if (!isSupabaseConfigured) writeStorage(STORAGE_KEYS.categories, categories);
  }, [categories]);
  useEffect(() => {
    writeStorage(STORAGE_KEYS.activity, activity);
  }, [activity]);

  // Seed demo activity entries on very first visit (nothing stored yet).
  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEYS.activity);
    if (!stored) {
      const demo: ActivityEntry[] = SEED_PRODUCTS.slice(0, 4).map((p) => ({
        id: uid('act'),
        label: `Produit de démonstration : ${p.name}`,
        timestamp: p.updatedAt,
      }));
      setActivity(demo);
    }
  }, []);

  const logActivity = useCallback((label: string) => {
    setActivity((prev) =>
      [{ id: uid('act'), label, timestamp: new Date().toISOString() }, ...prev].slice(0, 12)
    );
  }, []);

  const getProduct = useCallback(
    (slugOrId: string) =>
      products.find((p) => p.slug === slugOrId || p.id === slugOrId),
    [products]
  );

  const getCategory = useCallback(
    (id: string) => categories.find((c) => c.id === id),
    [categories]
  );

  const productsByCategory = useCallback(
    (categoryId: string) => products.filter((p) => p.categoryId === categoryId),
    [products]
  );

  const relatedProducts = useCallback(
    (product: Product, count = 4) =>
      products
        .filter((p) => p.published && p.id !== product.id)
        .sort((a, b) => {
          const aScore = a.categoryId === product.categoryId ? 0 : 1;
          const bScore = b.categoryId === product.categoryId ? 0 : 1;
          return aScore - bScore || b.createdAt.localeCompare(a.createdAt);
        })
        .slice(0, count),
    [products]
  );

  const addProduct = useCallback(
    async (data: ProductInput): Promise<OpResult<Product>> => {
      const now = new Date().toISOString();
      if (!isSupabaseConfigured) {
        const product: Product = {
          ...data,
          id: `prod_${now}_${Math.random().toString(36).slice(2, 6)}`,
          slug: slugify(data.name),
          createdAt: now,
          updatedAt: now,
        };
        setProducts((prev) => [product, ...prev]);
        logActivity(`Produit ajouté : ${product.name}`);
        return { ok: true, data: product };
      }
      const refError = checkCategoryRef(data.categoryId);
      if (refError) return fail(refError);
      const { data: row, error } = await supabase
        .from('products')
        .insert({ ...productToDb(data), slug: slugify(data.name) })
        .select('*')
        .single();
      if (error || !row) return fail(dbError(error));
      const product = productFromDb(row);
      setProducts((prev) => [product, ...prev]);
      logActivity(`Produit ajouté : ${product.name}`);
      return { ok: true, data: product };
    },
    [logActivity]
  );

  const updateProduct = useCallback(
    async (id: string, patch: Partial<Product>): Promise<OpResult> => {
      const name = patch.name ?? products.find((p) => p.id === id)?.name ?? id;
      if (!isSupabaseConfigured) {
        setProducts((prev) =>
          prev.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p))
        );
        logActivity(`Produit modifié : ${name}`);
        return { ok: true };
      }
      if (!UUID_RE.test(id)) return fail('Produit non synchronisé : migrez le catalogue avant de le modifier.');
      const refError = checkCategoryRef(patch.categoryId);
      if (refError) return fail(refError);
      const { data: row, error } = await supabase
        .from('products')
        .update(productToDb(patch))
        .eq('id', id)
        .select('*')
        .single();
      if (error || !row) return fail(dbError(error));
      const saved = productFromDb(row);
      setProducts((prev) => prev.map((p) => (p.id === id ? saved : p)));
      logActivity(`Produit modifié : ${name}`);
      return { ok: true };
    },
    [products, logActivity]
  );

  const deleteProduct = useCallback(
    async (id: string): Promise<OpResult> => {
      const target = products.find((p) => p.id === id);
      if (!isSupabaseConfigured) {
        setProducts((prev) => prev.filter((p) => p.id !== id));
        if (target) logActivity(`Produit supprimé : ${target.name}`);
        return { ok: true };
      }
      if (!UUID_RE.test(id)) return fail('Produit non synchronisé : migrez le catalogue avant de le supprimer.');
      const { data: rows, error } = await supabase.from('products').delete().eq('id', id).select('id');
      if (error) return fail(dbError(error));
      if (!rows || rows.length === 0) return fail('Produit introuvable en base : rien n’a été supprimé.');
      setProducts((prev) => prev.filter((p) => p.id !== id));
      if (target) logActivity(`Produit supprimé : ${target.name}`);
      return { ok: true };
    },
    [products, logActivity]
  );

  const duplicateProduct = useCallback(
    async (id: string): Promise<OpResult<Product>> => {
      const source = products.find((p) => p.id === id);
      if (!source) return fail('Produit introuvable.');
      const now = new Date().toISOString();
      if (!isSupabaseConfigured) {
        const copy: Product = {
          ...source,
          id: `prod_${now}_${Math.random().toString(36).slice(2, 6)}`,
          name: `${source.name} (copie)`,
          slug: `${source.slug}-copie`,
          published: false,
          createdAt: now,
          updatedAt: now,
        };
        setProducts((prev) => [copy, ...prev]);
        logActivity(`Produit dupliqué : ${source.name}`);
        return { ok: true, data: copy };
      }
      const refError = checkCategoryRef(source.categoryId);
      if (refError) return fail(refError);
      const { data: row, error } = await supabase
        .from('products')
        .insert(
          productToDb({
            ...source,
            name: `${source.name} (copie)`,
            slug: `${source.slug}-copie`,
            published: false,
          })
        )
        .select('*')
        .single();
      if (error || !row) return fail(dbError(error));
      const copy = productFromDb(row);
      setProducts((prev) => [copy, ...prev]);
      logActivity(`Produit dupliqué : ${source.name}`);
      return { ok: true, data: copy };
    },
    [products, logActivity]
  );

  const addCategory = useCallback(
    async (data: CategoryInput): Promise<OpResult<Category>> => {
      const slug = data.slug || data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      if (!isSupabaseConfigured) {
        const category: Category = {
          id: `cat_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          name: data.name,
          slug,
          image: data.image,
        };
        setCategories((prev) => [...prev, category]);
        logActivity(`Catégorie ajoutée : ${category.name}`);
        return { ok: true, data: category };
      }
      const { data: row, error } = await supabase
        .from('categories')
        .insert({ name: data.name, slug, image_url: data.image ?? null })
        .select('*')
        .single();
      if (error || !row) return fail(dbError(error));
      const category = categoryFromDb(row);
      setCategories((prev) => [...prev, category]);
      logActivity(`Catégorie ajoutée : ${category.name}`);
      return { ok: true, data: category };
    },
    [logActivity]
  );

  const updateCategory = useCallback(
    async (id: string, patch: Partial<Category>): Promise<OpResult> => {
      if (!isSupabaseConfigured) {
        setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
        logActivity(`Catégorie modifiée : ${patch.name ?? id}`);
        return { ok: true };
      }
      if (!UUID_RE.test(id)) return fail('Catégorie non synchronisée : migrez le catalogue avant de la modifier.');
      const { data: row, error } = await supabase
        .from('categories')
        .update(categoryToDb(patch))
        .eq('id', id)
        .select('*')
        .single();
      if (error || !row) return fail(dbError(error));
      const saved = categoryFromDb(row);
      setCategories((prev) => prev.map((c) => (c.id === id ? saved : c)));
      logActivity(`Catégorie modifiée : ${saved.name}`);
      return { ok: true };
    },
    [logActivity]
  );

  const deleteCategory = useCallback(
    async (id: string) => {
      const count = products.filter((p) => p.categoryId === id).length;
      if (count > 0) return { ok: false, productCount: count };
      const target = categories.find((c) => c.id === id);
      if (isSupabaseConfigured) {
        if (!UUID_RE.test(id)) {
          return { ok: false, productCount: 0, error: 'Catégorie non synchronisée : migrez le catalogue.' };
        }
        const { data: rows, error } = await supabase.from('categories').delete().eq('id', id).select('id');
        if (error) return { ok: false, productCount: 0, error: dbError(error) };
        if (!rows || rows.length === 0) {
          return { ok: false, productCount: 0, error: 'Catégorie introuvable en base : rien n’a été supprimé.' };
        }
      }
      setCategories((prev) => prev.filter((c) => c.id !== id));
      if (target) logActivity(`Catégorie supprimée : ${target.name}`);
      return { ok: true, productCount: 0 };
    },
    [products, categories, logActivity]
  );

  const importCatalog = useCallback(
    async (importedProducts: Product[], importedCategories: Category[]): Promise<OpResult<MigrationReport>> => {
      if (!isSupabaseConfigured) {
        setProducts(sortByCreatedDesc(importedProducts));
        setCategories(importedCategories);
        logActivity('Catalogue importé depuis une sauvegarde JSON');
        return {
          ok: true,
          data: { products: importedProducts.length, categories: importedCategories.length, skippedProducts: 0, skippedCategories: 0, unlinkedProducts: 0 },
        };
      }
      const migrated = await migrateCatalog(importedProducts, importedCategories);
      if (!migrated.ok) return migrated;
      const reloaded = await fetchCatalog();
      if (!reloaded.ok) return fail(reloaded.error);
      setProducts(reloaded.data!.products);
      setCategories(reloaded.data!.categories);
      logActivity(
        `Catalogue importé vers la base : ${migrated.data!.products} produits ajoutés, ${migrated.data!.skippedProducts} existants conservés`
      );
      return migrated;
    },
    [logActivity]
  );

  const resetToDemo = useCallback(async (): Promise<OpResult<MigrationReport>> => {
    if (!isSupabaseConfigured) {
      setProducts(SEED_PRODUCTS);
      setCategories(SEED_CATEGORIES);
      logActivity('Catalogue réinitialisé avec les produits de démonstration');
      return {
        ok: true,
        data: { products: SEED_PRODUCTS.length, categories: SEED_CATEGORIES.length, skippedProducts: 0, skippedCategories: 0, unlinkedProducts: 0 },
      };
    }
    // En mode base, la réinitialisation n'écrase ni ne supprime rien.
    return fail(
      'Réinitialisation indisponible avec la base de données : aucune donnée n’a été modifiée. Pour restaurer, importez une sauvegarde JSON.'
    );
  }, [logActivity]);

  const value = useMemo<CatalogContextValue>(
    () => ({
      products,
      categories,
      activity,
      isSeeding,
      catalogError,
      getProduct,
      getCategory,
      productsByCategory,
      relatedProducts,
      addProduct,
      updateProduct,
      deleteProduct,
      duplicateProduct,
      addCategory,
      updateCategory,
      deleteCategory,
      importCatalog,
      resetToDemo,
      logActivity,
    }),
    [
      products,
      categories,
      activity,
      isSeeding,
      catalogError,
      getProduct,
      getCategory,
      productsByCategory,
      relatedProducts,
      addProduct,
      updateProduct,
      deleteProduct,
      duplicateProduct,
      addCategory,
      updateCategory,
      deleteCategory,
      importCatalog,
      resetToDemo,
      logActivity,
    ]
  );

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): CatalogContextValue {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used within CatalogProvider');
  return ctx;
}
