import type { ServerResponse } from 'node:http';
import { getAccount } from '../../server/lib/account';
import { getCookie, handleError, allowMethods, sendJson, type ApiRequest, SESSION_COOKIE } from '../../server/lib/http';
import { getSessionSecret, verifySession } from '../../server/lib/crypto';

export default async function handler(req: ApiRequest, res: ServerResponse) {
  if (!allowMethods(req, res, ['GET'])) return;
  try {
    const account = await getAccount();
    const token = getCookie(req, SESSION_COOKIE);
    const payload = token ? verifySession(token, getSessionSecret()) : null;
    sendJson(res, 200, {
      authenticated: Boolean(payload),
      username: payload?.sub ?? null,
      setupRequired: account === null,
    });
  } catch (err) {
    handleError(res, err);
  }
}
