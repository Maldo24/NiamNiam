import {
  addDays,
  dayOf,
  diffDays,
  DOWL,
  fd,
  fromMin,
  nowHM,
  toMin,
} from './dates.js';

export const PREP_MIN = 30;
export const EXPIRE_H = 24;
export const ACTIVE_STATUSES = ['pendiente', 'aceptado', 'listo'];

export const isActive = (order) => ACTIVE_STATUSES.includes(order.status);

export function hoursOn(business, iso) {
  const exception = (business.exceptions || []).find((e) => e.date === iso);
  if (exception) return exception.closed ? null : exception.hours;
  return business.week?.[String(dayOf(iso).getDay())] ?? null;
}

/**
 * Un producto listo puede pedirse con stock cercano. Si además es por encargo,
 * a partir de los días de anticipación se prepara a pedido.
 */
export function usesStock(product, iso) {
  if (!product.ready) return false;
  if (!product.madeToOrder) return true;
  return diffDays(iso) < product.leadDays;
}

export const stockTotal = (product) => Number(product.dailyStock || 0);

const productId = (value) => String(value?._id || value?.id || value);

export function reservedFor(product, iso, activeOrders) {
  return activeOrders
    .filter((order) => order.date === iso)
    .reduce(
      (sum, order) =>
        sum +
        order.items
          .filter((item) => productId(item.product) === productId(product))
          .reduce((itemSum, item) => itemSum + item.qty, 0),
      0
    );
}

export function available(product, iso, activeOrders = []) {
  return Math.max(0, stockTotal(product) - reservedFor(product, iso, activeOrders));
}

export function minLead(items) {
  return items.reduce((max, { product }) => {
    if (!product.ready && product.madeToOrder) {
      return Math.max(max, Number(product.leadDays || 0));
    }
    return max;
  }, 0);
}

/**
 * Devuelve null si la fecha sirve para los productos dados, o el motivo
 * en lenguaje del usuario.
 */
export function dayCheck(business, iso, items, activeOrders = [], now = nowHM()) {
  const n = diffDays(iso);
  if (n < 0) return 'Ese día ya pasó.';

  const need = minLead(items);
  if (n < need) {
    const blocking = items.find(
      ({ product }) =>
        !product.ready &&
        product.madeToOrder &&
        Number(product.leadDays || 0) === need
    );
    const name = blocking?.product?.name || 'Este producto';
    return `${name} se pide con ${need} ${
      need === 1 ? 'día' : 'días'
    } de anticipación. Elige desde el ${fd(addDays(need)).toLowerCase()}`;
  }

  const hours = hoursOn(business, iso);
  if (!hours) {
    const isException = (business.exceptions || []).some((e) => e.date === iso);
    return isException
      ? `${business.name} no atiende ese día.`
      : `${business.name} no atiende los ${DOWL[dayOf(iso).getDay()]}.`;
  }

  if (n === 0 && toMin(now) + PREP_MIN > toMin(hours[1]) - 30) {
    return `Hoy ${business.name} ya no tiene horarios disponibles.`;
  }

  const qtyByProduct = new Map();
  items
    .filter(({ product }) => usesStock(product, iso))
    .forEach(({ product, qty }) => {
      const key = productId(product);
      qtyByProduct.set(key, (qtyByProduct.get(key) || 0) + qty);
    });

  for (const { product } of items) {
    const key = productId(product);
    const wanted = qtyByProduct.get(key);
    if (!wanted) continue;
    const left = available(product, iso, activeOrders);
    if (left < wanted) {
      const more = product.madeToOrder
        ? ` Por encargo puedes pedirlo desde el ${fd(
            addDays(product.leadDays)
          ).toLowerCase()}.`
        : '';
      return (
        (left === 0
          ? `No quedan ${product.name} para ese día.`
          : `Para ese día solo quedan ${left} de ${product.name}.`) + more
      );
    }
  }

  return null;
}

export function slotsFor(business, iso, now = nowHM()) {
  const hours = hoursOn(business, iso);
  if (!hours) return [];
  const out = [];
  let start = toMin(hours[0]);
  if (diffDays(iso) === 0) {
    start = Math.max(start, Math.ceil((toMin(now) + PREP_MIN) / 30) * 30);
  }
  for (let m = start; m <= toMin(hours[1]) - 30; m += 30) {
    out.push(fromMin(m));
  }
  return out;
}

/** Próxima fecha disponible para un producto. */
export function nextAvailable(business, product, activeOrders = []) {
  for (let n = 0; n < 60; n += 1) {
    const iso = addDays(n);
    if (!dayCheck(business, iso, [{ product, qty: 1 }], activeOrders)) {
      return iso;
    }
  }
  return null;
}

export function todayLine(business, now = nowHM()) {
  const hours = hoursOn(business, addDays(0));
  if (!hours) return { text: 'Hoy no atiende', className: 'tag-rej' };
  if (toMin(now) < toMin(hours[0])) {
    return { text: `Abre hoy a las ${hours[0]}`, className: 'tag-pend' };
  }
  if (toMin(now) >= toMin(hours[1])) {
    return { text: 'Ya cerró por hoy', className: 'tag-rej' };
  }
  return { text: `Abierto hasta las ${hours[1]}`, className: 'tag-ok' };
}
