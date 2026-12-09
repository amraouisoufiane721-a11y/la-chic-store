import { HttpError, getCookie, type ApiRequest, SESSION_COOKIE } from './http';
import { getSessionSecret, verifySession } from './crypto';

/** Vérifie la session côté serveur. Lève une erreur 401 si absente ou invalide. */
export function requireSession(req: ApiRequest): { username: string } {
  const token = getCookie(req, SESSION_COOKIE);
  if (!token) throw new HttpError(401, 'unauthenticated', 'Connexion administrateur requise.');
  const payload = verifySession(token, getSessionSecret());
  if (!payload) throw new HttpError(401, 'unauthenticated', 'Session expirée. Reconnectez-vous.');
  return { username: payload.sub };
}
