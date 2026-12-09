import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { DEFAULT_SETTINGS } from '../lib/config';
import { readStorage, uid, writeStorage } from '../lib/storage';
import { SEED_CATEGORIES, SEED_PRODUCTS } from '../lib/seedData';
import { ApiError, apiGet, apiPost, errorMessage } from '../lib/api';
import type { ActivityEntry, Category, Product, StoreSettings } from '../lib/types';

/** Document partagé par tous les visiteurs, stocké côté serveur (Vercel Blob). */
export interface CatalogDocument {
  version: number;
  updatedAt: string;
  products: Product[];
  categories: Category[];
  settings: StoreSettings;
}

export interface CategoryDeleteResult {
  ok: boolean;
  productCount: number;
}

interface CatalogContextValue {
  products: Product[];
  categories: Category[];
  settings: StoreSettings;
  draftSettings: StoreSettings | null;
  activity: ActivityEntry[];
  isSeeding: boolean;
  loadError: string | null;
  saving: boolean;
  saveError: string | null;
  dismissSaveError: () => void;
  reload: () => Promise<void>;
  getProduct: (slugOrId: string) => Product | undefined;
  getCategory: (id: string) => Category | undefined;
  productsByCategory: (categoryId: string) => Product[];
  relatedProducts: (product: Product, count?: number) => Product[];
  /** Les méthodes d'écriture renvoient null en cas de succès, sinon le message d'erreur à afficher. */
  addProduct: (data: ProductInput) => Promise<string | null>;
  updateProduct: (id: string, patch: Partial<Product>) => Promise<string | null>;
  deleteProduct: (id: string) => Promise<string | null>;
  duplicateProduct: (id: string) => Promise<string | null>;
  addCategory: (data: CategoryInput) => Promise<string | null>;
  updateCategory: (id: string, patch: Partial<Category>) => Promise<string | null>;
  deleteCategory: (id: string) => CategoryDeleteResult;
  importCatalog: (payload: ImportPayload) => Promise<string | null>;
  resetToDemo: () => Promise<string | null>;
  updateDraftSettings: (patch: Partial<StoreSettings>) => void;
  saveDraftSettings: () => Promise<string | null>;
  discardDraftSettings: () => void;
  resetDraftSettings: () => void;
  logActivity: (label: string) => void;
}

export type ProductInput = Omit<Product, 'id' | 'createdAt' | 'updatedAt'>;
export type CategoryInput = Omit<Category, 'id' | 'slug'> & { slug?: string };
export interface ImportPayload {
  products: Product[];
  categories: Category[];
  importHash: string;
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

const CACHE_KEY = 'lachicstore.catalogCache.v2';
const ACTIVITY_KEY = 'lachicstore.activity.v1';

const demoDoc = (): CatalogDocument => ({
  version: 0,
  updatedAt: new Date(0).toISOString(),
  products: SEED_PRODUCTS,
  categories: SEED_CATEGORIES,
  settings: { ...DEFAULT_SETTINGS },
});

/** Champs éditables d'un produit (ce que le serveur accepte). */
function productFields(p: Partial<Product>): Record<string, unknown> {
  const copy: Record<string, unknown> = { ...p };
  for (const key of ['id', 'slug', 'createdAt', 'updatedAt']) delete copy[key];
  return copy;
}

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [doc, setDoc] = useState<CatalogDocument>(() => readStorage<CatalogDocument>(CACHE_KEY, demoDoc()));
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pending, setPending] = useState(0);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [draftSettings, setDraftSettings] = useState<StoreSettings | null>(null);
  const [activity, setActivity] = useState<ActivityEntry[]>(() => readStorage<ActivityEntry[]>(ACTIVITY_KEY, []));

  // Références à jour, pour lire la version et les données au moment exact de l'envoi.
  const docRef = useRef(doc);
  const versionRef = useRef(doc.version);
  const draftRef = useRef(draftSettings);
  draftRef.current = draftSettings;
  const queueRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    writeStorage(ACTIVITY_KEY, activity);
  }, [activity]);

  const applyDoc = useCallback((next: CatalogDocument) => {
    docRef.current = next;
    versionRef.current = next.version;
    setDoc(next);
    writeStorage(CACHE_KEY, next);
  }, []);

  const reload = useCallback(async () => {
    try {
      // Les pages admin lisent la version fraîche (non mise en cache) ; les visiteurs lisent la version publique mise en cache.
      const inAdmin = typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
      const data = await apiGet<CatalogDocument>(inAdmin ? '/api/admin/catalog' : '/api/catalog');
      applyDoc(data);
      setLoadError(null);
    } catch (err) {
      setLoadError(errorMessage(err));
    } finally {
      setLoaded(true);
    }
  }, [applyDoc]);

  useEffect(() => {
    void reload();
  }, [reload]);

  /**
   * File d'écriture : une modification à la fois, dans l'ordre. Chaque envoi utilise
   * la version reçue de la précédente, ce qui évite les conflits entre modifications
   * successives d'une même session.
   */
  const enqueue = useCallback(
    (action: string, payload: unknown): Promise<string | null> => {
      const run = async (): Promise<string | null> => {
        setPending((n) => n + 1);
        try {
          const data = await apiPost<CatalogDocument>('/api/admin/catalog', {
            expectedVersion: versionRef.current,
            action,
            payload,
          });
          applyDoc(data);
          setSaveError(null);
          return null;
        } catch (err) {
          if (err instanceof ApiError && err.status === 409 && err.code === 'version_conflict') {
            const current = err.extra?.current as CatalogDocument | undefined;
            if (current) applyDoc(current);
          }
          const message = errorMessage(err);
          setSaveError(message);
          return message;
        } finally {
          setPending((n) => n - 1);
        }
      };
      const result = queueRef.current.then(run);
      queueRef.current = result.then(
        () => undefined,
        () => undefined
      );
      return result;
    },
    [applyDoc]
  );

  const logActivity = useCallback((label: string) => {
    setActivity((prev) => [{ id: uid('act'), label, timestamp: new Date().toISOString() }, ...prev].slice(0, 12));
  }, []);

  const getProduct = useCallback(
    (slugOrId: string) => doc.products.find((p) => p.slug === slugOrId || p.id === slugOrId),
    [doc.products]
  );

  const getCategory = useCallback((id: string) => doc.categories.find((c) => c.id === id), [doc.categories]);

  const productsByCategory = useCallback(
    (categoryId: string) => doc.products.filter((p) => p.categoryId === categoryId),
    [doc.products]
  );

  const relatedProducts = useCallback(
    (product: Product, count = 4) =>
      doc.products
        .filter((p) => p.published && p.id !== product.id)
        .sort((a, b) => {
          const aScore = a.categoryId === product.categoryId ? 0 : 1;
          const bScore = b.categoryId === product.categoryId ? 0 : 1;
          return aScore - bScore || b.createdAt.localeCompare(a.createdAt);
        })
        .slice(0, count),
    [doc.products]
  );

  const addProduct = useCallback(
    async (data: ProductInput) => {
      // Le serveur recalcule le slug et les dates : seuls les champs éditables sont envoyés.
      const err = await enqueue('product.save', { fields: productFields(data) });
      if (!err) logActivity(`Produit ajouté : ${data.name}`);
      return err;
    },
    [enqueue, logActivity]
  );

  const updateProduct = useCallback(
    async (id: string, patch: Partial<Product>) => {
      const current = docRef.current.products.find((p) => p.id === id);
      if (!current) return 'Produit introuvable. Rechargez la page.';
      const fields = productFields({ ...current, ...patch });
      const err = await enqueue('product.save', { id, fields });
      if (!err) logActivity(`Produit modifié : ${patch.name ?? current.name}`);
      return err;
    },
    [enqueue, logActivity]
  );

  const deleteProduct = useCallback(
    async (id: string) => {
      const target = docRef.current.products.find((p) => p.id === id);
      const err = await enqueue('product.delete', { id });
      if (!err && target) logActivity(`Produit supprimé : ${target.name}`);
      return err;
    },
    [enqueue, logActivity]
  );

  const duplicateProduct = useCallback(
    async (id: string) => {
      const source = docRef.current.products.find((p) => p.id === id);
      const err = await enqueue('product.duplicate', { id });
      if (!err && source) logActivity(`Produit dupliqué : ${source.name}`);
      return err;
    },
    [enqueue, logActivity]
  );

  const addCategory = useCallback(
    async (data: CategoryInput) => {
      const err = await enqueue('category.save', { fields: { name: data.name, image: data.image || undefined } });
      if (!err) logActivity(`Catégorie ajoutée : ${data.name}`);
      return err;
    },
    [enqueue, logActivity]
  );

  const updateCategory = useCallback(
    async (id: string, patch: Partial<Category>) => {
      const current = docRef.current.categories.find((c) => c.id === id);
      const fields = { name: patch.name ?? current?.name ?? '', image: patch.image ?? current?.image ?? undefined };
      const err = await enqueue('category.save', { id, fields });
      if (!err) logActivity(`Catégorie modifiée : ${fields.name}`);
      return err;
    },
    [enqueue, logActivity]
  );

  /** Vérification immédiate côté navigateur ; le serveur revérifie de toute façon. */
  const deleteCategory = useCallback(
    (id: string): CategoryDeleteResult => {
      const count = docRef.current.products.filter((p) => p.categoryId === id).length;
      if (count > 0) return { ok: false, productCount: count };
      const target = docRef.current.categories.find((c) => c.id === id);
      void enqueue('category.delete', { id }).then((err) => {
        if (!err && target) logActivity(`Catégorie supprimée : ${target.name}`);
      });
      return { ok: true, productCount: 0 };
    },
    [enqueue, logActivity]
  );

  const importCatalog = useCallback(
    async (payload: ImportPayload) => {
      const err = await enqueue('catalog.import', payload);
      if (!err) logActivity('Catalogue importé depuis une sauvegarde JSON');
      return err;
    },
    [enqueue, logActivity]
  );

  const resetToDemo = useCallback(async () => {
    const err = await enqueue('catalog.reset', {});
    if (!err) logActivity('Catalogue réinitialisé avec les produits de démonstration');
    return err;
  }, [enqueue, logActivity]);

  // --- Réglages : brouillon local, publié seulement par « Enregistrer » ---
  const updateDraftSettings = useCallback((patch: Partial<StoreSettings>) => {
    setDraftSettings((prev) => ({ ...(prev ?? docRef.current.settings), ...patch }));
  }, []);

  const saveDraftSettings = useCallback(async () => {
    const snapshot = draftRef.current;
    if (!snapshot) return null;
    const err = await enqueue('settings.save', { settings: snapshot });
    if (!err) {
      // Ne vide le brouillon que s'il n'a pas été modifié pendant l'envoi.
      setDraftSettings((current) => (current === snapshot ? null : current));
      logActivity('Réglages de la boutique mis à jour');
    }
    return err;
  }, [enqueue, logActivity]);

  const discardDraftSettings = useCallback(() => setDraftSettings(null), []);
  const resetDraftSettings = useCallback(() => setDraftSettings({ ...DEFAULT_SETTINGS }), []);

  const dismissSaveError = useCallback(() => setSaveError(null), []);

  const value = useMemo<CatalogContextValue>(
    () => ({
      products: doc.products,
      categories: doc.categories,
      settings: doc.settings,
      draftSettings,
      activity,
      isSeeding: !loaded && !doc.version,
      loadError,
      saving: pending > 0,
      saveError,
      dismissSaveError,
      reload,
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
      updateDraftSettings,
      saveDraftSettings,
      discardDraftSettings,
      resetDraftSettings,
      logActivity,
    }),
    [
      doc, draftSettings, activity, loaded, loadError, pending, saveError, dismissSaveError, reload,
      getProduct, getCategory, productsByCategory, relatedProducts, addProduct, updateProduct,
      deleteProduct, duplicateProduct, addCategory, updateCategory, deleteCategory, importCatalog,
      resetToDemo, updateDraftSettings, saveDraftSettings, discardDraftSettings, resetDraftSettings, logActivity,
    ]
  );

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): CatalogContextValue {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used within CatalogProvider');
  return ctx;
}
