export const pad = (n) => String(n).padStart(2, '0');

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

export const isoOf = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const todayIso = () => isoOf(new Date());

export const dayOf = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export function addDays(n, from = todayIso()) {
  const d = dayOf(from);
  d.setDate(d.getDate() + n);
  return isoOf(d);
}

export const diffDays = (iso) =>
  Math.round((dayOf(iso).getTime() - dayOf(todayIso()).getTime()) / 864e5);

export const nowHM = () => {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const toMin = (t) => {
  const [h, m] = String(t).split(':').map(Number);
  return h * 60 + m;
};

export const fromMin = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;

export function fd(iso) {
  const n = diffDays(iso);
  const d = dayOf(iso);
  if (n === 0) return 'Hoy';
  if (n === 1) return 'Mañana';
  return `${DOW[d.getDay()]} ${d.getDate()} de ${MON[d.getMonth()]}.`;
}
