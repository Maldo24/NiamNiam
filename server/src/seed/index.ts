import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { MONGODB_URI } from '../config.js';
import { User } from '../models/User.js';
import { Business } from '../models/Business.js';
import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';
import { Counter } from '../models/Counter.js';
import { addDays, dayOf, diffDays } from '../services/dates.js';
import { hoursOn } from '../services/rules.js';
import { uniqueSlug } from '../services/util.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const raw = JSON.parse(fs.readFileSync(path.join(here, 'raw.json'), 'utf8'));

const CLIENT_EMAIL = 'mayra@correo.com';
const SELLER_EMAIL = 'vendedor@namnam.com';
const DEMO_PASSWORD = 'namnam123';

// Los datos demo usan solo los dos números de WhatsApp del equipo (+591),
// nunca números inventados. Se reparten alternados entre negocios y clientes.
// SEED_WHATSAPP permite cambiarlos: números de 8 dígitos separados por coma.
const SEED_PHONES = String(process.env.SEED_WHATSAPP || '67455977,60781562')
  .split(',')
  .map((value) => value.replace(/\D/g, '').slice(-8))
  .filter((value) => value.length === 8);
const phoneAt = (index: number) =>
  SEED_PHONES.length ? SEED_PHONES[index % SEED_PHONES.length] : '';

function parseWhen(text) {
  if (!text) return null;
  const trimmed = String(text).trim();
  let match = /^Hoy,\s*(\d{1,2}):(\d{2})$/i.exec(trimmed);
  if (match) {
    const date = new Date();
    date.setHours(Number(match[1]), Number(match[2]), 0, 0);
    return date;
  }
  match = /^Ayer,\s*(\d{1,2}):(\d{2})$/i.exec(trimmed);
  if (match) {
    const date = new Date();
    date.setDate(date.getDate() - 1);
    date.setHours(Number(match[1]), Number(match[2]), 0, 0);
    return date;
  }
  match = /^Hace\s+(\d+)\s+d[ií]as?$/i.exec(trimmed);
  if (match) {
    const date = new Date();
    date.setDate(date.getDate() - Number(match[1]));
    date.setHours(12, 0, 0, 0);
    return date;
  }
  return null;
}

async function seed() {
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 12000 });
  console.log('✓ Conectado a MongoDB');

  await Promise.all([
    User.deleteMany({}),
    Business.deleteMany({}),
    Product.deleteMany({}),
    Order.deleteMany({}),
    Counter.deleteMany({}),
  ]);

  const client = await User.create({
    name: 'Mayra Jaldin',
    email: CLIENT_EMAIL,
    passwordHash: User.hashPassword(DEMO_PASSWORD),
    role: 'client',
    phone: phoneAt(1),
    allergies: ['Maní'],
    addresses: [
      {
        name: 'Casa',
        address: 'Calle Jordán 123',
        zone: 'Centro',
        reference: 'Puerta verde, segundo piso',
        pin: [36, 54],
      },
      {
        name: 'Trabajo',
        address: 'Av. Ballivián 555',
        zone: 'Cala Cala',
        reference: 'Edificio Torres, piso 4',
        pin: [62, 28],
      },
    ],
  });

  const seller = await User.create({
    name: 'Ana Quispe',
    email: SELLER_EMAIL,
    passwordHash: User.hashPassword(DEMO_PASSWORD),
    role: 'seller',
    phone: phoneAt(0),
  });

  const businessByKey = new Map();
  for (const [index, source] of raw.businesses.entries()) {
    const business = await Business.create({
      name: source.name,
      slug: source.slug || (await uniqueSlug(Business, source.name)),
      rubro: source.rubro,
      phone: phoneAt(index),
      email: `hola+${source.slug}@namnam.com`,
      address: source.addr,
      zone: source.zona,
      reference: source.ref,
      pin: source.pin,
      art: source.art,
      week: source.week,
      exceptions: Object.entries(source.exc || {}).map(([offset, hours]) => ({
        date: addDays(Number(offset)),
        closed: !hours,
        hours: hours || [],
      })),
      locations: (source.locs || []).map((location) => ({
        name: location.name,
        address: location.addr,
        zone: location.zona,
        reference: location.ref,
        pin: location.pin,
      })),
      categories: [],
    });
    businessByKey.set(source.id, business);
  }

  const dulceHogar = businessByKey.get('dh');
  dulceHogar.owner = seller._id;
  await dulceHogar.save();
  seller.business = dulceHogar._id;
  await seller.save();

  const productByKey = new Map();
  for (const source of raw.products) {
    const ready = source.listo ?? !(source.antic > 0);
    const leadDays = source.antic > 0 ? source.antic : 1;
    const product = await Product.create({
      business: businessByKey.get(source.biz)._id,
      category: source.cat,
      name: source.name,
      description: source.desc,
      sizes: source.sizes.map(([label, price]) => ({ label, price })),
      ready,
      madeToOrder: true,
      leadDays,
      dailyStock: source.daily ?? 0,
      allergens: source.alg || [],
      art: source.art,
      recommended: Boolean(source.rec),
      active: true,
    });
    productByKey.set(source.id, product);
  }

  const orderDocs = raw.orders
    .slice()
    .sort((a, b) => a.id - b.id)
    .map((source) => {
      const business = businessByKey.get(source.biz);
      let date = addDays(source.dayOffset);
      if (diffDays(date) >= 0) {
        let guard = 0;
        while (!hoursOn(business, date) && guard < 7) {
          date = addDays(1, date);
          guard += 1;
        }
      }
      const created = parseWhen(source.sent) || new Date();
      const accepted = parseWhen(source.accepted);
      const readyAt = parseWhen(source.ready);
      const deliveredAt =
        source.status === 'entregado'
          ? new Date((accepted || created).getTime() + 3600 * 1000)
          : null;
      const rejectedAt =
        source.status === 'rechazado'
          ? new Date(created.getTime() + 7200 * 1000)
          : null;
      const expiredAt =
        source.status === 'vencido'
          ? new Date(created.getTime() + 24 * 3600 * 1000)
          : null;

      return {
        number: source.id,
        client: source.client === 'Mayra Jaldin' ? client._id : null,
        clientName: source.client,
        clientPhone: source.client === 'Mayra Jaldin' ? phoneAt(1) : phoneAt(0),
        business: business._id,
        items: source.items.map((item) => {
          const product = productByKey.get(item.pid);
          return {
            product: product._id,
            name: product.name,
            size: item.size,
            qty: item.qty,
            price: item.price,
            note: item.note || '',
          };
        }),
        date,
        time: source.time,
        mode: source.mode === 'domicilio' ? 'delivery' : 'local',
        status: source.status,
        reason: source.reason || '',
        sellerMessage: source.msg || '',
        pickupLocation: business.locations?.[0]
          ? {
              name: business.locations[0].name,
              address: business.locations[0].address,
              zone: business.locations[0].zone,
              reference: business.locations[0].reference,
              pin: business.locations[0].pin,
            }
          : null,
        deliveryAddress:
          source.mode === 'domicilio'
            ? {
                name: 'Casa',
                address: 'Calle Jordán 123',
                zone: 'Centro',
                reference: '',
                pin: [36, 54],
              }
            : null,
        expiresAt:
          source.status === 'pendiente'
            ? new Date(created.getTime() + 24 * 3600 * 1000)
            : null,
        acceptedAt: accepted,
        readyAt,
        deliveredAt,
        rejectedAt,
        expiredAt,
        seenBySeller: !source.unread,
        seenByClient: true,
        createdAt: created,
        updatedAt: created,
      };
    });

  await Order.insertMany(orderDocs, { timestamps: false });

  const maxNumber = Math.max(...raw.orders.map((order) => order.id));
  await Counter.create({ key: 'orders', seq: maxNumber });

  console.log(
    `✓ Seed listo: ${raw.businesses.length} negocios, ${raw.products.length} productos, ${raw.orders.length} pedidos`
  );
  console.log(`  Cliente:  ${CLIENT_EMAIL} / ${DEMO_PASSWORD}`);
  console.log(`  Vendedor: ${SELLER_EMAIL} / ${DEMO_PASSWORD}`);
  console.log(`  (${dayOf(addDays(0)).toDateString()})`);

  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error('\n✗ Error al sembrar la base de datos.');
  console.error(error.message);
  if (String(MONGODB_URI).includes('USUARIO')) {
    console.error(
      '\n  server/.env todavía tiene el marcador USUARIO/PASSWORD de Atlas.'
    );
    console.error(
      '  Pega tu cadena real o usa mongod local: MONGODB_URI=mongodb://127.0.0.1:27017/namnam npm run seed\n'
    );
  }
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
