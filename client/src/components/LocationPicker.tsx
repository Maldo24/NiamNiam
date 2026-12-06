import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from './Icon';
import { Sheet } from './UI';
import { useAuth } from '../context/AuthContext';
import { useLocationOrigin } from '../context/LocationContext';
import { useToast } from '../context/ToastContext';

/** Botón "Cerca de: Casa" + hoja para elegir desde dónde medir distancias. */
export function LocationPicker() {
  const { user } = useAuth();
  const { origin, locating, useGps, useAddress, clear } = useLocationOrigin();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  const addresses = user?.addresses || [];

  const pickGps = async () => {
    setError('');
    const problem = await useGps();
    if (problem) setError(problem);
    else {
      setOpen(false);
      toast('Distancias calculadas desde tu ubicación actual.');
    }
  };

  return (
    <>
      <button
        type="button"
        className="loc-btn"
        onClick={() => {
          setError('');
          setOpen(true);
        }}
        aria-haspopup="dialog"
      >
        <Icon name="pin" />
        <span className="grow">
          {origin ? (
            <>
              Cerca de <b>{origin.label}</b>
            </>
          ) : (
            'Elige tu ubicación para ver distancias'
          )}
        </span>
        <Icon name="chev" className="chev" />
      </button>

      {open ? (
        <Sheet title="¿Desde dónde medimos?" onClose={() => setOpen(false)}>
          <p className="muted" style={{ margin: 0 }}>
            Usamos este punto para mostrarte qué tan lejos está cada negocio.
          </p>
          <div className="list" role="radiogroup" aria-label="Ubicación">
            <button
              type="button"
              className="li"
              role="radio"
              aria-checked={origin?.source === 'gps'}
              onClick={pickGps}
              disabled={locating}
            >
              <Icon name="target" />
              <span className="grow">
                <b>Mi ubicación actual</b>
                <span className="muted" style={{ display: 'block' }}>
                  {locating ? 'Buscando tu ubicación…' : 'El navegador te pedirá permiso.'}
                </span>
              </span>
              {locating ? (
                <span className="spinner" aria-label="Buscando" />
              ) : origin?.source === 'gps' ? (
                <Icon name="check" className="ok-ic" />
              ) : null}
            </button>
            {addresses.map((address) => {
              const on = origin?.source === 'address' && origin.id === address.id;
              return (
                <button
                  type="button"
                  className="li"
                  role="radio"
                  aria-checked={on}
                  key={address.id}
                  onClick={() => {
                    useAddress(address.id);
                    setOpen(false);
                    toast(`Distancias calculadas desde ${address.name || address.address}.`);
                  }}
                >
                  <Icon name="home" />
                  <span className="grow">
                    <b>{address.name || 'Dirección'}</b>
                    <span className="muted" style={{ display: 'block' }}>
                      {address.address}
                    </span>
                  </span>
                  {on ? <Icon name="check" className="ok-ic" /> : null}
                </button>
              );
            })}
          </div>
          {error ? (
            <p className="hint err" role="alert">
              <Icon name="alert" />
              <span>{error}</span>
            </p>
          ) : null}
          <Link className="btn btn-s" to="/direcciones/nuevo" onClick={() => setOpen(false)}>
            <Icon name="plus" />
            Agregar dirección
          </Link>
          {origin ? (
            <button
              type="button"
              className="btn btn-g"
              onClick={() => {
                clear();
                setOpen(false);
                toast('Ya no mostramos distancias.');
              }}
            >
              No usar ubicación
            </button>
          ) : null}
        </Sheet>
      ) : null}
    </>
  );
}
