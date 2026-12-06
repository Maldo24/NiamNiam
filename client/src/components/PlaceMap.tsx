import { Icon } from './Icon';
import { MapView } from './MapPicker';
import { mapsLink, pointOf } from '../lib/geo';

/** Mapa pequeño de un lugar + enlace para abrirlo en la app de mapas. */
export function PlaceMap({ place, label = 'Abrir en Google Maps' }: { place: any; label?: string }) {
  const point = pointOf(place);
  if (!point) return null;
  return (
    <div className="stack" style={{ gap: 6 }}>
      <MapView point={point} />
      <a className="map-link" href={mapsLink(point)} target="_blank" rel="noreferrer" style={{ alignSelf: 'flex-start' }}>
        <Icon name="pin" />
        {label}
      </a>
    </div>
  );
}
