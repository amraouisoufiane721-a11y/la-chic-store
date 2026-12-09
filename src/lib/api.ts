/**
 * Client HTTP vers les fonctions Vercel. Toutes les requêtes portent l'en-tête
 * de sécurité X-LCS-Request (protection CSRF) et les cookies de session.
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly extra?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const SECURITY_HEADER = { 'X-LCS-Request': '1' };

async function parse<T>(res: Response): Promise<T> {
  let data: Record<string, unknown> = {};
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    /* réponse sans JSON */
  }
  if (!res.ok) {
    const message =
      typeof data.message === 'string' ? data.message : `Erreur serveur (${res.status}). Réessayez.`;
    const code = typeof data.error === 'string' ? data.error : 'error';
    throw new ApiError(res.status, code, message, data);
  }
  return data as T;
}

function networkError(): ApiError {
  return new ApiError(0, 'network', 'Connexion impossible. Vérifiez votre réseau et réessayez.');
}

export async function apiGet<T>(path: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, { headers: { ...SECURITY_HEADER }, credentials: 'same-origin' });
  } catch {
    throw networkError();
  }
  return parse<T>(res);
}

export async function apiPost<T>(path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: 'POST',
      headers: { ...SECURITY_HEADER, 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(body ?? {}),
    });
  } catch {
    throw networkError();
  }
  return parse<T>(res);
}

/** Envoi binaire (photo). Le type MIME est vérifié à nouveau côté serveur. */
export async function apiUpload<T>(path: string, blob: Blob): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: 'POST',
      headers: { ...SECURITY_HEADER, 'Content-Type': blob.type || 'application/octet-stream' },
      credentials: 'same-origin',
      body: blob,
    });
  } catch {
    throw networkError();
  }
  return parse<T>(res);
}

/** Message utilisateur à afficher pour n'importe quelle erreur. */
export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return 'Une erreur inattendue est survenue.';
}
