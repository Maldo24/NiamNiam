import { Router } from 'express';
import mongoose from 'mongoose';
import { Business } from '../models/Business.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { Counter } from '../models/Counter.js';
import { asyncHandler, requireAuth, requireRole } from '../middleware/auth.js';
import { cleanPhone } from '../services/util.js';
import {
  ACTIVE_STATUSES,
  EXPIRE_H,
  dayCheck,
  slotsFor,
} from '../services/rules.js';

const router = Router();
const isObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

async function sweepExpired(businessId?) {
  const filter: any = { status: 'pendiente', expiresAt: { $lt: new Date() } };
  if (businessId) filter.business = businessId;
  await Order.updateMany(filter, {
    $set: {
      status: 'vencido',
      expiredAt: new Date(),
      expiresAt: null,
      seenByClient: false,
    },
  });
}

function populateOrder(order) {
  return order.populate([
    { path: 'business' },
    { path: 'client', select: 'name phone email' },
  ]);
}

function canSeeOrder(user, order) {
  if (user.role === 'seller') {
    return String(order.business?.owner) === String(user._id);
  }
  return String(order.client?._id || order.client) === String(user._id);
}

async function nextOrderNumber() {
  const counter = await Counter.findOneAndUpdate(
    { key: 'orders' },
    { $inc: { seq: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  return counter.seq;
}

/** POST /api/orders — crear solicitud de pedido */
router.post(
  '/',
  requireAuth,
  requireRole('client'),
  asyncHandler(async (req, res) => {
    const {
      business: businessId,
      items: rawItems,
      date,
      time,
      mode = 'local',
      pickupLocationId,
      deliveryAddressId,
      clientName,
      clientPhone,
    } = req.body || {};

    if (!isObjectId(businessId)) {
      return res.status(400).json({ error: 'Elige un negocio.' });
    }
    const business = await Business.findById(businessId);
    if (!business) return res.status(404).json({ error: 'Negocio no encontrado.' });

    if (!Array.isArray(rawItems) || !rawItems.length) {
      return res.status(400).json({ error: 'Tu carrito está vacío.' });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ''))) {
      return res.status(400).json({ error: 'Elige la fecha de retiro.' });
    }
    if (!/^\d{2}:\d{2}$/.test(String(time || ''))) {
      return res.status(400).json({ error: 'Elige la hora de retiro.' });
    }
    if (!['local', 'delivery'].includes(mode)) {
      return res.status(400).json({ error: 'Elige cómo recibirás tu pedido.' });
    }

    const name = String(clientName || req.user.name).trim();
    const phone = cleanPhone(clientPhone || req.user.phone);
    if (!name) {
      return res.status(400).json({ error: 'Escribe quién recogerá el pedido.' });
    }
    if (!/^[67]\d{7}$/.test(phone)) {
      return res.status(400).json({
        error: 'Escribe un celular de 8 dígitos que empiece con 6 o 7.',
      });
    }

    const ids = rawItems.map((item) => item.product).filter(isObjectId);
    const products = await Product.find({
      _id: { $in: ids },
      business: business._id,
      active: true,
    });
    const byId = new Map<string, any>(products.map((p: any) => [String(p._id), p]));

    const items = [];
    const checkItems = [];
    for (const raw of rawItems) {
      const product = byId.get(String(raw.product));
      if (!product) {
        return res
          .status(400)
          .json({ error: 'Uno de los productos ya no está disponible.' });
      }
      const size =
        product.sizes.find((entry) => entry.label === raw.size) ||
        (product.sizes.length === 1 ? product.sizes[0] : null);
      if (!size) {
        return res
          .status(400)
          .json({ error: `Elige un tamaño válido para ${product.name}.` });
      }
      const qty = Math.min(50, Math.max(1, Number(raw.qty) || 1));
      items.push({
        product: product._id,
        name: product.name,
        size: size.label,
        qty,
        price: size.price,
        note: String(raw.note || '').slice(0, 120),
      });
      checkItems.push({ product, qty });
    }

    const activeOrders = await Order.find({
      business: business._id,
      status: { $in: ACTIVE_STATUSES },
    });
    const reason = dayCheck(business, date, checkItems, activeOrders);
    if (reason) {
      return res.status(409).json({ error: reason, code: 'availability' });
    }
    if (!slotsFor(business, date).includes(time)) {
      return res.status(409).json({
        error: 'Esa hora ya no está disponible. Elige otra.',
        code: 'slot',
      });
    }

    let pickupLocation = null;
    let deliveryAddress = null;
    if (mode === 'local') {
      if (!business.locations?.length) {
        return res
          .status(409)
          .json({ error: 'El negocio todavía no configuró una sucursal.' });
      }
      const location =
        business.locations.id(pickupLocationId) || business.locations[0];
      pickupLocation = {
        name: location.name,
        address: location.address,
        zone: location.zone,
        reference: location.reference,
        pin: location.pin,
        geo: location.geo,
      };
    } else {
      const address =
        req.user.addresses.id(deliveryAddressId) || req.user.addresses[0];
      if (!address) {
        return res
          .status(400)
          .json({ error: 'Agrega una dirección de entrega en tu perfil.' });
      }
      deliveryAddress = {
        name: address.name,
        address: address.address,
        zone: address.zone,
        reference: address.reference,
        pin: address.pin,
        geo: address.geo,
      };
    }

    const order = await Order.create({
      number: await nextOrderNumber(),
      client: req.user._id,
      clientName: name,
      clientPhone: phone,
      business: business._id,
      items,
      date,
      time,
      mode,
      status: 'pendiente',
      pickupLocation,
      deliveryAddress,
      expiresAt: new Date(Date.now() + EXPIRE_H * 3600 * 1000),
      seenBySeller: false,
      seenByClient: true,
    });

    res.status(201).json({ order: await populateOrder(order) });
  })
);

/** GET /api/orders/mine — pedidos del cliente */
router.get(
  '/mine',
  requireAuth,
  requireRole('client'),
  asyncHandler(async (req, res) => {
    await sweepExpired();
    const orders = await Order.find({ client: req.user._id })
      .sort({ createdAt: -1 })
      .populate('business');
    res.json({ orders });
  })
);

/** GET /api/orders/incoming — pedidos del vendedor */
router.get(
  '/incoming',
  requireAuth,
  requireRole('seller'),
  asyncHandler(async (req, res) => {
    if (!req.user.business) return res.json({ orders: [] });
    await sweepExpired(req.user.business);
    const orders = await Order.find({ business: req.user.business })
      .sort({ date: 1, time: 1 })
      .populate('client', 'name phone email')
      .populate('business');
    res.json({ orders });
  })
);

/** GET /api/orders/:id */
router.get(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    if (!isObjectId(req.params.id)) {
      return res.status(404).json({ error: 'Pedido no encontrado.' });
    }
    await sweepExpired();
    const order = await Order.findById(req.params.id)
      .populate('business')
      .populate('client', 'name phone email');
    if (!order) return res.status(404).json({ error: 'Pedido no encontrado.' });
    if (!canSeeOrder(req.user, order)) {
      return res.status(403).json({ error: 'No puedes ver este pedido.' });
    }
    res.json({ order });
  })
);

/** POST /api/orders/:id/seen */
router.post(
  '/:id/seen',
  requireAuth,
  asyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id).populate('business');
    if (!order) return res.status(404).json({ error: 'Pedido no encontrado.' });
    if (!canSeeOrder(req.user, order)) {
      return res.status(403).json({ error: 'No puedes ver este pedido.' });
    }
    if (req.user.role === 'seller') order.seenBySeller = true;
    else order.seenByClient = true;
    await order.save();
    res.json({ ok: true });
  })
);

async function sellerOrder(req) {
  if (!req.user.business) {
    const error = new Error('Aún no tienes un negocio.');
    (error as any).status = 404;
    throw error;
  }
  if (!isObjectId(req.params.id)) {
    const error = new Error('Pedido no encontrado.');
    (error as any).status = 404;
    throw error;
  }
  const order = await Order.findById(req.params.id).populate('business');
  if (!order) {
    const error = new Error('Pedido no encontrado.');
    (error as any).status = 404;
    throw error;
  }
  if (String(order.business.owner) !== String(req.user._id)) {
    const error = new Error('No puedes gestionar este pedido.');
    (error as any).status = 403;
    throw error;
  }
  return order;
}

router.post(
  '/:id/accept',
  requireAuth,
  requireRole('seller'),
  asyncHandler(async (req, res) => {
    const order = await sellerOrder(req);
    if (order.status !== 'pendiente') {
      return res
        .status(409)
        .json({ error: 'Este pedido ya fue respondido.' });
    }
    order.status = 'aceptado';
    order.acceptedAt = new Date();
    order.expiresAt = null;
    order.seenBySeller = true;
    order.seenByClient = false;
    await order.save();
    res.json({ order: await populateOrder(order) });
  })
);

router.post(
  '/:id/reject',
  requireAuth,
  requireRole('seller'),
  asyncHandler(async (req, res) => {
    const order = await sellerOrder(req);
    if (order.status !== 'pendiente') {
      return res
        .status(409)
        .json({ error: 'Este pedido ya fue respondido.' });
    }
    const reason = String(req.body?.reason || '').trim();
    if (!reason) {
      return res
        .status(400)
        .json({ error: 'Elige el motivo del rechazo.' });
    }
    order.status = 'rechazado';
    order.reason = reason;
    order.sellerMessage = String(req.body?.message || '').slice(0, 200);
    order.rejectedAt = new Date();
    order.expiresAt = null;
    order.seenBySeller = true;
    order.seenByClient = false;
    await order.save();
    res.json({ order: await populateOrder(order) });
  })
);

router.post(
  '/:id/ready',
  requireAuth,
  requireRole('seller'),
  asyncHandler(async (req, res) => {
    const order = await sellerOrder(req);
    if (order.status !== 'aceptado') {
      return res
        .status(409)
        .json({ error: 'Solo puedes marcar como listo un pedido aceptado.' });
    }
    order.status = 'listo';
    order.readyAt = new Date();
    order.seenByClient = false;
    order.seenBySeller = true;
    await order.save();
    res.json({ order: await populateOrder(order) });
  })
);

router.post(
  '/:id/delivered',
  requireAuth,
  requireRole('seller'),
  asyncHandler(async (req, res) => {
    const order = await sellerOrder(req);
    if (order.status !== 'listo') {
      return res
        .status(409)
        .json({ error: 'Primero marca el pedido como listo.' });
    }
    order.status = 'entregado';
    order.deliveredAt = new Date();
    order.seenByClient = false;
    order.seenBySeller = true;
    await order.save();
    res.json({ order: await populateOrder(order) });
  })
);

router.post(
  '/:id/cancel',
  requireAuth,
  requireRole('client'),
  asyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id).populate('business');
    if (!order) return res.status(404).json({ error: 'Pedido no encontrado.' });
    if (String(order.client) !== String(req.user._id)) {
      return res.status(403).json({ error: 'No puedes cancelar este pedido.' });
    }
    if (order.status !== 'pendiente') {
      return res.status(409).json({
        error: 'Solo puedes cancelar solicitudes pendientes.',
      });
    }
    order.status = 'cancelado';
    order.cancelledAt = new Date();
    order.expiresAt = null;
    order.seenBySeller = false;
    order.seenByClient = true;
    await order.save();
    res.json({ order: await populateOrder(order) });
  })
);

export default router;
