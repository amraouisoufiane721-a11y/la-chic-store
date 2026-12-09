import type { ServerResponse } from 'node:http';
import { getAccount } from '../../server/lib/account';
import { hashPassword, signSession, verifyPassword, getSessionSecret } from '../../server/lib/crypto';
import {
  allowMethods, clearSessionCookie, clientIp, handleError, HttpError, hitRateLimit, readJson,
  requireAjaxHeader, resetRateLimit, sendJson, setSessionCookie, SESSION_MAX_AGE_SEC, type ApiRequest,
} from '../../server/lib/http';

const WINDOW_MS = 15 * 60 * 1000;

export default async function handler(req: ApiRequest, res: ServerResponse) {
  if (!allowMethods(req, res, ['POST'])) return;
  try {
    requireAjaxHeader(req);
    const body = await readJson<{ username?: unknown; password?: unknown }>(req, 4 * 1024);
    const username = typeof body.username === 'string' ? body.username.trim().toLowerCase().slice(0, 64) : '';
    const password = typeof body.password === 'string' ? body.password.slice(0, 256) : '';

    // Deux compteurs : par adresse IP (tous comptes confondus) et par identifiant.
    const ipLimit = hitRateLimit(`login:ip:${clientIp(req)}`, 30, WINDOW_MS);
    const userKey = `login:user:${username}`;
    const userLimit = hitRateLimit(userKey, 5, WINDOW_MS);
    if (!ipLimit.ok || !userLimit.ok) {
      const retry = Math.max(ipLimit.retryAfterSec, userLimit.retryAfterSec);
      res.setHeader('Retry-After', String(retry));
      throw new HttpError(429, 'rate_limited', `Trop de tentatives. Réessayez dans ${Math.ceil(retry / 60)} minute(s).`, { retryAfter: retry });
    }

    const account = await getAccount();
    if (!account) {
      // Pas de compte : on répond comme pour un mauvais mot de passe.
      await hashPassword(password || 'x');
      throw new HttpError(401, 'invalid_credentials', 'Identifiant ou mot de passe incorrect.');
    }
    const valid =
      username === account.username && (await verifyPassword(password, account.passwordHash));
    if (!valid) {
      throw new HttpError(401, 'invalid_credentials', 'Identifiant ou mot de passe incorrect.');
    }

    resetRateLimit(userKey);
    const now = Math.floor(Date.now() / 1000);
    const token = signSession({ sub: account.username, iat: now, exp: now + SESSION_MAX_AGE_SEC }, getSessionSecret());
    setSessionCookie(res, token);
    sendJson(res, 200, { ok: true, username: account.username });
  } catch (err) {
    clearSessionCookie(res);
    handleError(res, err);
  }
}
