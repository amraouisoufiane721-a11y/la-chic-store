/**
 * Images produits : l'envoi se fait désormais vers Vercel Blob (voir uploadImage).
 * Le stockage IndexedDB reste lu pour compatibilité avec d'anciennes sauvegardes.
 *
 * IndexedDB image store — uploaded product images are stored as Blobs so
 * the catalog survives page reloads without any external service.
 */
import { apiUpload } from './api';

const DB_NAME = 'lachicstore-images';
const DB_VERSION = 1;
const STORE = 'images';

interface StoredImage {
  id: string;
  blob: Blob;
  createdAt: number;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await openDB();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const request = run(tx.objectStore(STORE));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    tx.oncomplete = () => db.close();
  });
}

export async function saveImage(file: File): Promise<string> {
  const compressed = await compressImage(file);
  const id = `img_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  await withStore('readwrite', (store) =>
    store.put({ id, blob: compressed, createdAt: Date.now() } as StoredImage)
  );
  return `idb:${id}`;
}

export async function deleteImage(ref: string): Promise<void> {
  if (!ref.startsWith('idb:')) return;
  const id = ref.slice(4);
  try {
    await withStore('readwrite', (store) => store.delete(id));
  } catch {
    /* ignore */
  }
}

export async function resolveImage(ref: string): Promise<string | null> {
  if (!ref.startsWith('idb:')) return ref;
  try {
    const stored = await withStore<StoredImage | undefined>(
      'readonly',
      (store) => store.get(ref.slice(4)) as IDBRequest<StoredImage | undefined>
    );
    if (!stored) return null;
    return URL.createObjectURL(stored.blob);
  } catch {
    return null;
  }
}

export async function imageToExportData(ref: string): Promise<{ ref: string; base64: string | null }> {
  if (!ref.startsWith('idb:')) return { ref, base64: null };
  try {
    const stored = await withStore<StoredImage | undefined>(
      'readonly',
      (store) => store.get(ref.slice(4)) as IDBRequest<StoredImage | undefined>
    );
    if (!stored) return { ref, base64: null };
    const base64 = await blobToBase64(stored.blob);
    return { ref, base64 };
  } catch {
    return { ref, base64: null };
  }
}

export async function restoreImageFromExport(id: string, base64: string): Promise<string> {
  const blob = await (await fetch(base64)).blob();
  await withStore('readwrite', (store) => store.put({ id, blob, createdAt: Date.now() }));
  return `idb:${id}`;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** Downscale + compress uploaded images so storage and pages stay fast. */
export async function compressImage(file: File, maxSize = 1200, quality = 0.82): Promise<Blob> {
  if (file.type === 'image/svg+xml') return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', quality)
    );
    return blob ?? file;
  } catch {
    return file;
  }
}

/** Compresse puis téléverse une photo vers le stockage en ligne. Renvoie son URL publique. */
export async function uploadImage(file: File): Promise<string> {
  const blob = await compressImage(file);
  return uploadBlob(blob);
}

/** Téléverse un fichier image tel quel (utilisé par la migration). */
export async function uploadBlob(blob: Blob): Promise<string> {
  const data = await apiUpload<{ url: string }>('/api/admin/upload', blob);
  return data.url;
}
