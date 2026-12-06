import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Art } from './Art';
import { Icon } from './Icon';
import { Empty } from './UI';
import { useFetch } from '../lib/useFetch';
import { bs, fromPrice, km, todayLine } from '../lib/format';
import { useLocationOrigin, withOrigin } from '../context/LocationContext';

const SUGGESTIONS = ['Tortas', 'Postres', 'Bebidas', 'Pizzas'];

/**
 * Contenido del buscador (sugerencias, "Lo más pedido" y resultados).
 * El campo de texto vive en la pantalla que lo usa, así el buscador se abre
 * en el mismo lugar sin cambiar de pantalla.
 */
export function SearchResults({
  term,
  onPick,
  onBusy,
}: {
  term: string;
  onPick: (value: string) => void;
  onBusy?: (busy: boolean) => void;
}) {
  const { origin, query: originQuery } = useLocationOrigin();
  const [type, setType] = useState<'productos' | 'negocios'>('productos');
  const [sort, setSort] = useState(origin ? 'cercano' : 'barato');

  // Sin ubicación no se puede ordenar por cercanía.
  useEffect(() => {
    if (!origin && sort === 'cercano') setSort('barato');
  }, [origin, sort]);

  const query = new URLSearchParams({
    q: term,
    type: type === 'productos' ? 'products' : 'businesses',
    sort,
  });
  const { data, loading, error, reload } = useFetch(
    term ? withOrigin(`/products/search?${query}`, originQuery) : null,
    [term, type, sort, originQuery]
  );
  const popular = useFetch(term ? null : '/products/popular');

  useEffect(() => {
    onBusy?.(loading);
  }, [loading, onBusy]);

  const products = data?.products || [];
  const businesses = data?.businesses || [];
  // Mientras llega la búsqueda nueva dejamos visibles los resultados anteriores.
  const refreshing = loading && Boolean(data);
  const popularItems = popular.data?.popular || [];

  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="chips scroll" role="radiogroup" aria-label="Buscar en">
        {(['productos', 'negocios'] as const).map((item) => (
          <button
            type="button"
            key={item}
            className={`chip ${type === item ? 'on' : ''}`}
            role="radio"
            aria-checked={type === item}
            onClick={() => setType(item)}
          >
            {item === 'productos' ? 'Productos' : 'Negocios'}
          </button>
        ))}
      </div>
      {type === 'productos' && term ? (
        <select
          className="inp"
          value={sort}
          aria-label="Ordenar resultados"
          onChange={(event) => setSort(event.target.value)}
        >
          <option value="cercano" disabled={!origin}>
            {origin ? 'Más cercano' : 'Más cercano (elige tu ubicación)'}
          </option>
          <option value="barato">Menor precio</option>
          <option value="caro">Mayor precio</option>
        </select>
      ) : null}

      <div className={`results ${refreshing ? 'is-refreshing' : ''}`} aria-busy={loading}>
        {!term ? (
          <>
            {popularItems.length ? (
              <div className="stack">
                <p className="lbl">Lo más pedido</p>
                <div className="chips">
                  {popularItems.map((item) => (
                    <button type="button" className="chip" key={item.name} onClick={() => onPick(item.name)}>
                      <Icon name="trend" />
                      {item.name}
                    </button>
                  ))}
                </div>
              </div>
            ) : popular.loading ? (
              <div className="chips" aria-label="Cargando lo más pedido">
                {[90, 120, 70].map((width) => (
                  <div className="sk" key={width} style={{ height: 44, width, borderRadius: 22 }} />
                ))}
              </div>
            ) : null}
            <div className="stack">
              <p className="lbl">Buscar por categoría</p>
              <div className="list">
                {SUGGESTIONS.map((item) => (
                  <button type="button" className="li" key={item} onClick={() => onPick(item)}>
                    <Icon name="search" className="chev" />
                    <span className="grow">{item}</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : loading && !data ? (
          <div className="stack" aria-label="Buscando">
            {[0, 1, 2].map((item) => (
              <div className="row" style={{ gap: 12 }} key={item}>
                <div className="sk" style={{ width: 84, height: 84, flex: 'none' }} />
                <div className="stack grow" style={{ flex: 1 }}>
                  <div className="sk" style={{ height: 14, width: '70%' }} />
                  <div className="sk" style={{ height: 12, width: '50%' }} />
                  <div className="sk" style={{ height: 12, width: '30%' }} />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <Empty
            icon="wifi"
            title="No pudimos buscar"
            text={error.message || 'Revisa tu conexión e inténtalo otra vez.'}
          >
            <button type="button" className="btn btn-s" onClick={reload}>
              Reintentar
            </button>
          </Empty>
        ) : type === 'productos' ? (
          products.length ? (
            <>
              <p className="muted" aria-live="polite">
                <b>{products.length}</b> {products.length === 1 ? 'resultado' : 'resultados'} para “{term}”
              </p>
              <div className="list">
                {products.map((product: any) => {
                  const distance = km(product.business?.distanceKm);
                  return (
                    <Link
                      className="li"
                      to={`/producto/${product.id}`}
                      key={product.id}
                      style={{ alignItems: 'flex-start' }}
                    >
                      <span
                        className="ph"
                        style={{ width: 84, height: 84, borderRadius: 12, overflow: 'hidden', flex: 'none' }}
                      >
                        <Art kind={product.art} photo={product.photo} alt={product.name} />
                      </span>
                      <span className="grow stack" style={{ gap: 2 }}>
                        <b>{product.name}</b>
                        <span className="muted">
                          {product.business?.name}
                          {distance ? ` · ${distance}` : ''}
                        </span>
                        <b className="num">
                          {product.sizes?.length > 1 ? 'Desde ' : ''}
                          {bs(fromPrice(product))}
                        </b>
                      </span>
                      <Icon name="chev" className="chev" />
                    </Link>
                  );
                })}
              </div>
            </>
          ) : (
            <Empty
              icon="search"
              title={`No encontramos “${term}”`}
              text="Revisa cómo lo escribiste o prueba con una categoría."
            >
              <div className="chips" style={{ justifyContent: 'center' }}>
                {SUGGESTIONS.slice(0, 3).map((item) => (
                  <button type="button" className="chip" key={item} onClick={() => onPick(item)}>
                    {item}
                  </button>
                ))}
              </div>
            </Empty>
          )
        ) : businesses.length ? (
          <>
            <p className="muted" aria-live="polite">
              <b>{businesses.length}</b> {businesses.length === 1 ? 'resultado' : 'resultados'} para “{term}”
            </p>
            <div className="list">
              {businesses.map((business: any) => {
                const line = todayLine(business);
                const distance = km(business.distanceKm);
                return (
                  <Link className="li" to={`/negocio/${business.id}`} key={business.id}>
                    <span
                      className="ph"
                      style={{ width: 64, height: 64, borderRadius: 12, overflow: 'hidden', flex: 'none' }}
                    >
                      <Art kind={business.art} photo={business.photo} alt={business.name} />
                    </span>
                    <span className="grow">
                      <b>{business.name}</b>
                      <span className="muted" style={{ display: 'block' }}>
                        {business.rubro}
                        {distance ? ` · ${distance}` : ''}
                      </span>
                      <span className={`tag ${line.className}`}>{line.text}</span>
                    </span>
                    <Icon name="chev" className="chev" />
                  </Link>
                );
              })}
            </div>
          </>
        ) : (
          <Empty
            icon="store"
            title={`No encontramos “${term}”`}
            text="Prueba con otro nombre o revisa la ortografía."
          />
        )}
      </div>
    </div>
  );
}
