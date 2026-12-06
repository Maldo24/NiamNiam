import { Navigate, useSearchParams } from 'react-router-dom';

/**
 * /buscar?q=… sigue funcionando (avisos, "Pedir de nuevo"), pero el buscador
 * ahora vive dentro de Inicio para que abrirlo no cambie de pantalla.
 */
export function Search() {
  const [params] = useSearchParams();
  const next = new URLSearchParams({ buscar: '1' });
  const q = (params.get('q') || '').replace(/\s+/g, ' ').trim();
  if (q) next.set('q', q);
  return <Navigate to={`/?${next}`} replace />;
}
