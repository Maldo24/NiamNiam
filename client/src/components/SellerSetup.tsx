import { Link } from 'react-router-dom';
import { Icon } from './Icon';

const STEPS: Record<string, { title: string; text: string; to: (business: any) => string }> = {
  location: {
    title: 'Marca tu local en el mapa',
    text: 'Así los clientes saben dónde recoger.',
    to: (business) => `/vendedor/sucursal/${business?.locations?.[0]?.id || ''}`,
  },
  product: {
    title: 'Agrega tu primer producto',
    text: 'Con nombre, precio y una foto.',
    to: () => '/vendedor/catalogo/nuevo',
  },
  photo: {
    title: 'Sube una foto de tu negocio',
    text: 'Es lo primero que ven en el inicio.',
    to: () => '/vendedor/perfil',
  },
  phone: {
    title: 'Agrega tu WhatsApp',
    text: 'Para coordinar pagos y entregas.',
    to: () => '/vendedor/perfil',
  },
};

/**
 * Le dice al vendedor si su negocio ya aparece para los clientes y qué le
 * falta (visibilidad del estado del sistema). No se muestra si está completo.
 */
export function SellerSetup({ business, visibility }: { business: any; visibility: any }) {
  if (!visibility) return null;
  const steps: any[] = visibility.steps || [];
  const pending = steps.filter((step) => !step.done);
  if (!pending.length) return null;
  const required = steps.filter((step) => step.required);
  const requiredDone = required.filter((step) => step.done).length;

  return (
    <section
      className={`setup ${visibility.visible ? 'setup-ok' : 'setup-todo'}`}
      aria-label="Estado de tu negocio"
    >
      <div className="setup-h">
        <Icon name={visibility.visible ? 'check' : 'eyeoff'} />
        <div className="grow">
          <b>
            {visibility.visible
              ? 'Tu negocio ya aparece para los clientes'
              : 'Tu negocio todavía no aparece para los clientes'}
          </b>
          <span>
            {visibility.visible
              ? 'Completa estos detalles para vender más.'
              : `Completa ${required.length - requiredDone} ${
                  required.length - requiredDone === 1 ? 'paso' : 'pasos'
                } para publicarlo.`}
          </span>
        </div>
      </div>
      {!visibility.visible ? (
        <div
          className="setup-bar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={required.length}
          aria-valuenow={requiredDone}
          aria-label="Pasos obligatorios completados"
        >
          <span style={{ width: `${(requiredDone / required.length) * 100}%` }} />
        </div>
      ) : null}
      <div className="list">
        {steps.map((step) => {
          const info = STEPS[step.key];
          if (!info || (visibility.visible && step.done)) return null;
          return step.done ? (
            <div className="li setup-done" key={step.key}>
              <Icon name="check" className="ok-ic" />
              <span className="grow">
                <b>{info.title}</b>
                <span className="muted" style={{ display: 'block' }}>Listo</span>
              </span>
            </div>
          ) : (
            <Link className="li" to={info.to(business)} key={step.key}>
              <span className="setup-dot" aria-hidden="true" />
              <span className="grow">
                <b>{info.title}</b>
                <span className="muted" style={{ display: 'block' }}>
                  {step.required ? 'Obligatorio · ' : 'Recomendado · '}
                  {info.text}
                </span>
              </span>
              <Icon name="chev" className="chev" />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
