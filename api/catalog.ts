import type { ServerResponse } from 'node:http';
import { allowMethods, handleError, sendJson, type ApiRequest } from '../server/lib/http';
import { publicView, readCatalog } from '../server/lib/catalog';

/** Catalogue public : lu par tous les visiteurs. Mis en cache 15 s par le CDN de Vercel. */
export default async function handler(req: ApiRequest, res: ServerResponse) {
  if (!allowMethods(req, res, ['GET', 'HEAD'])) return;
  try {
    const { doc } = await readCatalog(false);
    sendJson(res, 200, publicView(doc), {
      // max-age=0 : le navigateur revalide à chaque visite (sinon il réutilise l'ancien catalogue).
      // s-maxage : le CDN Vercel garde la réponse 15 s pour limiter les appels de fonction.
      'Cache-Control': 'public, max-age=0, s-maxage=15, stale-while-revalidate=60',
    });
  } catch (err) {
    handleError(res, err);
  }
}
