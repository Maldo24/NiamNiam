import mongoose from 'mongoose';
import { schemaOptions } from './options.js';

const sizeSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    business: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      index: true,
    },
    category: { type: String, default: 'Postres' },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    sizes: {
      type: [sizeSchema],
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message: 'El producto necesita al menos un tamaño o presentación.',
      },
    },
    ready: { type: Boolean, default: false },
    madeToOrder: { type: Boolean, default: true },
    leadDays: { type: Number, default: 1, min: 0 },
    dailyStock: { type: Number, default: 0, min: 0 },
    allergens: { type: [String], default: [] },
    art: { type: String, default: 'default' },
    // Foto real (id en la colección images). Si falta, se muestra la ilustración.
    photo: { type: String, default: '' },
    recommended: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
  },
  schemaOptions
);

export const Product: any = mongoose.model('Product', productSchema);
