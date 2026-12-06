import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { LatLng } from '../lib/geo';
import { samePoint } from '../lib/geo';

const TILES = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

const PIN_SVG =
  '<svg viewBox="0 0 24 24" width="40" height="40" fill="currentColor" stroke="#fff" stroke-width="1.5" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3" fill="#fff"/></svg>';

function useLeaflet(
  ref: React.RefObject<HTMLDivElement>,
  point: LatLng,
  options: L.MapOptions,
  zoom: number
) {
  const mapRef = useRef<L.Map | null>(null);
  useEffect(() => {
    if (!ref.current) return undefined;
    const map = L.map(ref.current, { zoomControl: true, attributionControl: true, ...options });
    L.tileLayer(TILES, { maxZoom: 19, attribution: ATTRIBUTION }).addTo(map);
    map.setView([point.lat, point.lng], zoom);
    mapRef.current = map;
    // La pantalla entra con animación: recalcula el tamaño cuando ya se ve.
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(ref.current);
    const timer = setTimeout(() => map.invalidateSize(), 300);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return mapRef;
}

/**
 * Mapa para marcar un punto: el marcador queda fijo al centro y se mueve el
 * mapa (arrastrar, tocar un lugar o usar las flechas del teclado).
 */
export function MapPicker({ point, onChange }: { point: LatLng; onChange: (point: LatLng) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const changeRef = useRef(onChange);
  // Movimientos hechos por la app (no por la persona) no avisan un cambio.
  const programmatic = useRef(false);
  changeRef.current = onChange;
  const mapRef = useLeaflet(ref, point, { keyboard: true }, 17);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return undefined;
    const lift = () => wrapRef.current?.classList.add('moving');
    const drop = () => {
      wrapRef.current?.classList.remove('moving');
      if (programmatic.current) {
        programmatic.current = false;
        return;
      }
      const center = map.getCenter();
      changeRef.current({ lat: center.lat, lng: center.lng });
    };
    const tap = (event: L.LeafletMouseEvent) => map.panTo(event.latlng);
    map.on('movestart', lift);
    map.on('moveend', drop);
    map.on('click', tap);
    return () => {
      map.off('movestart', lift);
      map.off('moveend', drop);
      map.off('click', tap);
    };
  }, [mapRef]);

  // Si el punto cambia desde fuera (buscador, "Usar mi ubicación"), centra el mapa.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const center = map.getCenter();
    if (!samePoint({ lat: center.lat, lng: center.lng }, point)) {
      programmatic.current = true;
      map.setView([point.lat, point.lng], Math.max(map.getZoom(), 17), { animate: true });
    }
  }, [point.lat, point.lng, mapRef]);

  return (
    <div className="map-real" ref={wrapRef}>
      <div
        ref={ref}
        className="map-canvas"
        role="application"
        aria-label="Mapa. Arrastra o usa las flechas para poner el marcador en la puerta."
      />
      <span className="map-pin" dangerouslySetInnerHTML={{ __html: PIN_SVG }} />
      <span className="map-shadow" aria-hidden="true" />
    </div>
  );
}

/** Mapa pequeño solo para ver un punto (no se puede mover). */
export function MapView({ point, height = 160 }: { point: LatLng; height?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useLeaflet(
    ref,
    point,
    {
      dragging: false,
      zoomControl: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
      touchZoom: false,
      boxZoom: false,
      keyboard: false,
    },
    16
  );

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return undefined;
    const marker = L.marker([point.lat, point.lng], {
      icon: L.divIcon({ className: 'map-marker', html: PIN_SVG, iconSize: [40, 40], iconAnchor: [20, 38] }),
      keyboard: false,
      interactive: false,
    }).addTo(map);
    map.setView([point.lat, point.lng]);
    return () => {
      marker.remove();
    };
  }, [point.lat, point.lng, mapRef]);

  return (
    <div className="map-real map-static" style={{ height }}>
      <div ref={ref} className="map-canvas" aria-hidden="true" />
    </div>
  );
}
