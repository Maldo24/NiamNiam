import { Router } from 'express';
import mongoose from 'mongoose';
import { Business } from '../models/Business.js';
import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';
import { asyncHandler, requireAuth, requireRole } from '../middleware/auth.js';
import { addDays, nowHM } from '../services/dates.js';
import {
  ACTIVE_STATUSES,
  available,
  dayCheck,
  hoursOn,
  nextAvailable,
  slotsFor,
} from '../services/rules.js';
import { cleanPhone, uniqueSlug } from '../services/util.js';
import { businessJSON, byDistance, cleanGeo, originFrom } from '../services/geo.js';
import { cleanImageId, releaseImage } from './images.js';
import { readiness, visibleBusinessIds } from '../services/visibility.js';

const router = Router();

const isObjectId = (id) => mongoose.Types.ObjectId.isValid(id);
const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** GET /api/businesses — catálogo público */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { rubro, q } = req.query;
    const filter: any = {};
    if (rubro && rubro !== 'Todos') filter.rubro = rubro;
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ name: rx }, { rubro: rx }, { description: rx }];
    }
    const origin = originFrom(req.query);
    filter._id = { $in: [...(await visibleBusinessIds())] };
    const found = await Business.find(filter);
    const businesses = found.map((business) => businessJSON(business, origin)).sort(byDistance);
    res.json({ businesses });
  })
);

/** GET /api/businesses/mine — negocio del vendedor */
router.get(
  '/mine',
  requireAuth,
  requireRole('seller'),
  asyncHandler(async (req, res) => {
    if (!req.user.business) {
      return res.status(404).json({ error: 'Aún no tienes un negocio.' });
    }
    const business = await Business.findById(req.user.business);
    if (!business) {
      return res.status(404).json({ error: 'Aún no tienes un negocio.' });
    }
    const products = await Product.find({ business: business._id }).sort({
      createdAt: 1,
    });
    const orders = await Order.find({ business: business._id }).select(
      'status date time'
    );
    const visibility = readiness(
      business,
      products.filter((product) => product.active).length
    );
    res.json({ business, products, orders, visibility });
  })
);

async function findBusiness(idOrSlug) {
  if (isObjectId(idOrSlug)) {
    const byId = await Business.findById(idOrSlug);
    if (byId) return byId;
  }
  return Business.findOne({ slug: String(idOrSlug).toLowerCase() });
}

/** GET /api/businesses/:id — detalle + catálogo */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const business = await findBusiness(req.params.id);
    if (!business) {
      return res.status(404).json({ error: 'Negocio no encontrado.' });
    }
    const products = await Product.find({
      business: business._id,
      active: true,
    }).sort({ recommended: -1, createdAt: 1 });
    res.json({ business, products });
  })
);

/** POST /api/businesses/:id/availability — días y horarios disponibles */
router.post(
  '/:id/availability',
  asyncHandler(async (req, res) => {
    const business = await findBusiness(req.params.id);
    if (!business) {
      return res.status(404).json({ error: 'Negocio no encontrado.' });
    }

    const requested = Array.isArray(req.body?.items) ? req.body.items : [];
    const days = Math.min(Math.max(Number(req.body?.days) || 60, 1), 90);
    const ids = requested
      .map((item) => item.product)
      .filter((id) => isObjectId(id));
    const products = await Product.find({
      _id: { $in: ids },
      business: business._id,
      active: true,
    });
    const byId = new Map(products.map((p) => [String(p._id), p]));

    const items = requested
      .map((item) => ({
        product: byId.get(String(item.product)),
        qty: Math.max(1, Number(item.qty) || 1),
      }))
      .filter((item) => item.product);

    const activeOrders = await Order.find({
      business: business._id,
      status: { $in: ACTIVE_STATUSES },
    });
    const now = nowHM();

    const calendar = [];
    for (let n = 0; n < days; n += 1) {
      const date = addDays(n);
      const hours = hoursOn(business, date);
      let reason = null;
      if (items.length) {
        reason = dayCheck(business, date, items, activeOrders, now);
      } else if (!hours) {
        reason = 'El negocio no atiende ese día.';
      }
      const slots = slotsFor(business, date, now);
      if (!reason && !slots.length) {
        reason = 'Ya no quedan horarios para ese día.';
      }
      const availableProducts = items.map(({ product }) => ({
        product: String(product._id),
        left: available(product, date, activeOrders),
        usesStock: product.ready,
      }));
      calendar.push({
        date,
        ok: !reason,
        reason,
        slots,
        hours,
        available: availableProducts,
      });
    }

    const first = calendar.find((day) => day.ok);
    res.json({ calendar, nextAvailable: first?.date || null, now });
  })
);

/** PATCH /api/businesses/:id — configuración del negocio */
router.patch(
  '/:id',
  requireAuth,
  requireRole('seller'),
  asyncHandler(async (req, res) => {
    const business = await findBusiness(req.params.id);
    if (!business) {
      return res.status(404).json({ error: 'Negocio no encontrado.' });
    }
    if (String(business.owner) !== String(req.user._id)) {
      return res.status(403).json({ error: 'No puedes editar este negocio.' });
    }

    const body = req.body || {};
    if (body.name !== undefined) {
      if (!String(body.name).trim()) {
        return res.status(400).json({ error: 'El nombre es obligatorio.' });
      }
      business.name = String(body.name).trim();
      business.slug = await uniqueSlug(Business, body.name, business._id);
    }
    if (body.rubro !== undefined) business.rubro = body.rubro;
    if (body.description !== undefined) business.description = body.description;
    if (body.phone !== undefined) business.phone = cleanPhone(body.phone);
    if (body.address !== undefined) business.address = body.address;
    if (body.zone !== undefined) business.zone = body.zone;
    if (body.reference !== undefined) business.reference = body.reference;
    if (Array.isArray(body.pin)) business.pin = body.pin;
    if (body.geo !== undefined) business.geo = cleanGeo(body.geo);
    if (body.art !== undefined) business.art = body.art;
    if (body.photo !== undefined) {
      const next = cleanImageId(body.photo);
      if (business.photo && business.photo !== next) {
        await releaseImage(business.photo, req.user._id);
      }
      business.photo = next;
    }
    if (body.week && typeof body.week === 'object') business.week = body.week;
    if (Array.isArray(body.exceptions)) {
      business.exceptions = body.exceptions
        .filter((exception) => /^\d{4}-\d{2}-\d{2}$/.test(exception.date))
        .map((exception) => ({
          date: exception.date,
          closed: exception.closed !== false,
          hours: Array.isArray(exception.hours) ? exception.hours : [],
        }));
    }
    if (Array.isArray(body.categories)) {
      business.categories = body.categories.map(String);
    }
    if (Array.isArray(body.locations)) {
      const locations = body.locations
        .filter((location) => String(location.name || '').trim())
        .map((location) => ({
          name: String(location.name).trim(),
          address: location.address || '',
          zone: location.zone || '',
          reference: location.reference || '',
          pin: Array.isArray(location.pin) ? location.pin : [50, 50],
          geo: cleanGeo(location.geo),
        }));
      if (!locations.length) {
        return res
          .status(400)
          .json({ error: 'El negocio necesita al menos una sucursal.' });
      }
      business.locations = locations;
      // La primera sucursal es la ubicación del negocio (para las distancias).
      if (locations[0].geo) {
        business.geo = locations[0].geo;
        business.address = locations[0].address || business.address;
      }
    }

    await business.save();
    res.json({ business });
  })
);

/** GET /api/businesses/:id/next-date — próxima fecha para un producto */
router.get(
  '/:id/next-date',
  asyncHandler(async (req, res) => {
    const business = await findBusiness(req.params.id);
    if (!business) {
      return res.status(404).json({ error: 'Negocio no encontrado.' });
    }
    const product = await Product.findOne({
      _id: req.query.product,
      business: business._id,
      active: true,
    });
    if (!product) return res.status(404).json({ error: 'Producto no encontrado.' });
    const activeOrders = await Order.find({
      business: business._id,
      status: { $in: ACTIVE_STATUSES },
    });
    res.json({ date: nextAvailable(business, product, activeOrders) });
  })
);

export default router;
