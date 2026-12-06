import { useEffect, useState } from 'react';
import { art } from '../lib/art';
import { imageUrl } from '../lib/images';

/**
 * Foto real si existe; si no hay (o no carga), la ilustración del rubro.
 * La foto aparece con un fundido suave cuando termina de cargar.
 */
export function Art({ kind, photo, alt = '', className = '' }: any) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [photo]);

  if (photo && !failed) {
    return (
      <span className={`art-photo ${loaded ? 'is-loaded' : ''} ${className}`}>
        <img
          src={photo.startsWith('data:') ? photo : imageUrl(photo)}
          alt={alt}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
        />
      </span>
    );
  }

  return (
    <span
      className={`art-svg ${className}`}
      role={alt ? 'img' : undefined}
      aria-label={alt || undefined}
      dangerouslySetInnerHTML={{ __html: art(kind) }}
    />
  );
}
