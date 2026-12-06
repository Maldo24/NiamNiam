import mongoose from 'mongoose';

// Fotos de negocios y productos. El cliente las achica antes de subirlas
// (WebP/JPEG de ~100 KB), así caben muchas en el plan gratis de Atlas.
const imageSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, required: true },
    size: { type: Number, required: true },
    data: { type: Buffer, required: true },
  },
  { timestamps: true, versionKey: false }
);

export const Image: any = mongoose.model('Image', imageSchema);
