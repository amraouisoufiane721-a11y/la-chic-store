import { useEffect, useState } from 'react';
import { resolveImage } from '../../lib/imageDB';

/**
 * Admin-side thumbnail for image references (resolves idb: refs).
 */
export function ImageThumb({
  src,
  alt,
  className,
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
}) {
  const [url, setUrl] = useState<string | null>(src && !src.startsWith('idb:') ? src : null);

  useEffect(() => {
    let cancelled = false;
    if (!src) {
      setUrl(null);
      return;
    }
    if (!src.startsWith('idb:')) {
      setUrl(src);
      return;
    }
    resolveImage(src).then((u) => {
      if (!cancelled) setUrl(u);
    });
    return () => {
      cancelled = true;
    };
  }, [src]);

  if (!url) {
    return <div className={`bg-beige-light ${className ?? ''}`} aria-label={alt} />;
  }
  return <img src={url} alt={alt} className={className} loading="lazy" decoding="async" />;
}
