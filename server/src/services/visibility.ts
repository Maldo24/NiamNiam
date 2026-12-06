import { Product } from '../models/Product.js';
import { User } from '../models/User.js';
import { DEMO_EMAILS, SHOW_DEMO_DATA } from '../config.js';

/**
 * Qué negocios aparecen en el catálogo público:
 * - tienen al menos un producto activo (nadie entra a un catálogo vacío), y
 * - tienen una dirección marcada en el mapa.
 * Con SHOW_DEMO_DATA=false además se ocultan los negocios de ejemplo (los del
 * seed sin dueño y el de la cuenta vendedora demo).
 */
export async function publicBusinessFilter() {
  const withProducts = await Product.distinct('business', { active: true });
  const filter: any = {
    _id: { $in: withProducts },
    $or: [{ address: { $gt: '' } }, { 'locations.address': { $gt: '' } }],
  };
  if (!SHOW_DEMO_DATA) {
    const demoOwners = await User.find({ email: { $in: DEMO_EMAILS } }).distinct('_id');
    filter.owner = { $ne: null, $nin: demoOwners };
  }
  return filter;
}

/** Ids (texto) de los negocios visibles al público. */
export async function visibleBusinessIds() {
  const { Business } = await import('../models/Business.js');
  const ids = await Business.find(await publicBusinessFilter()).distinct('_id');
  return new Set(ids.map(String));
}

/** Qué le falta a un negocio para aparecer (lo que ve el vendedor). */
export function readiness(business: any, activeProducts: number) {
  const hasAddress = Boolean(
    String(business?.address || '').trim() ||
      (business?.locations || []).some((location) => String(location.address || '').trim())
  );
  const required = [
    { key: 'location', done: hasAddress },
    { key: 'product', done: activeProducts > 0 },
  ];
  const recommended = [
    { key: 'photo', done: Boolean(business?.photo) },
    { key: 'phone', done: String(business?.phone || '').replace(/\D/g, '').length === 8 },
  ];
  return {
    visible: required.every((step) => step.done),
    steps: [...required.map((s) => ({ ...s, required: true })), ...recommended.map((s) => ({ ...s, required: false }))],
  };
}
