import type { IncomingMessage, ServerResponse } from 'node:http';
import { StorageError } from './store';

export type ApiRequest = IncomingMessage & { body?: unknown };

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly extra?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

const NO_STORE = 'no-store';

export function sendJson(
  res: ServerResponse,
  status: number,
  data: unknown,
  headers: Record<string, string> = {}
): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', NO_STORE);
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.end(JSON.stringify(data));
}

export function sendError(res: ServerResponse, status: number, code: string, message: string, extra?: Record<string, unknown>) {
  sendJson(res, status, { error: code, message, ...(extra ?? {}) });
}

/** Convertit toute erreur en réponse HTTP propre, sans fuite de détails internes. */
export function handleError(res: ServerResponse, err: unknown): void {
  if (err instanceof HttpError) {
    sendError(res, err.status, err.code, err.message, err.extra);
    return;
  }
  if (err instanceof StorageError) {
    sendError(res, err.status, 'storage', err.message);
    return;
  }
  console.error('[api] erreur inattendue', err);
  sendError(res, 500, 'internal', 'Une erreur inattendue est survenue.');
}

export function allowMethods(req: ApiRequest, res: ServerResponse, methods: string[]): boolean {
  if (req.method && methods.includes(req.method)) return true;
  res.setHeader('Allow', methods.join(', '));
  sendError(res, 405, 'method_not_allowed', 'Méthode non autorisée.');
  return false;
}

/**
 * Protection CSRF : tout appel qui modifie des données doit porter cet en-tête
 * personnalisé. Un site tiers ne peut pas l'ajouter sans autorisation CORS,
 * que cette API n'accorde jamais.
 */
export function requireAjaxHeader(req: ApiRequest): void {
  if (req.headers['x-lcs-request'] !== '1') {
    throw new HttpError(403, 'csrf', 'Requête refusée (en-tête de sécurité manquant).');
  }
}

export async function readBody(req: ApiRequest, maxBytes: number): Promise<Buffer> {
  if (Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') return Buffer.from(req.body, 'utf8');
  if (req.body && typeof req.body === 'object') return Buffer.from(JSON.stringify(req.body), 'utf8');
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buf = chunk as Buffer;
    size += buf.length;
    if (size > maxBytes) throw new HttpError(413, 'payload_too_large', 'Données trop volumineuses.');
    chunks.push(buf);
  }
  return Buffer.concat(chunks);
}

export async function readJson<T = Record<string, unknown>>(req: ApiRequest, maxBytes = 512 * 1024): Promise<T> {
  const buf = await readBody(req, maxBytes);
  if (buf.length === 0) return {} as T;
  try {
    return JSON.parse(buf.toString('utf8')) as T;
  } catch {
    throw new HttpError(400, 'invalid_json', 'Données JSON invalides.');
  }
}

export function clientIp(req: ApiRequest): string {
  const fwd = req.headers['x-forwarded-for'];
  const first = Array.isArray(fwd) ? fwd[0] : fwd?.split(',')[0];
  return (first ?? req.socket?.remoteAddress ?? 'inconnu').trim();
}

export function getCookie(req: ApiRequest, name: string): string | undefined {
  const header = req.headers.cookie ?? '';
  for (const part of header.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return decodeURIComponent(rest.join('='));
  }
  return undefined;
}

export const SESSION_COOKIE = 'lcs_admin';
export const SESSION_MAX_AGE_SEC = 8 * 60 * 60;

export function setSessionCookie(res: ServerResponse, value: string): void {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_MAX_AGE_SEC}`
  );
}

export function clearSessionCookie(res: ServerResponse): void {
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`);
}

/** Limiteur de tentatives en mémoire (par instance serverless). Limite connue : voir le rapport. */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function hitRateLimit(key: string, max: number, windowMs: number): { ok: boolean; retryAfterSec: number } {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfterSec: 0 };
  }
  current.count += 1;
  if (current.count > max) {
    return { ok: false, retryAfterSec: Math.ceil((current.resetAt - now) / 1000) };
  }
  return { ok: true, retryAfterSec: 0 };
}

export function resetRateLimit(key: string): void {
  buckets.delete(key);
}
