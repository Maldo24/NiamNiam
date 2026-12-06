import mongoose from 'mongoose';
import { schemaOptions, embeddedOptions } from './options.js';

const locationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    address: { type: String, default: '' },
    zone: { type: String, default: '' },
    reference: { type: String, default: '' },
    pin: { type: [Number], default: [50, 50] },
    geo: { lat: { type: Number }, lng: { type: Number } },
  },
  embeddedOptions
);

const exceptionSchema = new mongoose.Schema(
  {
    date: { type: String, required: true },
    closed: { type: Boolean, default: true },
    hours: { type: [String], default: [] },
  },
  { _id: false }
);

const businessSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    rubro: { type: String, default: 'Otro' },
    description: { type: String, default: '' },
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
    address: { type: String, default: '' },
    zone: { type: String, default: '' },
    reference: { type: String, default: '' },
    pin: { type: [Number], default: [50, 50] },
    // Coordenadas reales (Fase 3). Si faltan, se calculan desde el pin.
    geo: { lat: { type: Number }, lng: { type: Number } },
    art: { type: String, default: 'default' },
    // Foto de portada (id en la colección images).
    photo: { type: String, default: '' },
    week: {
      type: mongoose.Schema.Types.Mixed,
      default: {
        0: null,
        1: ['09:00', '19:00'],
        2: ['09:00', '19:00'],
        3: ['09:00', '19:00'],
        4: ['09:00', '19:00'],
        5: ['09:00', '19:00'],
        6: ['09:00', '19:00'],
      },
    },
    exceptions: { type: [exceptionSchema], default: [] },
    locations: { type: [locationSchema], default: [] },
    categories: { type: [String], default: [] },
  },
  {
    ...schemaOptions,
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        (ret as any).id = String(ret._id);
        delete ret._id;
        // La distancia se calcula por pedido (services/geo), nunca se guarda.
        delete (ret as any).distanceKm;
        return ret;
      },
    },
  }
);

export const Business: any = mongoose.model('Business', businessSchema);
