import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

/** Devuelve las notificaciones derivadas de los pedidos y el estado de lectura. */
export function buildNotifications(orders, role) {
  if (!orders?.length) return [];
  if (role === 'seller') {
    return orders
      .filter(
        (order) =>
          (order.status === 'pendiente' && !order.seenBySeller) ||
          order.status === 'cancelado'
      )
      .map((order) => ({
        order,
        kind: order.status === 'cancelado' ? 'cancelado' : 'nuevo',
        unread: !order.seenBySeller,
      }));
  }
  return orders
    .filter((order) =>
      ['aceptado', 'listo', 'entregado', 'rechazado', 'cancelado', 'vencido'].includes(
        order.status
      )
    )
    .map((order) => ({
      order,
      kind: order.status,
      unread: !order.seenByClient,
    }));
}

export function useNotifications(path) {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const location = useLocation();

  useEffect(() => {
    if (!user || !path) return undefined;
    let alive = true;
    api(path)
      .then((data) => {
        if (alive) setOrders(data.orders || []);
      })
      .catch(() => {
        if (alive) setOrders([]);
      });
    return () => {
      alive = false;
    };
  }, [user, path, location.pathname]);

  const notifications = useMemo(
    () => buildNotifications(orders, user?.role),
    [orders, user?.role]
  );

  return {
    orders,
    setOrders,
    notifications,
    unread: notifications.some((item) => item.unread),
  };
}
