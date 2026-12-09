import type { ServerResponse } from 'node:http';
import { allowMethods, handleError, sendJson, type ApiRequest } from '../server/lib/http';
import { publicView, readCatalog } from '../server/lib/catalog';

/** Catalogue public : lu par tous les visiteurs. Mis en cache 15 s par le CDN de Vercel. */
export default async function handler(req: ApiRequest, res: ServerResponse) {
  if (!allowMethods(req, res, ['GET', 'HEAD'])) return;
  try {
    const { doc } = await readCatalog(false);
    sendJson(res, 200, publicView(doc), {
      'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=60',
    });
  } catch (err) {
    handleError(res, err);
  }
}
