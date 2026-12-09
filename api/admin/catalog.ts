import type { ServerResponse } from 'node:http';
import { requireSession } from '../../server/lib/session';
import { mutateCatalog, publicView, readCatalog } from '../../server/lib/catalog';
import {
  allowMethods, handleError, HttpError, readJson, requireAjaxHeader, sendJson, type ApiRequest,
} from '../../server/lib/http';

/** GET : lecture fraîche (sans cache) du catalogue, pour l'administration. */
/** POST : applique une modification si la version attendue est la bonne. */
export default async function handler(req: ApiRequest, res: ServerResponse) {
  if (!allowMethods(req, res, ['GET', 'POST'])) return;
  try {
    requireSession(req);
    if (req.method === 'GET') {
      const { doc } = await readCatalog(true);
      sendJson(res, 200, publicView(doc));
      return;
    }
    requireAjaxHeader(req);
    const body = await readJson<{ expectedVersion?: unknown; action?: unknown; payload?: unknown }>(req, 2 * 1024 * 1024);
    if (typeof body.expectedVersion !== 'number' || !Number.isInteger(body.expectedVersion)) {
      throw new HttpError(400, 'validation', 'Version attendue manquante.');
    }
    if (typeof body.action !== 'string') throw new HttpError(400, 'validation', 'Action manquante.');
    const doc = await mutateCatalog(body.expectedVersion, body.action, body.payload);
    sendJson(res, 200, publicView(doc));
  } catch (err) {
    handleError(res, err);
  }
}
