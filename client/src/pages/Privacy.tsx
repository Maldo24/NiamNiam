import { Header } from '../components/Chrome';

/** Qué datos usa la app y para qué, en lenguaje simple. */
export function Privacy() {
  return (
    <div className="scr">
      <Header title="Privacidad" />
      <div className="content prose">
        <p className="muted">Cómo usa Ñam Ñam tus datos, en pocas palabras.</p>

        <h2 className="h-sec">Qué guardamos</h2>
        <ul>
          <li>Tu nombre, correo y número de WhatsApp.</li>
          <li>Las direcciones que guardas y su punto en el mapa.</li>
          <li>Tus alergias, si decides anotarlas.</li>
          <li>Tus pedidos y su estado.</li>
          <li>Si vendes: los datos de tu negocio, tus productos y sus fotos.</li>
        </ul>

        <h2 className="h-sec">Para qué</h2>
        <ul>
          <li>Para que el negocio reciba tu pedido y te contacte por WhatsApp.</li>
          <li>Para mostrarte qué tan lejos está cada negocio.</li>
          <li>Para avisarte de alergias en los productos.</li>
        </ul>

        <h2 className="h-sec">Quién lo ve</h2>
        <ul>
          <li>
            El negocio al que le pides ve tu nombre, tu WhatsApp, lo que pediste y, si es
            envío, la dirección de entrega.
          </li>
          <li>Nadie más ve tus datos. No los vendemos ni los usamos para publicidad.</li>
        </ul>

        <h2 className="h-sec">Tu ubicación</h2>
        <ul>
          <li>Solo la usamos cuando tocas “Usar mi ubicación actual”, y el navegador te pide permiso.</li>
          <li>
            El mapa y la búsqueda de calles usan OpenStreetMap: al mover el mapa se consulta el
            punto para mostrar el nombre de la calle.
          </li>
          <li>Al cerrar sesión, la app olvida la ubicación elegida en este equipo.</li>
        </ul>

        <h2 className="h-sec">Tus decisiones</h2>
        <ul>
          <li>Puedes cambiar o borrar tus direcciones y alergias desde tu perfil.</li>
          <li>Para borrar tu cuenta por completo, pídeselo al equipo de Ñam Ñam.</li>
        </ul>
      </div>
    </div>
  );
}
