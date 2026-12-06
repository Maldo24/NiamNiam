import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Art } from '../components/Art';
import { BellButton, CartButton, TabBar } from '../components/Chrome';
import { Icon } from '../components/Icon';
import { LocationPicker } from '../components/LocationPicker';
import { SearchResults } from '../components/SearchResults';
import { Empty } from '../components/UI';
import { useAuth } from '../context/AuthContext';
import { useLocationOrigin, withOrigin } from '../context/LocationContext';
import { useFetch } from '../lib/useFetch';
import { RUBROS, RUBRO_PL } from '../lib/constants';
import { clean, km, todayLine } from '../lib/format';

export function Home() {
  const { user } = useAuth();
  const { query: originQuery } = useLocationOrigin();
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const inputRef = useRef<HTMLInputElement>(null);

  // El buscador se abre aquí mismo (sin cambiar de pantalla): el saludo se
  // pliega, el campo sube y el contenido cambia con un fundido suave.
  const searching = params.has('buscar');
  const term = params.get('q') || '';
  const [input, setInput] = useState(term);
  const [busy, setBusy] = useState(false);

  const [rubro, setRubro] = useState('Todos');
  const { data, loading, error, reload } = useFetch(
    withOrigin(`/businesses?rubro=${encodeURIComponent(rubro)}`, originQuery),
    [rubro, originQuery]
  );
  const businesses = data?.businesses || [];

  const setTerm = useCallback(
    (value: string) => {
      const next = new URLSearchParams({ buscar: '1' });
      if (value) next.set('q', value);
      setParams(next, { replace: true, state: location.state });
    },
    [setParams, location.state]
  );

  // Busca mientras escribes, con una pequeña espera para no buscar letra por letra.
  useEffect(() => {
    if (!searching) return undefined;
    const next = clean(input);
    if (next === term) return undefined;
    const id = setTimeout(() => setTerm(next), next ? 300 : 0);
    return () => clearTimeout(id);
  }, [input, searching]);

  // Al volver atrás (botón del teléfono) se cierra el buscador y se limpia.
  useEffect(() => {
    if (!searching) setInput('');
    else setInput((current) => (clean(current) === term ? current : term));
  }, [searching]);

  const open = () => {
    if (searching) return;
    navigate('/?buscar=1', { state: { searchFromHome: true } });
  };

  const close = () => {
    inputRef.current?.blur();
    setInput('');
    if ((location.state as any)?.searchFromHome) navigate(-1);
    else navigate('/', { replace: true });
  };

  const pick = (value: string) => {
    setInput(value);
    setTerm(value);
    inputRef.current?.blur();
  };

  return (
    <div className={`scr home ${searching ? 'is-searching' : ''}`}>
      <div className="fold" aria-hidden={searching}>
        <div>
          <header className="hdr big">
            <h1>Hola, {String(user?.name || '').split(' ')[0]}</h1>
            <BellButton />
            <CartButton />
          </header>
        </div>
      </div>

      <div className="search-bar">
        <form
          className="search-box"
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            setTerm(clean(input));
            inputRef.current?.blur();
          }}
        >
          <Icon name="search" />
          <input
            ref={inputRef}
            type="search"
            value={input}
            placeholder="Busca postres o negocios"
            aria-label="Buscar postres o negocios"
            enterKeyHint="search"
            onFocus={open}
            onChange={(event) => {
              if (!searching) open();
              setInput(event.target.value);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape') close();
            }}
          />
          {searching && busy ? <span className="spinner" aria-label="Buscando" /> : null}
          {searching && input ? (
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
        <button
          type="button"
          className="cancel"
          onClick={close}
          tabIndex={searching ? 0 : -1}
          aria-hidden={!searching}
        >
          Cancelar
        </button>
      </div>

      <div className="content" key={searching ? 'search' : 'home'}>
        {searching ? (
          <div className="swap">
            <SearchResults term={term} onPick={pick} onBusy={setBusy} />
          </div>
        ) : (
          <div className="swap stack" style={{ gap: 16 }}>
            <div className="chips scroll" role="radiogroup" aria-label="Rubro">
              {['Todos', ...RUBROS.filter((item) => item !== 'Otro')].map((item) => (
                <button
                  type="button"
                  className={`chip ${rubro === item ? 'on' : ''}`}
                  key={item}
                  role="radio"
                  aria-checked={rubro === item}
                  onClick={() => setRubro(item)}
                >
                  {item === 'Todos' ? item : RUBRO_PL[item] || item}
                </button>
              ))}
            </div>
            <div className="stack" style={{ gap: 8 }}>
              <h2 className="h-sec">Negocios</h2>
              <LocationPicker />
            </div>
            {loading && !data ? (
              <div className="bizgrid" aria-label="Cargando negocios">
                {[0, 1, 2, 3].map((item) => (
                  <div className="stack" key={item}>
                    <div className="sk" style={{ aspectRatio: '4/3' }} />
                    <div className="sk" style={{ height: 14, width: '80%' }} />
                    <div className="sk" style={{ height: 12, width: '55%' }} />
                  </div>
                ))}
              </div>
            ) : error ? (
              <Empty
                icon="wifi"
                title="No pudimos cargar los negocios"
                text={error.message || 'Revisa tu conexión e inténtalo otra vez.'}
              >
                <button type="button" className="btn btn-s" onClick={reload}>
                  Reintentar
                </button>
              </Empty>
            ) : businesses.length === 0 ? (
              <Empty
                icon="store"
                title={`Aún no hay ${
                  rubro === 'Todos' ? 'negocios' : (RUBRO_PL[rubro] || rubro).toLowerCase()
                }`}
                text="Estamos sumando negocios nuevos. Mientras tanto, mira las otras categorías."
              >
                <button type="button" className="btn btn-s" onClick={() => setRubro('Todos')}>
                  Ver todos
                </button>
              </Empty>
            ) : (
              <div className={`bizgrid fadable ${loading ? 'is-refreshing' : ''}`} aria-busy={loading}>
                {businesses.map((business: any) => {
                  const line = todayLine(business);
                  const distance = km(business.distanceKm);
                  return (
                    <Link className="bizcard" to={`/negocio/${business.id}`} key={business.id}>
                      <div className="ph">
                        <Art kind={business.art} photo={business.photo} alt={business.name} />
                      </div>
                      <b>{business.name}</b>
                      <span className="muted">
                        {business.rubro}
                        {distance ? ` · ${distance}` : ''}
                      </span>
                      <span className={`tag ${line.className}`} style={{ alignSelf: 'flex-start' }}>
                        {line.text}
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
      <TabBar active="/" />
    </div>
  );
}
