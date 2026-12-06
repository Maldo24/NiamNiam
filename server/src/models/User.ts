import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { schemaOptions, embeddedOptions } from './options.js';

const addressSchema = new mongoose.Schema(
  {
    name: { type: String, default: '' },
    address: { type: String, default: '' },
    zone: { type: String, default: '' },
    reference: { type: String, default: '' },
    pin: { type: [Number], default: [50, 50] },
    geo: { lat: { type: Number }, lng: { type: Number } },
  },
  embeddedOptions
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['client', 'seller'], required: true },
    phone: { type: String, default: '' },
    allergies: { type: [String], default: [] },
    addresses: { type: [addressSchema], default: [] },
    business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business' },
  },
  {
    ...schemaOptions,
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        (ret as any).id = String(ret._id);
        delete ret._id;
        delete (ret as any).passwordHash;
        return ret;
      },
    },
  } as any
);

userSchema.methods.checkPassword = function checkPassword(password) {
  return bcrypt.compareSync(password, this.passwordHash);
};

userSchema.statics.hashPassword = function hashPassword(password) {
  return bcrypt.hashSync(password, 10);
};

export const User: any = mongoose.model('User', userSchema);
