import { Router } from 'express';
import mongoose from 'mongoose';
import { Business } from '../models/Business.js';
import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';
import { businessJSON, byDistance, originFrom } from '../services/geo.js';
import { asyncHandler, requireAuth } from '../middleware/auth.js';
import { cleanImageId, releaseImage } from './images.js';
import { visibleBusinessIds } from '../services/visibility.js';

const router = Router();
const isObjectId = (id) => mongoose.Types.ObjectId.isValid(id);
const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const fromPrice = (product) =>
  product.sizes?.length
    ? Math.min(...product.sizes.map((size) => size.price))
    : Infinity;

function normalizeSizes(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((size) => ({
      label: String(size?.label || '').trim(),
      price: Number(size?.price),
    }))
    .filter((size) => size.label && Number.isFinite(size.price) && size.price >= 0);
}

function productFields(body) {
  const sizes = normalizeSizes(body.sizes);
  const ready = Boolean(body.ready);
  const madeToOrder = body.madeToOrder !== false;
  let leadDays = Math.max(0, Number(body.leadDays) || 0);
  if (madeToOrder && !ready && leadDays < 1) leadDays = 1;
  if (!madeToOrder) leadDays = 0;

  return {
    category: body.category || 'Otros',
    name: String(body.name || '').trim(),
    description: body.description || '',
    sizes,
    ready,
    madeToOrder,
    leadDays,
    dailyStock: ready ? Math.max(0, Number(body.dailyStock) || 0) : 0,
    allergens: Array.isArray(body.allergens) ? body.allergens.map(String) : [],
    art: body.art || 'default',
    photo: cleanImageId(body.photo),
    recommended: Boolean(body.recommended),
  };
}

router.get(
  '/search',
  asyncHandler(async (req, res) => {
    const { q = '', type = 'products', maxPrice, sort = 'cercano' } = req.query;
    const origin = originFrom(req.query);
    const visible = await visibleBusinessIds();
    const query = String(q).trim();
    const rx = query ? new RegExp(escapeRegex(query), 'i') : null;

    if (type === 'businesses') {
      const businessFilter = rx
        ? { $or: [{ name: rx }, { rubro: rx }, { description: rx }] }
        : {};
      const direct = await Business.find(businessFilter);
      let viaProducts = [];
      if (rx) {
        const matching = await Product.find({
          active: true,
          $or: [{ name: rx }, { category: rx }],
        }).select('business');
        const ids = [...new Set(matching.map((p) => String(p.business)))].filter(
          isObjectId
        );
        viaProducts = await Business.find({ _id: { $in: ids } });
      }
      const map = new Map();
      [...direct, ...viaProducts]
        .filter((b) => visible.has(String(b._id)))
        .forEach((b) => map.set(String(b._id), b));
      return res.json({
        businesses: [...map.values()]
          .map((business) => businessJSON(business, origin))
          .sort(byDistance),
      });
    }

    const filter: any = { active: true };
    if (rx) {
      filter.$or = [{ name: rx }, { category: rx }, { description: rx }];
    }
    let products = await Product.find(filter).populate('business');
    products = products.filter(
      (product) => product.business && visible.has(String(product.business._id))
    );
    if (maxPrice) {
      const maximum = Number(maxPrice);
      if (Number.isFinite(maximum)) {
        products = products.filter((product) => fromPrice(product) <= maximum);
      }
    }
    const results = products.map((product) => {
      const json = product.toJSON();
      json.business = businessJSON(product.business, origin);
      return json;
    });
    if (sort === 'barato') {
      results.sort((a, b) => fromPrice(a) - fromPrice(b));
    } else if (sort === 'caro') {
      results.sort((a, b) => fromPrice(b) - fromPrice(a));
    } else {
      results.sort((a, b) => byDistance(a.business, b.business));
    }
    res.json({ products: results });
  })
);

/**
 * GET /api/products/popular — "Lo más pedido" con pedidos reales de los
 * últimos 60 días (sin rechazados ni cancelados). Lista vacía si no hay datos.
 */
router.get(
  '/popular',
  asyncHandler(async (_req, res) => {
    const since = new Date(Date.now() - 60 * 24 * 3600 * 1000);
    const rows = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: since },
          status: { $nin: ['rechazado', 'cancelado'] },
        },
      },
      { $unwind: '$items' },
      { $group: { _id: '$items.product', name: { $first: '$items.name' }, count: { $sum: '$items.qty' } } },
    ]);
    // Solo productos que todavía se pueden pedir; se agrupan por nombre (el
    // mismo producto puede venderse en varios negocios).
    const visible = await visibleBusinessIds();
    const active = await Product.find({
      _id: { $in: rows.map((row) => row._id) },
      active: true,
      business: { $in: [...visible] },
    }).select('_id name');
    const names = new Map<string, string>(
      active.map((product) => [String(product._id), String(product.name)])
    );
    const totals = new Map<string, { name: string; count: number }>();
    rows.forEach((row) => {
      const name = names.get(String(row._id));
      if (!name) return;
      const key = name.toLowerCase();
      const entry = totals.get(key) || { name, count: 0 };
      entry.count += row.count;
      totals.set(key, entry);
    });
    const popular = [...totals.values()]
      .sort((x, y) => y.count - x.count || x.name.localeCompare(y.name, 'es'))
      .slice(0, 6);
    res.json({ popular });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    if (!isObjectId(req.params.id)) {
      return res.status(404).json({ error: 'Producto no encontrado.' });
    }
    const product = await Product.findById(req.params.id).populate('business');
    if (!product || !product.active || !product.business) {
      return res.status(404).json({ error: 'Producto no encontrado.' });
    }
    res.json({ product });
  })
);

router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    if (req.user.role !== 'seller' || !req.user.business) {
      return res
        .status(403)
        .json({ error: 'Solo los vendedores pueden crear productos.' });
    }
    const fields = productFields(req.body || {});
    if (!fields.name) {
      return res.status(400).json({ error: 'Escribe el nombre del producto.' });
    }
    if (!fields.sizes.length) {
      return res.status(400).json({
        error: 'Agrega al menos un tamaño o presentación con su precio.',
      });
    }
    if (!fields.ready && !fields.madeToOrder) {
      return res
        .status(400)
        .json({ error: 'Elige si está listo en tienda, por encargo o ambos.' });
    }
    const product = await Product.create({
      ...fields,
      business: req.user.business,
    });
    res.status(201).json({ product });
  })
);

router.patch(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const product = await Product.findById(req.params.id);
    if (!product || !product.active) {
      return res.status(404).json({ error: 'Producto no encontrado.' });
    }
    if (String(product.business) !== String(req.user.business)) {
      return res
        .status(403)
        .json({ error: 'No puedes editar este producto.' });
    }
    const fields = productFields({ ...product.toObject(), ...req.body });
    if (!fields.name) {
      return res.status(400).json({ error: 'Escribe el nombre del producto.' });
    }
    if (!fields.sizes.length) {
      return res.status(400).json({
        error: 'Agrega al menos un tamaño o presentación con su precio.',
      });
    }
    if (!fields.ready && !fields.madeToOrder) {
      return res
        .status(400)
        .json({ error: 'Elige si está listo en tienda, por encargo o ambos.' });
    }
    const previousPhoto = product.photo;
    Object.assign(product, fields);
    await product.save();
    if (previousPhoto && previousPhoto !== product.photo) {
      await releaseImage(previousPhoto, req.user._id);
    }
    res.json({ product });
  })
);

router.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const product = await Product.findById(req.params.id);
    if (!product || !product.active) {
      return res.status(404).json({ error: 'Producto no encontrado.' });
    }
    if (String(product.business) !== String(req.user.business)) {
      return res
        .status(403)
        .json({ error: 'No puedes eliminar este producto.' });
    }
    product.active = false;
    await product.save();
    res.json({ ok: true });
  })
);

export default router;
