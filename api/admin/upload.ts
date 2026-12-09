import type { ServerResponse } from 'node:http';
import { requireSession } from '../../server/lib/session';
import { allowMethods, handleError, HttpError, readBody, requireAjaxHeader, sendJson, type ApiRequest } from '../../server/lib/http';
import { putObject } from '../../server/lib/store';

const MAX_BYTES = 4 * 1024 * 1024; // limite du corps des fonctions Vercel : 4,5 Mo

/** Vérifie la signature binaire réelle du fichier (pas seulement son type déclaré). */
function sniffImage(buf: Buffer): { type: string; ext: string } | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { type: 'image/jpeg', ext: 'jpg' };
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { type: 'image/png', ext: 'png' };
  }
  if (buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') {
    return { type: 'image/webp', ext: 'webp' };
  }
  return null;
}

export default async function handler(req: ApiRequest, res: ServerResponse) {
  if (!allowMethods(req, res, ['POST'])) return;
  try {
    requireSession(req);
    requireAjaxHeader(req);
    const buf = await readBody(req, MAX_BYTES);
    if (buf.length === 0) throw new HttpError(400, 'validation', 'Fichier vide.');
    const sniffed = sniffImage(buf);
    if (!sniffed) throw new HttpError(415, 'unsupported_media', 'Format non supporté : JPEG, PNG ou WebP uniquement.');
    const { url } = await putObject('public', `products/${Date.now().toString(36)}.${sniffed.ext}`, buf, {
      contentType: sniffed.type,
      cacheControlMaxAge: 31536000,
      addRandomSuffix: true,
    });
    sendJson(res, 201, { url });
  } catch (err) {
    handleError(res, err);
  }
}
