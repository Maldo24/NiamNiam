import 'dotenv/config';

export const PORT = Number(process.env.PORT || 4000);
export const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/namnam';
export const JWT_SECRET =
  process.env.JWT_SECRET || 'namnam-dev-secret-change-me';
export const JWT_EXPIRES = process.env.JWT_EXPIRES || '30d';
export const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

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
