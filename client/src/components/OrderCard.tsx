import { Link } from 'react-router-dom';
import { Icon } from './Icon';
import { StatusTag } from './UI';
import {
  expiresIn,
  fd,
  itemsLine,
} from '../lib/format';

export function OrderCard({ order, seller = false }: { order: any; seller?: boolean }) {
  const business = order.business || {};
  const unread = seller
    ? order.status === 'pendiente' && !order.seenBySeller
    : !order.seenByClient;
  return (
    <Link
      className="card tap"
      to={seller ? `/vendedor/pedidos/${order.id}` : `/pedidos/${order.id}`}
    >
      <div className="between">
        <b>
          {seller
            ? `Pedido N.° ${order.number} · ${order.clientName}`
            : business.name}
        </b>
        {unread ? <span className="unread" aria-label="Nuevo" /> : null}
      </div>
      <span className="muted">
        {seller ? '' : `Pedido N.° ${order.number} · `}
        {itemsLine(order)}
      </span>
      <div className="between">
        <span className="meta">
          <Icon name="cal" />
          {seller ? 'Retiro: ' : ''}
          {fd(order.date)} · {order.time}
        </span>
        <StatusTag status={order.status} />
      </div>
      {order.status === 'pendiente' && order.expiresAt ? (
        <span className="meta" style={{ color: 'var(--info)' }}>
          <Icon name="clock" />
          {expiresIn(order)}
          {seller ? ' si no respondes' : ''}
        </span>
      ) : null}
    </Link>
  );
}
