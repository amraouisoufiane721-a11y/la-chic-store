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
      return product;
    },
    [logActivity]
  );

  const updateProduct = useCallback(
    (id: string, patch: Partial<Product>) => {
      setProducts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p))
      );
      const name = patch.name ?? products.find((p) => p.id === id)?.name ?? id;
      logActivity(`Produit modifié : ${name}`);
    },
    [products, logActivity]
  );

  const deleteProduct = useCallback(
    (id: string) => {
      const target = products.find((p) => p.id === id);
      setProducts((prev) => prev.filter((p) => p.id !== id));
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
      return category;
    },
    [logActivity]
  );

  const updateCategory = useCallback(
    (id: string, patch: Partial<Category>) => {
      setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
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
    },
    [logActivity]
  );

  const resetToDemo = useCallback(() => {
    setProducts(SEED_PRODUCTS);
    setCategories(SEED_CATEGORIES);
    logActivity('Catalogue réinitialisé avec les produits de démonstration');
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
