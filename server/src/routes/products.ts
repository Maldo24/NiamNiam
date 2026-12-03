import { Router } from 'express';
import mongoose from 'mongoose';
import { Business } from '../models/Business.js';
import { Product } from '../models/Product.js';
import { asyncHandler, requireAuth } from '../middleware/auth.js';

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
    recommended: Boolean(body.recommended),
  };
}

router.get(
  '/search',
  asyncHandler(async (req, res) => {
    const { q = '', type = 'products', maxPrice, sort = 'cercano' } = req.query;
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
      [...direct, ...viaProducts].forEach((b) =>
        map.set(String(b._id), b)
      );
      return res.json({
        businesses: [...map.values()].sort(
          (a, b) => a.distanceKm - b.distanceKm
        ),
      });
    }

    const filter: any = { active: true };
    if (rx) {
      filter.$or = [{ name: rx }, { category: rx }, { description: rx }];
    }
    let products = await Product.find(filter).populate('business');
    products = products.filter((product) => product.business);
    if (maxPrice) {
      const maximum = Number(maxPrice);
      if (Number.isFinite(maximum)) {
        products = products.filter((product) => fromPrice(product) <= maximum);
      }
    }
    if (sort === 'barato') {
      products.sort((a, b) => fromPrice(a) - fromPrice(b));
    } else if (sort === 'caro') {
      products.sort((a, b) => fromPrice(b) - fromPrice(a));
    } else {
      products.sort(
        (a, b) => a.business.distanceKm - b.business.distanceKm
      );
    }
    res.json({ products });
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
    Object.assign(product, fields);
    await product.save();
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
