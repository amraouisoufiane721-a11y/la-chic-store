import type { ServerResponse } from 'node:http';
import { allowMethods, clearSessionCookie, handleError, requireAjaxHeader, sendJson, type ApiRequest } from '../../server/lib/http';

export default async function handler(req: ApiRequest, res: ServerResponse) {
  if (!allowMethods(req, res, ['POST'])) return;
  try {
    requireAjaxHeader(req);
    clearSessionCookie(res);
    sendJson(res, 200, { ok: true });
  } catch (err) {
    handleError(res, err);
  }
}
