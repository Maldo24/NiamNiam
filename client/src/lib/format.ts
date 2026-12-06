const pad = (n) => String(n).padStart(2, '0');

export const DOW = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
export const DOWL = [
  'domingo',
  'lunes',
  'martes',
  'miércoles',
  'jueves',
  'viernes',
  'sábado',
];
export const MON = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];
export const MONL = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

/** Quita espacios al inicio/final y junta espacios repetidos. */
export const clean = (s: string) => String(s || '').replace(/\s+/g, ' ').trim();
/** Distancia legible: "1,2 km" o "350 m". Vacío si no se conoce. */
export const km = (d: number | null | undefined) =>
  d == null ? '' : d < 1 ? `${Math.max(50, Math.round((d * 1000) / 50) * 50)} m` : `${String(d).replace('.', ',')} km`;
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const bs = (n) => `Bs ${n}`;
export const isoOf = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayIso = () => isoOf(new Date());
export const dayOf = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (n, from = todayIso()) => {
  const d = dayOf(from);
  d.setDate(d.getDate() + n);
  return isoOf(d);
};
export const diffDays = (iso) =>
  Math.round(
    (dayOf(iso).getTime() - dayOf(todayIso()).getTime()) / 864e5
  );
export const toMin = (t) => {
  const [h, m] = String(t).split(':').map(Number);
  return h * 60 + m;
};
export const fromMin = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;

export function fd(iso) {
  if (!iso) return '';
  const n = diffDays(iso);
  const d = dayOf(iso);
  if (n === 0) return 'Hoy';
  if (n === 1) return 'Mañana';
  return `${DOW[d.getDay()]} ${d.getDate()} de ${MON[d.getMonth()]}.`;
}

export function fdl(iso) {
  if (!iso) return '';
  const d = dayOf(iso);
  const base = `${DOWL[d.getDay()]} ${d.getDate()} de ${MONL[d.getMonth()]}`;
  const n = diffDays(iso);
  if (n === 0) return `hoy, ${base}`;
  if (n === 1) return `mañana, ${base}`;
  return base;
}

export function hoursOn(business, iso) {
  const exception = (business?.exceptions || []).find((e) => e.date === iso);
  if (exception) return exception.closed ? null : exception.hours;
  return business?.week?.[String(dayOf(iso).getDay())] ?? null;
}

export function hoursText(business) {
  const groups = [];
  [1, 2, 3, 4, 5, 6, 0].forEach((d) => {
    const hours = business?.week?.[String(d)];
    const key = hours ? hours.join('-') : 'x';
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.days.push(d);
    else groups.push({ key, days: [d], hours });
  });
  return (
    groups
      .filter((group) => group.hours)
      .map((group) => {
        const label =
          group.days.length > 1
            ? `${DOW[group.days[0]]} a ${DOW[group.days[group.days.length - 1]]}`
            : DOW[group.days[0]];
        return `${label} ${group.hours[0]} a ${group.hours[1]}`;
      })
      .join(' · ') || 'Sin horario'
  );
}

export function todayLine(business) {
  const now = new Date();
  const minutes = now.getHours() * 60 + now.getMinutes();
  const hours = hoursOn(business, todayIso());
  if (!hours) return { text: 'Hoy no atiende', className: 'tag-rej' };
  if (minutes < toMin(hours[0])) {
    return { text: `Abre hoy a las ${hours[0]}`, className: 'tag-pend' };
  }
  if (minutes >= toMin(hours[1])) {
    return { text: 'Ya cerró por hoy', className: 'tag-rej' };
  }
  return { text: `Abierto hasta las ${hours[1]}`, className: 'tag-ok' };
}

export const fromPrice = (product) =>
  product?.sizes?.length
    ? Math.min(...product.sizes.map((size) => size.price))
    : 0;

export const total = (order) =>
  (order?.items || []).reduce((sum, item) => sum + item.qty * item.price, 0);

export function orderLines(order) {
  const business = order.business || {};
  const items = (order.items || [])
    .map((item) => {
      const note = item.note ? `\n   Nota: “${item.note}”` : '';
      return `• ${item.qty} × ${item.name}: ${bs(item.qty * item.price)}${note}`;
    })
    .join('\n');
  const where =
    order.mode === 'local'
      ? `Recojo: ${fdl(order.date)}, ${order.time}\nEn: ${
          order.pickupLocation?.name || business.name
        } (${order.pickupLocation?.address || business.address})`
      : `Envío: ${fdl(order.date)}, ${order.time}\nA: ${
          order.deliveryAddress?.address || 'dirección por confirmar'
        }`;
  return `Pedido N.° ${order.number} · ${business.name}\n${items}\nTotal: ${bs(
    total(order)
  )}\n${where}`;
}

export function waSummary(order) {
  const first = order.clientName?.split(' ')[0] || '';
  return `¡Hola ${first}! ${order.business?.name} aceptó tu pedido en Ñam Ñam.\n\n${orderLines(
    order
  )}\n\nCoordinemos el pago${
    order.mode === 'local' ? '' : ' y el costo del envío'
  } por aquí.`;
}

export function waReady(order) {
  const first = order.clientName?.split(' ')[0] || '';
  return `¡Hola ${first}! Tu pedido ya está listo${
    order.mode === 'local' ? ' para recoger' : '. Coordinemos la entrega'
  }.\n\n${orderLines(order)}\n\nGracias por pedir en ${
    order.business?.name
  }.`;
}

export function waToBiz(order) {
  return `Hola, soy ${
    order.clientName?.split(' ')[0] || ''
  }. Te escribo por mi pedido de Ñam Ñam:\n\n${orderLines(order)}`;
}

export const waLink = (phone, text) =>
  `https://wa.me/591${String(phone || '').replace(/\D/g, '')}?text=${encodeURIComponent(
    text
  )}`;

export function expiresIn(order) {
  if (order.status !== 'pendiente' || !order.expiresAt) return '';
  const left = new Date(order.expiresAt).getTime() - Date.now();
  if (left <= 0) return 'Venció';
  const hours = Math.floor(left / 3600000);
  if (hours >= 1) return `Vence en ${hours} h`;
  return `Vence en ${Math.max(1, Math.round(left / 60000))} min`;
}

export const STATUS = {
  pendiente: { label: 'Pendiente', className: 'tag-pend' },
  aceptado: { label: 'Aceptado', className: 'tag-ok' },
  listo: { label: 'Listo para recoger', className: 'tag-listo' },
  entregado: { label: 'Entregado', className: 'tag-can' },
  rechazado: { label: 'Rechazado', className: 'tag-rej' },
  cancelado: { label: 'Cancelado', className: 'tag-can' },
  vencido: { label: 'Vencido', className: 'tag-can' },
};

export const activeStatus = (order) =>
  ['pendiente', 'aceptado', 'listo'].includes(order.status);

export const itemsLine = (order) =>
  (order.items || [])
    .map((item) => (item.qty > 1 ? `${item.qty} × ` : '') + item.name)
    .join(', ');

export const firstName = (name) => String(name || '').split(' ')[0];

export function fwhen(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  const startOfDate = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  ).getTime();
  const days = Math.round((startOfToday - startOfDate) / 86400000);
  const hm = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  if (days === 0) return `Hoy, ${hm}`;
  if (days === 1) return `Ayer, ${hm}`;
  return `${date.getDate()} de ${MONL[date.getMonth()]}, ${hm}`;
}

export function parseSent(order) {
  const created = order.createdAt ? new Date(order.createdAt) : new Date();
  const now = new Date();
  const dayMs = 86400000;
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  const startOfCreated = new Date(
    created.getFullYear(),
    created.getMonth(),
    created.getDate()
  ).getTime();
  const days = Math.round((startOfToday - startOfCreated) / dayMs);
  const hm = `${pad(created.getHours())}:${pad(created.getMinutes())}`;
  if (days === 0) return `Hoy, ${hm}`;
  if (days === 1) return `Ayer, ${hm}`;
  return `Hace ${days} días`;
}

export function monthMatrix(year, month) {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  return { offset, days };
}
