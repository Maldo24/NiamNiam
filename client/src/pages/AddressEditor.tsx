import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Header } from '../components/Chrome';
import { Icon } from '../components/Icon';
import { MapPicker } from '../components/MapPicker';
import { Alert, Empty, ErrorBanner, Field, Sheet } from '../components/UI';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';
import { ANAMES } from '../lib/constants';
import { CBBA_CENTER, pointOf, reverseGeocode, samePoint, searchPlaces } from '../lib/geo';
import type { LatLng, Place } from '../lib/geo';
import { useFetch } from '../lib/useFetch';

export function AddressEditor() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const { update } = useCart();
  const { toast } = useToast();
  const seller = location.pathname.startsWith('/vendedor');
  const { data: mine, loading: loadingMine } = useFetch(
    seller ? '/businesses/mine' : null,
    [seller]
  );
  const business = mine?.business;
  const isNew = !id || id === 'nuevo';
  const list = seller ? business?.locations || [] : user?.addresses || [];
  const editing = !isNew ? list.find((item: any) => item.id === id) : null;

  const [point, setPoint] = useState<LatLng>(CBBA_CENTER);
  const [address, setAddress] = useState('');
  const [zone, setZone] = useState('');
  // Estado de la consulta "¿qué calle es esta?" al mover el mapa.
  const [geoStatus, setGeoStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const skipGeocode = useRef(true);
  // Buscador de calles o lugares.
  const [query, setQuery] = useState('');
  const [places, setPlaces] = useState<Place[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [name, setName] = useState('');
  const [customName, setCustomName] = useState(false);
  const [reference, setReference] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [initial, setInitial] = useState({ point: CBBA_CENTER, address: '', name: '', reference: '' });
  const [locating, setLocating] = useState(false);
  const [locNote, setLocNote] = useState<{ kind: string; text: string } | null>(null);

  const dirty =
    !samePoint(point, initial.point) ||
    address !== initial.address ||
    name !== initial.name ||
    reference !== initial.reference;

  // Carga un lugar guardado (o deja el formulario vacío) sin consultar la calle.
  const load = (item: any) => {
    const nextPoint = (item && pointOf(item)) || CBBA_CENTER;
    skipGeocode.current = true;
    setPoint(nextPoint);
    setAddress(item?.address || '');
    setZone(item?.zone || '');
    setName(item?.name || '');
    setReference(item?.reference || '');
    setInitial({
      point: nextPoint,
      address: item?.address || '',
      name: item?.name || '',
      reference: item?.reference || '',
    });
  };

  // Al mover el mapa, buscamos el nombre de la calle (con una pequeña espera).
  useEffect(() => {
    if (skipGeocode.current) {
      skipGeocode.current = false;
      return undefined;
    }
    const controller = new AbortController();
    setGeoStatus('loading');
    const timer = setTimeout(async () => {
      try {
        const found = await reverseGeocode(point, controller.signal);
        setAddress(found.address || 'Punto marcado en el mapa');
        setZone(found.zone);
        setGeoStatus('idle');
        setErrors((previous) => ({ ...previous, address: '' }));
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
        setGeoStatus('error');
        setAddress((current) => current || 'Punto marcado en el mapa');
      }
    }, 600);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [point.lat, point.lng]);

  // Sugerencias mientras escribe en "Buscar calle o lugar".
  useEffect(() => {
    const text = query.replace(/\s+/g, ' ').trim();
    if (text.length < 3) {
      setPlaces([]);
      setSearching(false);
      setSearchError('');
      return undefined;
    }
    const controller = new AbortController();
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const found = await searchPlaces(text, controller.signal);
        setPlaces(found);
        setSearchError(found.length ? '' : 'No encontramos ese lugar. Prueba con otra calle o mueve el mapa.');
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
        setPlaces([]);
        setSearchError('No pudimos buscar ahora. Mueve el mapa hasta tu puerta.');
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 500);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const choosePlace = (place: Place) => {
    setQuery('');
    setPlaces([]);
    setLocNote({ kind: 's', text: `Te llevamos a ${place.label}. Mueve el mapa para marcar la puerta exacta.` });
    // Usamos el nombre del lugar elegido en vez de volver a consultarlo.
    skipGeocode.current = true;
    setAddress(place.label);
    setZone(place.zone);
    setErrors((previous) => ({ ...previous, address: '' }));
    setPoint(place.point);
  };

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  useEffect(() => {
    if (seller) {
      if (!business) return;
      load(editing);
      setCustomName(false);
      return;
    }
    if (editing) {
      load(editing);
      setCustomName(
        Boolean(editing.name) && !ANAMES.includes(String(editing.name))
      );
    }
  }, [seller, business?.id, editing?.id]);

  if (seller && loadingMine) {
    return (
      <div className="scr">
        <Header title="Sucursal" />
        <div className="content">
          <div className="sk" style={{ height: 180 }} />
          <div className="sk" style={{ height: 44 }} />
        </div>
      </div>
    );
  }

  if (seller && !business) {
    return (
      <div className="scr">
        <Header title="Sucursal" />
        <div className="content">
          <Empty
            icon="store"
            title="No encontramos tu negocio"
            text="Vuelve a iniciar sesión o completa tu registro de vendedor."
          />
        </div>
      </div>
    );
  }

  const title = isNew
    ? seller
      ? 'Nueva sucursal'
      : 'Nueva dirección'
    : seller
    ? 'Editar sucursal'
    : 'Editar dirección';

  const leave = () => {
    if (dirty && !saving) setConfirmLeave(true);
    else navigate(-1);
  };

  const locateMe = () => {
    if (!navigator.geolocation) {
      setLocNote({
        kind: 'w',
        text: 'Tu navegador no permite usar la ubicación. Busca tu calle o mueve el mapa.',
      });
      return;
    }
    setLocating(true);
    setLocNote(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const accuracy = Math.round(position.coords.accuracy || 0);
        setPoint({ lat: position.coords.latitude, lng: position.coords.longitude });
        setErrors((previous) => ({ ...previous, address: '' }));
        setLocNote(
          accuracy && accuracy > 80
            ? {
                kind: 'w',
                text: `Te ubicamos con un margen de unos ${accuracy} m. Mueve el mapa hasta tu puerta exacta.`,
              }
            : {
                kind: 's',
                text: 'Marcamos tu ubicación actual. Si no es exacta, mueve el mapa para ajustarla.',
              }
        );
        setLocating(false);
      },
      (err) => {
        setLocNote({
          kind: 'w',
          text:
            err.code === err.PERMISSION_DENIED
              ? 'No diste permiso para usar tu ubicación. Busca tu calle o mueve el mapa.'
              : 'No pudimos obtener tu ubicación. Inténtalo otra vez, busca tu calle o mueve el mapa.',
        });
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const save = async () => {
    const next: Record<string, string> = {};
    if (seller && !name.trim()) {
      next.name = 'Ponle un nombre a la sucursal, por ejemplo Sucursal Norte.';
    }
    if (!address.trim()) next.address = 'Mueve el mapa hasta tu puerta o busca tu calle.';
    if (geoStatus === 'loading') return;
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaving(true);
    try {
      if (seller) {
        const payload = {
          name: name.trim(),
          address: address.trim(),
          zone,
          reference: reference.trim(),
          geo: point,
        };
        const locations = isNew
          ? [...list, payload]
          : list.map((item: any) =>
              item.id === editing?.id ? payload : item
            );
        await api(`/businesses/${business.id}`, {
          method: 'PATCH',
          body: { locations },
        });
        toast(
          isNew
            ? `Guardaste ${payload.name}`
            : `Guardaste los cambios de ${payload.name}`
        );
      } else {
        const payload = {
          name: name.trim(),
          address: address.trim(),
          zone,
          reference: reference.trim(),
          geo: point,
        };
        const data = isNew
          ? await api('/auth/me/addresses', { method: 'POST', body: payload })
          : await api(`/auth/me/addresses/${editing.id}`, {
              method: 'PATCH',
              body: payload,
            });
        setUser(data.user);
        if (isNew && params.get('from') === 'cart') {
          const created = data.user.addresses[data.user.addresses.length - 1];
          update({ addressId: created.id });
        }
        toast(
          isNew
            ? `Guardaste ${payload.name || payload.address}`
            : `Guardaste los cambios de ${payload.name || payload.address}`
        );
      }
      navigate(-1);
    } catch (err: any) {
      setErrors({ form: err.message || 'No pudimos guardar.' });
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setSaving(true);
    try {
      if (seller) {
        const locations = list
          .filter((item: any) => item.id !== editing.id)
          .map((item: any) => ({
            name: item.name,
            address: item.address,
            zone: item.zone,
            reference: item.reference,
            pin: item.pin,
            geo: item.geo,
          }));
        await api(`/businesses/${business.id}`, {
          method: 'PATCH',
          body: { locations },
        });
      } else {
        const data = await api(`/auth/me/addresses/${editing.id}`, {
          method: 'DELETE',
        });
        setUser(data.user);
        if (params.get('from') === 'cart') {
          update({ addressId: data.user.addresses[0]?.id || null });
        }
      }
      setConfirmDelete(false);
      toast(`Eliminaste ${editing.name || editing.address}`);
      navigate(-1);
    } catch (err: any) {
      setErrors({ form: err.message || 'No pudimos eliminar.' });
      setConfirmDelete(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="scr">
      <Header title={title} onBack={leave} />
      <div className="content">
        <ErrorBanner error={errors.form} />
        <button
          type="button"
          className="btn btn-s"
          onClick={locateMe}
          disabled={locating}
        >
          <Icon name="pin" />
          {locating ? 'Buscando tu ubicación…' : 'Usar mi ubicación actual'}
        </button>
        {locNote ? <Alert kind={locNote.kind} title={locNote.text} /> : null}
        <div className="field place-search">
          <label className="flabel" htmlFor="place-q">
            Buscar calle o lugar
          </label>
          <div className="search-box">
            <Icon name="search" />
            <input
              id="place-q"
              type="search"
              value={query}
              placeholder="Ej. Av. América y Pando"
              autoComplete="off"
              aria-autocomplete="list"
              aria-controls="place-list"
              aria-expanded={places.length > 0}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') setQuery('');
                if (event.key === 'Enter') {
                  event.preventDefault();
                  if (places[0]) choosePlace(places[0]);
                }
              }}
            />
            {searching ? <span className="spinner" aria-label="Buscando" /> : null}
            {query ? (
              <button type="button" className="ibtn sm" onClick={() => setQuery('')} aria-label="Borrar búsqueda">
                <Icon name="x" />
              </button>
            ) : null}
          </div>
          {places.length ? (
            <div className="list place-list" id="place-list" role="listbox" aria-label="Lugares encontrados">
              {places.map((place) => (
                <button
                  type="button"
                  className="li"
                  role="option"
                  aria-selected="false"
                  key={place.id}
                  onClick={() => choosePlace(place)}
                >
                  <Icon name="pin" />
                  <span className="grow">
                    <b>{place.label}</b>
                    {place.detail ? (
                      <span className="muted" style={{ display: 'block' }}>
                        {place.detail}
                      </span>
                    ) : null}
                  </span>
                </button>
              ))}
            </div>
          ) : searchError ? (
            <p className="hint" role="status">
              <Icon name="info" />
              <span>{searchError}</span>
            </p>
          ) : null}
        </div>

        <Field
          label={seller ? 'Pon el marcador en la puerta de tu local' : 'Pon el marcador en tu puerta'}
          hint="Arrastra el mapa o toca un lugar; el marcador queda al centro."
          error={errors.address}
        >
          <MapPicker
            point={point}
            onChange={(next) => {
              if (!samePoint(next, point)) setPoint(next);
            }}
          />
        </Field>

        <Field
          label="Dirección"
          htmlFor="addr-line"
          hint={
            geoStatus === 'loading'
              ? 'Buscando el nombre de la calle…'
              : geoStatus === 'error'
              ? 'No pudimos leer el nombre de la calle. Escríbelo tú.'
              : 'La completamos con el mapa; puedes corregirla.'
          }
        >
          <div className="addr-line">
            <input
              className="inp"
              id="addr-line"
              maxLength={90}
              value={address}
              placeholder="Mueve el mapa hasta tu puerta"
              onChange={(event) => setAddress(event.target.value)}
              aria-busy={geoStatus === 'loading'}
            />
            {geoStatus === 'loading' ? <span className="spinner" aria-hidden="true" /> : null}
          </div>
        </Field>

        {seller ? (
          <Field label="Nombre de la sucursal" htmlFor="aname" error={errors.name}>
            <input
              className="inp"
              id="aname"
              maxLength={30}
              value={name}
              placeholder="Ej. Sucursal Norte"
              onChange={(event) => setName(event.target.value)}
            />
          </Field>
        ) : (
          <div className="field">
            <span className="flabel">
              Nombre <span className="opt">(opcional)</span>
            </span>
            <div className="chips">
              {ANAMES.map((item) => (
                <button
                  type="button"
                  className={`chip ${
                    !customName && name === item ? 'on' : ''
                  }`}
                  aria-pressed={!customName && name === item}
                  key={item}
                  onClick={() => {
                    setCustomName(false);
                    setName(name === item ? '' : item);
                  }}
                >
                  {!customName && name === item ? <Icon name="check" /> : null}
                  {item}
                </button>
              ))}
              <button
                type="button"
                className={`chip ${customName ? 'on' : ''}`}
                aria-pressed={customName}
                onClick={() => {
                  setCustomName((value) => !value);
                  setName('');
                }}
              >
                <Icon name="plus" />
                Otro
              </button>
            </div>
            {customName ? (
              <input
                className="inp"
                maxLength={30}
                value={name}
                placeholder="Escribe el nombre, ej. Casa de mi mamá"
                aria-label="Nombre de la dirección"
                onChange={(event) => setName(event.target.value)}
              />
            ) : null}
            <p className="hint">
              Si no le pones nombre, la mostramos con la dirección.
            </p>
          </div>
        )}

        <Field
          label="Referencia"
          optional
          htmlFor="ref"
          hint={
            seller
              ? 'Ej. Portón café, al lado de la farmacia.'
              : 'Ej. Puerta verde, segundo piso.'
          }
        >
          <input
            className="inp"
            id="ref"
            maxLength={80}
            value={reference}
            onChange={(event) => setReference(event.target.value)}
          />
        </Field>

        {!isNew && list.length > 1 ? (
          <button
            type="button"
            className="btn btn-do"
            onClick={() => setConfirmDelete(true)}
          >
            <Icon name="trash" />
            {seller ? 'Eliminar sucursal' : 'Eliminar dirección'}
          </button>
        ) : null}
      </div>

      <div className="footer">
        <button className="btn btn-s" onClick={leave}>
          Cancelar
        </button>
        <button
          className="btn btn-p"
          onClick={save}
          disabled={saving || geoStatus === 'loading'}
        >
          {saving ? 'Guardando…' : geoStatus === 'loading' ? 'Leyendo dirección…' : 'Guardar'}
        </button>
      </div>

      {confirmLeave ? (
        <Sheet
          title="¿Salir sin guardar?"
          onClose={() => setConfirmLeave(false)}
          footer={
            <>
              <button
                className="btn btn-do"
                onClick={() => {
                  setConfirmLeave(false);
                  navigate(-1);
                }}
              >
                Salir sin guardar
              </button>
              <button
                className="btn btn-p"
                onClick={() => setConfirmLeave(false)}
              >
                Seguir editando
              </button>
            </>
          }
        >
          <p className="muted" style={{ color: 'var(--texto)', fontSize: 16 }}>
            {seller
              ? 'Perderás la ubicación y los datos que cambiaste en esta sucursal.'
              : 'Perderás la ubicación y los datos que marcaste en esta dirección.'}
          </p>
        </Sheet>
      ) : null}

      {confirmDelete ? (
        <Sheet
          title={`¿Eliminar ${editing?.name || editing?.address}?`}
          onClose={() => setConfirmDelete(false)}
          footer={
            <>
              <button
                className="btn btn-s"
                onClick={() => setConfirmDelete(false)}
              >
                Cancelar
              </button>
              <button
                className="btn btn-do"
                onClick={remove}
                disabled={saving}
              >
                {seller ? 'Eliminar sucursal' : 'Eliminar dirección'}
              </button>
            </>
          }
        >
          <p className="muted" style={{ color: 'var(--texto)', fontSize: 15 }}>
            {seller
              ? 'Los clientes ya no podrán elegir esta sucursal para recoger sus pedidos.'
              : 'Ya no aparecerá cuando elijas dónde recibir tu pedido.'}
          </p>
        </Sheet>
      ) : null}
    </div>
  );
}
