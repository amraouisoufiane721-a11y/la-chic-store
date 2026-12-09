import type { ServerResponse } from 'node:http';
import { createAccount, getAccount } from '../server/lib/account';
import { hashPassword, safeEqualStrings } from '../server/lib/crypto';
import {
  allowMethods, handleError, HttpError, hitRateLimit, readJson, requireAjaxHeader, sendJson, clientIp, type ApiRequest,
} from '../server/lib/http';
import { ConflictError } from '../server/lib/store';

const USERNAME = /^[a-zA-Z0-9_.-]{3,32}$/;

function validateCredentials(username: unknown, password: unknown): { username: string; password: string } {
  if (typeof username !== 'string' || !USERNAME.test(username)) {
    throw new HttpError(400, 'validation', 'Identifiant : 3 à 32 caractères (lettres, chiffres, _ . -).');
  }
  if (typeof password !== 'string' || password.length < 12 || password.length > 256) {
    throw new HttpError(400, 'validation', 'Mot de passe : au moins 12 caractères.');
  }
  if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
    throw new HttpError(400, 'validation', 'Mot de passe : mélangez lettres et chiffres.');
  }
  if (password.toLowerCase().includes(username.toLowerCase())) {
    throw new HttpError(400, 'validation', 'Le mot de passe ne doit pas contenir l\'identifiant.');
  }
  return { username: username.toLowerCase(), password };
}

/**
 * Configuration initiale. Accessible UNE SEULE FOIS :
 * - GET indique si la configuration est encore nécessaire ;
 * - POST crée le compte si (1) aucun compte n'existe, (2) le secret SETUP_SECRET est correct.
 * Après création, POST renvoie toujours 409, même avec le bon secret.
 */
export default async function handler(req: ApiRequest, res: ServerResponse) {
  if (!allowMethods(req, res, ['GET', 'POST'])) return;
  try {
    if (req.method === 'GET') {
      const existing = await getAccount();
      sendJson(res, 200, { setupRequired: existing === null });
      return;
    }

    requireAjaxHeader(req);
    const limit = hitRateLimit(`setup:${clientIp(req)}`, 10, 60 * 60 * 1000);
    if (!limit.ok) {
      throw new HttpError(429, 'rate_limited', 'Trop de tentatives. Réessayez plus tard.', { retryAfter: limit.retryAfterSec });
    }

    if ((await getAccount()) !== null) {
      throw new HttpError(409, 'setup_closed', 'La configuration initiale est terminée. Connectez-vous sur /admin/login.');
    }

    const setupSecret = process.env.SETUP_SECRET ?? '';
    if (setupSecret.length < 32) {
      throw new HttpError(503, 'config', 'SETUP_SECRET est manquant ou trop court dans les variables Vercel.');
    }
    const body = await readJson<{ setupSecret?: unknown; username?: unknown; password?: unknown }>(req);
    if (typeof body.setupSecret !== 'string' || !safeEqualStrings(body.setupSecret, setupSecret)) {
      throw new HttpError(403, 'forbidden', 'Code de configuration incorrect.');
    }

    const creds = validateCredentials(body.username, body.password);
    const passwordHash = await hashPassword(creds.password);
    try {
      await createAccount({ username: creds.username, passwordHash, createdAt: new Date().toISOString() });
    } catch (err) {
      if (err instanceof ConflictError) {
        throw new HttpError(409, 'setup_closed', 'La configuration initiale est terminée. Connectez-vous sur /admin/login.');
      }
      throw err;
    }
    sendJson(res, 201, { ok: true });
  } catch (err) {
    handleError(res, err);
  }
}
