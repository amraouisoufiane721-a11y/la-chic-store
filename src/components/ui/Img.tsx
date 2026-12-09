import { useEffect, useState } from 'react';
import { resolveImage } from '../../lib/imageDB';

/**
 * Displays a product image reference. Uploaded images are stored in
 * IndexedDB ("idb:<id>") and resolved to an object URL asynchronously;
 * external URLs are shown directly.
 */
export function Img({ src, alt, className, loading = 'lazy' }: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}) {
  const [resolved, setResolved] = useState<string | null>(
    src && !src.startsWith('idb:') ? src : null
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setFailed(false);
    if (!src) {
      setResolved(null);
      return;
    }
    if (!src.startsWith('idb:')) {
      setResolved(src);
      return;
    }
    resolveImage(src).then((url) => {
      if (!cancelled) setResolved(url);
    });
    return () => {
      cancelled = true;
    };
  }, [src]);

  if (!resolved || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center bg-beige-light text-beige-dark ${className ?? ''}`}
      >
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="9" cy="9" r="2" />
          <path d="m21 15-5-5L5 21" />
        </svg>
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      className={className}
      loading={loading}
      decoding="async"
      onError={() => setFailed(true)}
      draggable={false}
    />
  );
}
