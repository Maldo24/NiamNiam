import { art } from '../lib/art';

export function Art({ kind, className = '' }: any) {
  return (
    <span
      className={`art-svg ${className}`}
      dangerouslySetInnerHTML={{ __html: art(kind) }}
    />
  );
}
