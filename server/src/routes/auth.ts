import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { JWT_EXPIRES, JWT_SECRET, SHOW_DEMO_ACCOUNTS } from '../config.js';
import { User } from '../models/User.js';
import { Business } from '../models/Business.js';
import { asyncHandler, requireAuth } from '../middleware/auth.js';
import { cleanPhone, slugify, uniqueSlug } from '../services/util.js';
import { cleanGeo } from '../services/geo.js';
import { rateLimit } from '../middleware/security.js';

const authLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Demasiados intentos. Espera unos minutos y vuelve a intentarlo.',
});

const router = Router();

const sign = (user) =>
  jwt.sign({ sub: String(user._id), role: user.role }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES,
  } as any);

const emailOk = (value) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(value);

router.post(
  '/register',
  authLimit,
  asyncHandler(async (req, res) => {
    const {
      role,
      name,
      email,
      password,
      phone,
      businessName,
      rubro,
      businessPhone,
    } = req.body || {};

    if (!['client', 'seller'].includes(role)) {
      return res.status(400).json({ error: 'Elige cómo vas a usar Ñam Ñam.' });
    }
    if (!String(name || '').trim()) {
      return res.status(400).json({ error: 'Escribe tu nombre.' });
    }
    if (!emailOk(String(email || ''))) {
      return res.status(400).json({ error: 'Escribe un correo válido.' });
    }
    if (String(password || '').length < 8) {
      return res
        .status(400)
        .json({ error: 'La contraseña debe tener al menos 8 caracteres.' });
    }
    if (role === 'client' && !/^[67]\d{7}$/.test(cleanPhone(phone))) {
      return res.status(400).json({
        error: 'Escribe un celular de 8 dígitos que empiece con 6 o 7.',
      });
    }
    if (role === 'seller' && !String(businessName || '').trim()) {
      return res.status(400).json({ error: 'Escribe el nombre del negocio.' });
    }

    const exists = await User.findOne({ email: String(email).toLowerCase() });
    if (exists) {
      return res
        .status(409)
        .json({ error: 'Ya existe una cuenta con ese correo.' });
    }

    const user = await User.create({
      name: String(name).trim(),
      email: String(email).toLowerCase(),
      passwordHash: User.hashPassword(password),
      role,
      phone: cleanPhone(phone || businessPhone),
    });

    if (role === 'seller') {
      const business = await Business.create({
        owner: user._id,
        name: String(businessName).trim(),
        slug: await uniqueSlug(Business, businessName),
        rubro: rubro || 'Otro',
        phone: cleanPhone(businessPhone || phone),
        email: String(email).toLowerCase(),
        locations: [
          {
            name: 'Local principal',
            address: '',
            zone: '',
            reference: '',
            pin: [50, 50],
          },
        ],
      });
      user.business = business._id;
      await user.save();
    }

    res.status(201).json({ token: sign(user), user: await user.populate('business') });
  })
);

router.post(
  '/login',
  authLimit,
  asyncHandler(async (req, res) => {
    const { email, password } = req.body || {};
    const user = await User.findOne({
      email: String(email || '').toLowerCase(),
    }).populate('business');
    if (!user || !user.checkPassword(String(password || ''))) {
      return res
        .status(401)
        .json({ error: 'El correo o la contraseña no son correctos.' });
    }
    res.json({ token: sign(user), user });
  })
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ user: await req.user.populate('business') });
  })
);

router.patch(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { name, phone, email } = req.body || {};
    if (name !== undefined && !String(name).trim()) {
      return res.status(400).json({ error: 'Escribe tu nombre.' });
    }
    if (email !== undefined) {
      if (!emailOk(String(email))) {
        return res.status(400).json({ error: 'Escribe un correo válido.' });
      }
      const other = await User.findOne({
        email: String(email).toLowerCase(),
        _id: { $ne: req.user._id },
      });
      if (other) {
        return res
          .status(409)
          .json({ error: 'Ya existe una cuenta con ese correo.' });
      }
      req.user.email = String(email).toLowerCase();
    }
    if (name !== undefined) req.user.name = String(name).trim();
    if (phone !== undefined) {
      if (!/^[67]\d{7}$/.test(cleanPhone(phone))) {
        return res.status(400).json({
          error: 'Escribe un celular de 8 dígitos que empiece con 6 o 7.',
        });
      }
      req.user.phone = cleanPhone(phone);
    }
    await req.user.save();
    res.json({ user: await req.user.populate('business') });
  })
);

router.put(
  '/me/allergies',
  requireAuth,
  asyncHandler(async (req, res) => {
    const allergies = Array.isArray(req.body?.allergies)
      ? req.body.allergies.map(String)
      : [];
    req.user.allergies = allergies;
    await req.user.save();
    res.json({ user: req.user });
  })
);

router.post(
  '/me/addresses',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { name, address, zone, reference, pin, geo } = req.body || {};
    if (!String(address || '').trim()) {
      return res.status(400).json({ error: 'La dirección es obligatoria.' });
    }
    req.user.addresses.push({
      name: name || '',
      address: String(address).trim(),
      zone: zone || '',
      reference: reference || '',
      pin: Array.isArray(pin) ? pin : [50, 50],
      geo: cleanGeo(geo),
    });
    await req.user.save();
    res.status(201).json({ user: req.user });
  })
);

router.patch(
  '/me/addresses/:addressId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const address = req.user.addresses.id(req.params.addressId);
    if (!address) return res.status(404).json({ error: 'Dirección no encontrada.' });
    const { name, address: line, zone, reference, pin, geo } = req.body || {};
    if (line !== undefined) address.address = String(line).trim();
    if (name !== undefined) address.name = name;
    if (zone !== undefined) address.zone = zone;
    if (reference !== undefined) address.reference = reference;
    if (Array.isArray(pin)) address.pin = pin;
    if (geo !== undefined) address.geo = cleanGeo(geo);
    await req.user.save();
    res.json({ user: req.user });
  })
);

router.delete(
  '/me/addresses/:addressId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const address = req.user.addresses.id(req.params.addressId);
    if (!address) return res.status(404).json({ error: 'Dirección no encontrada.' });
    if (req.user.addresses.length <= 1) {
      return res
        .status(400)
        .json({ error: 'Necesitas al menos una dirección guardada.' });
    }
    address.deleteOne();
    await req.user.save();
    res.json({ user: req.user });
  })
);

router.get('/demo-accounts', (_req, res) => {
  if (!SHOW_DEMO_ACCOUNTS) {
    return res.status(404).json({ error: 'Ruta no encontrada.' });
  }
  res.json({
    client: {
      email: 'mayra@correo.com',
      password: 'namnam123',
      label: 'Mayra (cliente)',
    },
    seller: {
      email: 'vendedor@namnam.com',
      password: 'namnam123',
      label: 'Dulce Hogar (vendedora)',
    },
  });
});

router.get('/slug-suggestion/:name', async (req, res) => {
  res.json({ slug: slugify(req.params.name) });
});

export default router;
