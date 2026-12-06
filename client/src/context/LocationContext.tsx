import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { coordsFromPin } from '../lib/map';

/**
 * Punto desde el que se calculan las distancias a los negocios:
 * tu ubicación actual (GPS) o una de tus direcciones guardadas.
 * Si no hay ninguno, la app no muestra distancias (nunca las inventa).
 */
type Choice = { source: 'gps'; lat: number; lng: number } | { source: 'address'; id: string } | null;
type Origin = { lat: number; lng: number; label: string; source: 'gps' | 'address'; id?: string };

const KEY = 'namnam.origin';
const LocationContext = createContext<any>(null);

function readChoice(): Choice | undefined {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : undefined;
  } catch {
    return undefined;
  }
}

export function LocationProvider({ children }) {
  const { user, booting } = useAuth();
  // undefined = la persona aún no eligió; null = eligió "sin ubicación".
  const [choice, setChoice] = useState<Choice | undefined>(readChoice);
  const [locating, setLocating] = useState(false);

  const save = useCallback((next: Choice) => {
    setChoice(next);
    localStorage.setItem(KEY, JSON.stringify(next));
  }, []);

  const addresses = user?.addresses || [];

  const origin: Origin | null = useMemo(() => {
    const fromAddress = (address) => {
      const point = address?.geo?.lat != null ? address.geo : coordsFromPin(address?.pin);
      return point
        ? { lat: point.lat, lng: point.lng, label: address.name || address.address, source: 'address' as const, id: address.id }
        : null;
    };
    if (choice === null) return null;
    if (choice?.source === 'gps') {
      return { lat: choice.lat, lng: choice.lng, label: 'Tu ubicación actual', source: 'gps' };
    }
    if (choice?.source === 'address') {
      const found = addresses.find((address) => address.id === choice.id);
      if (found) return fromAddress(found);
    }
    // Sin elección (o la dirección se borró): la primera dirección guardada.
    return addresses.length ? fromAddress(addresses[0]) : null;
  }, [choice, addresses]);

  // Al cerrar sesión se olvida la ubicación (no queda en el equipo).
  useEffect(() => {
    if (!booting && !user) {
      setChoice(undefined);
      localStorage.removeItem(KEY);
    }
  }, [booting, user]);

  // Si la dirección elegida ya no existe, se vuelve a la primera.
  useEffect(() => {
    if (choice?.source === 'address' && !addresses.some((a) => a.id === choice.id) && user) {
      setChoice(undefined);
      localStorage.removeItem(KEY);
    }
  }, [choice, addresses, user]);

  /** Pide la ubicación al navegador. Devuelve un mensaje de error o ''. */
  const useGps = useCallback(
    () =>
      new Promise<string>((resolve) => {
        if (!('geolocation' in navigator)) {
          resolve('Tu navegador no permite compartir la ubicación.');
          return;
        }
        setLocating(true);
        navigator.geolocation.getCurrentPosition(
          (position) => {
            setLocating(false);
            save({ source: 'gps', lat: position.coords.latitude, lng: position.coords.longitude });
            resolve('');
          },
          (error) => {
            setLocating(false);
            resolve(
              error.code === error.PERMISSION_DENIED
                ? 'No diste permiso para usar tu ubicación. Puedes elegir una dirección guardada.'
                : 'No pudimos obtener tu ubicación. Inténtalo otra vez o elige una dirección.'
            );
          },
          { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
        );
      }),
    [save]
  );

  const query = origin
    ? `lat=${origin.lat.toFixed(5)}&lng=${origin.lng.toFixed(5)}`
    : '';

  const value = useMemo(
    () => ({
      origin,
      query,
      locating,
      useGps,
      useAddress: (id: string) => save({ source: 'address', id }),
      clear: () => save(null),
    }),
    [origin, query, locating, useGps, save]
  );

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useLocationOrigin() {
  const context = useContext(LocationContext);
  if (!context) throw new Error('useLocationOrigin debe usarse dentro de LocationProvider');
  return context;
}

/** Agrega lat/lng a una ruta de la API si hay ubicación elegida. */
export function withOrigin(path: string, query: string) {
  if (!query) return path;
  return `${path}${path.includes('?') ? '&' : '?'}${query}`;
}
