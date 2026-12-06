import mongoose from 'mongoose';
import { schemaOptions, embeddedOptions } from './options.js';

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    name: { type: String, required: true },
    size: { type: String, required: true },
    qty: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 },
    note: { type: String, default: '' },
  },
  { _id: false }
);

const placeSchema = new mongoose.Schema(
  {
    name: { type: String, default: '' },
    address: { type: String, default: '' },
    zone: { type: String, default: '' },
    reference: { type: String, default: '' },
    pin: { type: [Number], default: [50, 50] },
    geo: { lat: { type: Number }, lng: { type: Number } },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    number: { type: Number, required: true, unique: true, index: true },
    client: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    clientName: { type: String, required: true },
    clientPhone: { type: String, default: '' },
    business: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      index: true,
    },
    items: { type: [orderItemSchema], required: true },
    date: { type: String, required: true },
    time: { type: String, required: true },
    mode: { type: String, enum: ['local', 'delivery'], default: 'local' },
    status: {
      type: String,
      enum: [
        'pendiente',
        'aceptado',
        'listo',
        'entregado',
        'rechazado',
        'cancelado',
        'vencido',
      ],
      default: 'pendiente',
      index: true,
    },
    reason: { type: String, default: '' },
    sellerMessage: { type: String, default: '' },
    pickupLocation: { type: placeSchema, default: null },
    deliveryAddress: { type: placeSchema, default: null },
    expiresAt: { type: Date, default: null },
    acceptedAt: { type: Date, default: null },
    readyAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    rejectedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    expiredAt: { type: Date, default: null },
    seenBySeller: { type: Boolean, default: false },
    seenByClient: { type: Boolean, default: true },
  },
  { ...schemaOptions, toJSON: { ...schemaOptions.toJSON, virtuals: true } } as any
);

orderSchema.virtual('total').get(function total() {
  const items: any[] = (this as any).items || [];
  return items.reduce((sum, item) => sum + item.qty * item.price, 0);
});

export const Order: any = mongoose.model('Order', orderSchema);
