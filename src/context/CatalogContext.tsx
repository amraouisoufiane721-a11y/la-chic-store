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

interface CatalogContextValue {
  products: Product[];
  categories: Category[];
  activity: ActivityEntry[];
  isSeeding: boolean;
  getProduct: (slugOrId: string) => Product | undefined;
  getCategory: (id: string) => Category | undefined;
  productsByCategory: (categoryId: string) => Product[];
  relatedProducts: (product: Product, count?: number) => Product[];
  addProduct: (data: ProductInput) => Product;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  duplicateProduct: (id: string) => Product | undefined;
  addCategory: (data: CategoryInput) => Category;
  updateCategory: (id: string, patch: Partial<Category>) => void;
  deleteCategory: (id: string) => { ok: boolean; productCount: number };
  importCatalog: (products: Product[], categories: Category[]) => void;
  resetToDemo: () => void;
  logActivity: (label: string) => void;
}

export type ProductInput = Omit<Product, 'id' | 'createdAt' | 'updatedAt'>;
export type CategoryInput = Omit<Category, 'id' | 'slug'> & { slug?: string };

const CatalogContext = createContext<CatalogContextValue | null>(null);

function sortByCreatedDesc(items: Product[]): Product[] {
  return [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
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
  if (c.image !== undefined) out.image_url = c.image;
  return out;
}

async function pushCatalogToSupabase(products: Product[], categories: Category[]): Promise<string | null> {
  if (!isSupabaseConfigured) return 'Supabase non configuré.';
  const catRows = categories.map((c) => ({
    id: c.id.startsWith('cat_') ? undefined : c.id,
    name: c.name,
    slug: c.slug,
    image_url: c.image ?? null,
  }));
  const { error: catError } = await supabase.from('categories').upsert(catRows, { onConflict: 'slug' });
  if (catError) return catError.message;
  const { data: catIds, error: fetchError } = await supabase.from('categories').select('id, slug');
  if (fetchError || !catIds) return fetchError?.message ?? 'Catégories illisibles';
  const slugToId = new Map(catIds.map((c) => [c.slug, c.id]));
  const prodRows = products.map((p) => ({
    name: p.name,
    slug: p.slug,
    price: p.price,
    discount_price: p.discountPrice ?? null,
    description: p.description,
    category_id: slugToId.get(
      categories.find((c) => c.id === p.categoryId)?.slug ?? ''
    ) ?? null,
    sizes: p.sizes,
    colors: p.colors,
    stock: p.stock,
    images: p.images.filter((i) => !i.startsWith('idb:')),
    featured: p.featured,
    new_arrival: p.newArrival,
    published: p.published,
  }));
  const { error: prodError } = await supabase.from('products').upsert(prodRows, { onConflict: 'slug' });
  return prodError ? prodError.message : null;
}

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>(() =>
    readStorage<Product[]>(STORAGE_KEYS.products, SEED_PRODUCTS)
  );
  const [categories, setCategories] = useState<Category[]>(() =>
    readStorage<Category[]>(STORAGE_KEYS.categories, SEED_CATEGORIES)
  );
  const [activity, setActivity] = useState<ActivityEntry[]>(() =>
    readStorage<ActivityEntry[]>(STORAGE_KEYS.activity, [])
  );
  const [isSeeding, setIsSeeding] = useState(true);

  // Load shared catalog from Supabase when configured; local data stays as fallback.
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    Promise.all([
      supabase.from('categories').select('*').order('created_at'),
      supabase.from('products').select('*').order('created_at', { ascending: false }),
    ]).then(([catRes, prodRes]) => {
      if (catRes.data && catRes.data.length > 0) {
        setCategories(catRes.data.map(categoryFromDb));
      }
      if (prodRes.data && prodRes.data.length > 0) {
        setProducts(prodRes.data.map(productFromDb));
      }
      setIsSeeding(false);
    });
  }, []);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.products, products);
  }, [products]);
  useEffect(() => {
    writeStorage(STORAGE_KEYS.categories, categories);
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
    setIsSeeding(false);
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
    (data: ProductInput) => {
      const now = new Date().toISOString();
      const product: Product = {
        ...data,
        id: `prod_${now}_${Math.random().toString(36).slice(2, 6)}`,
        slug: slugify(data.name),
        createdAt: now,
        updatedAt: now,
      };
      setProducts((prev) => [product, ...prev]);
      logActivity(`Produit ajouté : ${product.name}`);
      if (isSupabaseConfigured) {
        void pushCatalogToSupabase([product], categories);
      }
      return product;
    },
    [logActivity, categories]
  );

  const updateProduct = useCallback(
    (id: string, patch: Partial<Product>) => {
      setProducts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p))
      );
      if (isSupabaseConfigured) {
        supabase.from('products').update(productToDb(patch)).eq('id', id);
      }
      const name = patch.name ?? products.find((p) => p.id === id)?.name ?? id;
      logActivity(`Produit modifié : ${name}`);
    },
    [products, logActivity]
  );

  const deleteProduct = useCallback(
    (id: string) => {
      const target = products.find((p) => p.id === id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
      if (isSupabaseConfigured) {
        supabase.from('products').delete().eq('id', id);
      }
      if (target) logActivity(`Produit supprimé : ${target.name}`);
    },
    [products, logActivity]
  );

  const duplicateProduct = useCallback(
    (id: string) => {
      const source = products.find((p) => p.id === id);
      if (!source) return undefined;
      const now = new Date().toISOString();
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
      if (isSupabaseConfigured) {
        const { id, createdAt, updatedAt, ...rest } = copy;
        void id; void createdAt; void updatedAt;
        void supabase.from('products').insert(productToDb(rest));
      }
      return copy;
    },
    [products, logActivity]
  );

  const addCategory = useCallback(
    (data: CategoryInput) => {
      const category: Category = {
        id: `cat_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        name: data.name,
        slug: data.slug || data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        image: data.image,
      };
      setCategories((prev) => [...prev, category]);
      logActivity(`Catégorie ajoutée : ${category.name}`);
      if (isSupabaseConfigured) {
        void supabase.from('categories').insert(categoryToDb(category));
      }
      return category;
    },
    [logActivity]
  );

  const updateCategory = useCallback(
    (id: string, patch: Partial<Category>) => {
      setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
      if (isSupabaseConfigured) {
        supabase.from('categories').update(categoryToDb(patch)).eq('id', id);
      }
      logActivity(`Catégorie modifiée : ${patch.name ?? id}`);
    },
    [logActivity]
  );

  const deleteCategory = useCallback(
    (id: string) => {
      const count = products.filter((p) => p.categoryId === id).length;
      if (count > 0) return { ok: false, productCount: count };
      const target = categories.find((c) => c.id === id);
      setCategories((prev) => prev.filter((c) => c.id !== id));
      if (isSupabaseConfigured) {
        supabase.from('categories').delete().eq('id', id);
      }
      if (target) logActivity(`Catégorie supprimée : ${target.name}`);
      return { ok: true, productCount: 0 };
    },
    [products, categories, logActivity]
  );

  const importCatalog = useCallback(
    (importedProducts: Product[], importedCategories: Category[]) => {
      setProducts(sortByCreatedDesc(importedProducts));
      setCategories(importedCategories);
      logActivity('Catalogue importé depuis une sauvegarde JSON');
      if (isSupabaseConfigured) {
        void pushCatalogToSupabase(importedProducts, importedCategories);
      }
    },
    [logActivity]
  );

  const resetToDemo = useCallback(() => {
    setProducts(SEED_PRODUCTS);
    setCategories(SEED_CATEGORIES);
    logActivity('Catalogue réinitialisé avec les produits de démonstration');
    if (isSupabaseConfigured) {
      void pushCatalogToSupabase(SEED_PRODUCTS, SEED_CATEGORIES);
    }
  }, [logActivity]);

  const value = useMemo<CatalogContextValue>(
    () => ({
      products,
      categories,
      activity,
      isSeeding,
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
