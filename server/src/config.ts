import 'dotenv/config';

export const IS_PROD = process.env.NODE_ENV === 'production';
export const PORT = Number(process.env.PORT || 4000);
export const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/namnam';
export const JWT_SECRET =
  process.env.JWT_SECRET || 'namnam-dev-secret-change-me';
export const JWT_EXPIRES = process.env.JWT_EXPIRES || '30d';
export const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

// Orígenes permitidos por CORS. CLIENT_ORIGIN acepta varios separados por coma,
// por ejemplo: https://usuario.github.io,http://localhost:5173
// (solo el origen: protocolo + dominio, sin la ruta /NiamNiam/).
export const CLIENT_ORIGINS = CLIENT_ORIGIN.split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

// Muestra las cuentas demo en GET /api/auth/demo-accounts. Ponlo en false si
// el despliegue no es una demostración.
// Cuentas de prueba: activas en desarrollo; en producción solo si
// SHOW_DEMO_ACCOUNTS=true.
// Negocios de ejemplo (seed) en el catálogo público. Ponlo en false al
// lanzar con negocios reales: los de ejemplo dejan de aparecer (no se borran).
export const SHOW_DEMO_DATA = process.env.SHOW_DEMO_DATA !== 'false';
export const DEMO_EMAILS = ['vendedor@namnam.com', 'mayra@correo.com'];

export const SHOW_DEMO_ACCOUNTS = process.env.SHOW_DEMO_ACCOUNTS
  ? process.env.SHOW_DEMO_ACCOUNTS === 'true'
  : !IS_PROD;

export const RUBROS = [
  'Repostería',
  'Panadería',
  'Cafetería',
  'Heladería',
  'Comida rápida',
  'Restaurante',
  'Otro',
] as const;

export const ZONAS = [
  'Centro',
  'Queru Queru',
  'Cala Cala',
  'Sarco',
  'Tupuraya',
  'Vinto',
  'Sacaba',
  'Otra',
] as const;

export const CATEGORIAS = [
  'Tortas',
  'Postres',
  'Galletas y alfajores',
  'Panes',
  'Bebidas',
  'Jugos y licuados',
  'Helados',
  'Salados',
  'Sándwiches',
  'Pizzas',
  'Hamburguesas',
  'Platos',
] as const;

export const ALERGENOS = [
  'Gluten',
  'Lactosa',
  'Huevo',
  'Maní',
  'Frutos secos',
  'Soya',
  'Pescado',
  'Mariscos',
  'Sésamo',
  'Mostaza',
  'Apio',
  'Sulfitos',
] as const;

export const MOTIVOS = [
  'Ya no tengo stock de ese producto',
  'No puedo atender ese día',
  'Fuera del horario de atención',
  'Otro motivo',
] as const;
