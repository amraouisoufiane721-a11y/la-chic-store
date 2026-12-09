import type { ServerResponse } from 'node:http';
import { requireSession } from '../../server/lib/session';
import { readCatalog } from '../../server/lib/catalog';
import { allowMethods, handleError, HttpError, readJson, requireAjaxHeader, sendJson, type ApiRequest } from '../../server/lib/http';
import { deleteOwnPublicObject, isOwnPublicUrl } from '../../server/lib/store';

/** Supprime une photo, uniquement si elle n'est plus utilisée par un produit ou une catégorie. */
export default async function handler(req: ApiRequest, res: ServerResponse) {
  if (!allowMethods(req, res, ['POST'])) return;
  try {
    requireSession(req);
    requireAjaxHeader(req);
    const body = await readJson<{ url?: unknown }>(req, 4 * 1024);
    if (typeof body.url !== 'string' || !isOwnPublicUrl(body.url)) {
      throw new HttpError(400, 'validation', 'URL d\'image non autorisée.');
    }
    const { doc } = await readCatalog(true);
    const inUse =
      doc.products.some((p) => p.images.includes(body.url as string)) ||
      doc.categories.some((c) => c.image === body.url);
    if (inUse) throw new HttpError(409, 'image_in_use', 'Cette photo est encore utilisée. Retirez-la d\'abord.');
    await deleteOwnPublicObject(body.url);
    sendJson(res, 200, { ok: true });
  } catch (err) {
    handleError(res, err);
  }
}
