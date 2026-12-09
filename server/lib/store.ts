import * as blob from '@vercel/blob';
import { createHash, randomBytes } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * Couche de stockage. En production (Vercel), elle utilise Vercel Blob :
 *  - store "public"  : catalogue et photos (lisibles par tous les visiteurs)
 *  - store "private" : compte administrateur et sauvegardes (jamais publics)
 *
 * Un mode fichiers local existe UNIQUEMENT pour les tests et le développement
 * (variable LOCAL_BLOB_DIR). Il est désactivé automatiquement sur Vercel.
 */

export type StoreName = 'public' | 'private';

export class StorageError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = 'StorageError';
  }
}

export class ConflictError extends StorageError {
  constructor(message = 'Conflit : la ressource a été modifiée entre-temps.') {
    super(message, 409);
  }
}

const IS_VERCEL = Boolean(process.env.VERCEL);
const LOCAL_DIR = IS_VERCEL ? undefined : process.env.LOCAL_BLOB_DIR;
export const LOCAL_BASE = (process.env.LOCAL_BLOB_BASE || 'http://localhost:3000/__blob').replace(/\/$/, '');

export function isLocalStorage(): boolean {
  return Boolean(LOCAL_DIR);
}

function tokenFor(store: StoreName): string {
  const value =
    store === 'public' ? process.env.BLOB_READ_WRITE_TOKEN : process.env.ADMIN_BLOB_READ_WRITE_TOKEN;
  if (!value) {
    throw new StorageError(
      store === 'public'
        ? 'Le stockage public (Vercel Blob) n\'est pas configuré.'
        : 'Le stockage privé (compte administrateur) n\'est pas configuré.',
      503
    );
  }
  return value;
}

const etagOf = (body: Buffer) => createHash('sha256').update(body).digest('hex');

function localFile(store: StoreName, pathname: string): string {
  const root = path.resolve(LOCAL_DIR as string, store);
  const full = path.resolve(root, pathname);
  if (!full.startsWith(root + path.sep)) throw new StorageError('Chemin de stockage invalide.', 400);
  return full;
}

function mapError(err: unknown): StorageError {
  console.error('[storage]', err);
  if (err instanceof blob.BlobPreconditionFailedError) return new ConflictError();
  const message = err instanceof Error ? err.message : '';
  if (/already exists|exist/i.test(message)) return new ConflictError();
  return new StorageError('Erreur du service de stockage. Réessayez dans un instant.', 502);
}

export interface PutOptions {
  contentType?: string;
  cacheControlMaxAge?: number;
  allowOverwrite?: boolean;
  ifMatch?: string;
  addRandomSuffix?: boolean;
}

export async function putObject(
  store: StoreName,
  pathname: string,
  body: Buffer,
  opts: PutOptions = {}
): Promise<{ url: string; pathname: string }> {
  if (LOCAL_DIR) {
    let finalPath = pathname;
    if (opts.addRandomSuffix) {
      const dot = pathname.lastIndexOf('.');
      const suffix = randomBytes(6).toString('hex');
      finalPath = dot > 0 ? `${pathname.slice(0, dot)}-${suffix}${pathname.slice(dot)}` : `${pathname}-${suffix}`;
    }
    const file = localFile(store, finalPath);
    await mkdir(path.dirname(file), { recursive: true });
    let current: Buffer | null = null;
    try {
      current = await readFile(file);
    } catch {
      current = null;
    }
    if (current && !opts.allowOverwrite && !opts.addRandomSuffix) throw new ConflictError('Ce fichier existe déjà.');
    if (current && opts.ifMatch !== undefined && etagOf(current) !== opts.ifMatch) throw new ConflictError();
    await writeFile(file, body);
    return { url: `${LOCAL_BASE}/${store}/${finalPath}`, pathname: finalPath };
  }

  try {
    const res = await blob.put(pathname, body, {
      access: store === 'public' ? 'public' : 'private',
      token: tokenFor(store),
      contentType: opts.contentType,
      cacheControlMaxAge: opts.cacheControlMaxAge,
      allowOverwrite: opts.allowOverwrite,
      ifMatch: opts.ifMatch,
      addRandomSuffix: opts.addRandomSuffix,
    });
    return { url: res.url, pathname: res.pathname };
  } catch (err) {
    if (err instanceof StorageError) throw err;
    throw mapError(err);
  }
}

export interface StoredObject {
  body: Buffer;
  etag: string;
}

/** `fresh` contourne le cache CDN : à utiliser pour toute lecture avant écriture. */
export async function getObject(store: StoreName, pathname: string, fresh = false): Promise<StoredObject | null> {
  if (LOCAL_DIR) {
    try {
      const body = await readFile(localFile(store, pathname));
      return { body, etag: etagOf(body) };
    } catch {
      return null;
    }
  }
  try {
    const res = await blob.get(pathname, {
      access: store === 'public' ? 'public' : 'private',
      token: tokenFor(store),
      useCache: !fresh,
    });
    if (!res || res.statusCode !== 200) return null;
    const body = Buffer.from(await new Response(res.stream).arrayBuffer());
    return { body, etag: res.blob.etag };
  } catch (err) {
    if (err instanceof blob.BlobNotFoundError) return null;
    if (err instanceof StorageError) throw err;
    throw mapError(err);
  }
}

/** Vrai si l'URL pointe vers un fichier de notre store public (et non vers un site tiers). */
export function isOwnPublicUrl(url: string): boolean {
  try {
    const u = new URL(url);
    if (LOCAL_DIR) return url.startsWith(`${LOCAL_BASE}/public/`);
    return u.protocol === 'https:' && u.hostname.endsWith('.public.blob.vercel-storage.com');
  } catch {
    return false;
  }
}

export async function deleteOwnPublicObject(url: string): Promise<void> {
  if (!isOwnPublicUrl(url)) throw new StorageError('URL d\'image non autorisée.', 400);
  if (LOCAL_DIR) {
    const rel = url.slice(`${LOCAL_BASE}/public/`.length);
    await unlink(localFile('public', rel)).catch(() => undefined);
    return;
  }
  try {
    await blob.del(url, { token: tokenFor('public') });
  } catch (err) {
    throw mapError(err);
  }
}
