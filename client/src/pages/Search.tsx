import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Art } from '../components/Art';
import { Icon } from '../components/Icon';
import { Empty } from '../components/UI';
import { useFetch } from '../lib/useFetch';
import { bs, fromPrice, todayLine } from '../lib/format';

const POPULAR = ['Tortas de cumpleaños', 'Brownies', 'Cheesecake', 'Capuchino', 'Pizza familiar'];

export function Search() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [input, setInput] = useState(params.get('q') || '');
  const [term, setTerm] = useState(params.get('q') || '');
  const [type, setType] = useState<'productos' | 'negocios'>('productos');
  const [sort, setSort] = useState('cercano');

  // El cursor queda en el buscador apenas se abre la pantalla.
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Busca mientras escribes (con una pequeña espera para no buscar letra por letra).
  useEffect(() => {
    const next = input.trim();
    if (next === term) return undefined;
    const id = setTimeout(() => setTerm(next), next ? 300 : 0);
    return () => clearTimeout(id);
  }, [input]);

  const query = new URLSearchParams({
    q: term,
    type: type === 'productos' ? 'products' : 'businesses',
    sort,
  });

  const { data, loading, error } = useFetch(term ? `/products/search?${query}` : null, [
    term,
    type,
    sort,
  ]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setTerm(input.trim());
    inputRef.current?.blur();
  };

  const runSearch = (value: string) => {
    setInput(value);
    setTerm(value);
  };

  const products = data?.products || [];
  const businesses = data?.businesses || [];
  // Mientras llega la búsqueda nueva dejamos visibles los resultados anteriores.
  const refreshing = loading && Boolean(data);

  return (
    <div className="scr">
      <header className="hdr big">
        <button
          type="button"
          className="ibtn"
          onClick={() =>
            window.history.state?.idx > 0 ? navigate(-1) : navigate('/')
          }
          aria-label="Volver"
        >
          <Icon name="back" />
        </button>
        <h1>Buscar</h1>
      </header>
      <div className="content">
        <form className="search-box" onSubmit={submit} role="search">
          <Icon name="search" />
          <input
            ref={inputRef}
            type="search"
            value={input}
            placeholder="Busca postres o negocios"
            aria-label="Buscar"
            enterKeyHint="search"
            onChange={(event) => setInput(event.target.value)}
          />
          {loading ? <span className="spinner" aria-label="Buscando" /> : null}
          {input ? (
            <button
              type="button"
              className="ibtn sm"
              onClick={() => {
                setInput('');
                setTerm('');
                inputRef.current?.focus();
              }}
              aria-label="Borrar búsqueda"
            >
              <Icon name="x" />
            </button>
          ) : null}
        </form>
        <div className="chips scroll" role="radiogroup" aria-label="Buscar en">
          <button
            type="button"
            className={`chip ${type === 'productos' ? 'on' : ''}`}
            role="radio"
            aria-checked={type === 'productos'}
            onClick={() => setType('productos')}
          >
            Productos
          </button>
          <button
            type="button"
            className={`chip ${type === 'negocios' ? 'on' : ''}`}
            role="radio"
            aria-checked={type === 'negocios'}
            onClick={() => setType('negocios')}
          >
            Negocios
          </button>
        </div>
        {type === 'productos' && term ? (
          <select
            className="inp"
            value={sort}
            aria-label="Ordenar resultados"
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="cercano">Más cercano</option>
            <option value="barato">Menor precio</option>
            <option value="caro">Mayor precio</option>
          </select>
        ) : null}

        <div className={`results ${refreshing ? 'is-refreshing' : ''}`} aria-busy={loading}>
        {!term ? (
          <>
            <div className="stack">
              <p className="lbl">Lo más pedido</p>
              <div className="chips">
                {POPULAR.map((item) => (
                  <button className="chip" key={item} onClick={() => runSearch(item)}>
                    <Icon name="trend" />
                    {item}
                  </button>
                ))}
              </div>
            </div>
            <div className="stack">
              <p className="lbl">Sugerencias</p>
              <div className="list">
                {['Tortas', 'Postres', 'Bebidas', 'Pizzas'].map((item) => (
                  <button className="li" key={item} onClick={() => runSearch(item)}>
                    <Icon name="search" className="chev" />
                    <span className="grow">{item}</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : loading && !data ? (
          <div className="stack">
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
          />
        ) : type === 'productos' ? (
          products.length ? (
            <>
              <p className="muted">
                <b>{products.length}</b>{' '}
                {products.length === 1 ? 'resultado' : 'resultados'} para “{term}”
              </p>
              <div className="list">
                {products.map((product: any) => (
                  <Link
                    className="li"
                    to={`/producto/${product.id}`}
                    key={product.id}
                    style={{ alignItems: 'flex-start' }}
                  >
                    <span
                      className="ph"
                      style={{
                        width: 84,
                        height: 84,
                        borderRadius: 12,
                        overflow: 'hidden',
                        flex: 'none',
                      }}
                    >
                      <Art kind={product.art} />
                    </span>
                    <span className="grow stack" style={{ gap: 2 }}>
                      <b>{product.name}</b>
                      <span className="muted">
                        {product.business?.name} ·{' '}
                        {String(product.business?.distanceKm ?? 0).replace('.', ',')} km
                      </span>
                      <b className="num">
                        {product.sizes?.length > 1 ? 'Desde ' : ''}
                        {bs(fromPrice(product))}
                      </b>
                    </span>
                    <Icon name="chev" className="chev" />
                  </Link>
                ))}
              </div>
            </>
          ) : (
            <Empty
              icon="search"
              title={`No encontramos “${term}”`}
              text="Revisa cómo lo escribiste o prueba con una categoría."
            >
              <div className="chips" style={{ justifyContent: 'center' }}>
                {['Tortas', 'Postres', 'Bebidas'].map((item) => (
                  <button className="chip" key={item} onClick={() => runSearch(item)}>
                    {item}
                  </button>
                ))}
              </div>
            </Empty>
          )
        ) : businesses.length ? (
          <>
            <p className="muted">
              <b>{businesses.length}</b>{' '}
              {businesses.length === 1 ? 'resultado' : 'resultados'} para “{term}”
            </p>
            <div className="list">
              {businesses.map((business: any) => {
                const line = todayLine(business);
                return (
                  <Link className="li" to={`/negocio/${business.id}`} key={business.id}>
                    <span
                      className="ph"
                      style={{
                        width: 64,
                        height: 64,
                        borderRadius: 12,
                        overflow: 'hidden',
                        flex: 'none',
                      }}
                    >
                      <Art kind={business.art} />
                    </span>
                    <span className="grow">
                      <b>{business.name}</b>
                      <span className="muted" style={{ display: 'block' }}>
                        {business.rubro} · {String(business.distanceKm).replace('.', ',')} km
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
    </div>
  );
}
