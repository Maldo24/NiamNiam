import { Router } from 'express';
import mongoose from 'mongoose';
import { Image } from '../models/Image.js';
import { asyncHandler, requireAuth, requireRole } from '../middleware/auth.js';
import { rateLimit } from '../middleware/security.js';

const uploadLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 40,
  message: 'Subiste muchas fotos seguidas. Espera un rato y vuelve a intentarlo.',
});

const router = Router();
const TYPES = ['image/webp', 'image/jpeg', 'image/png'];
const MAX_BYTES = 700 * 1024;

/** POST /api/images — sube una foto ya achicada (data URL en base64). */
router.post(
  '/',
  uploadLimit,
  requireAuth,
  requireRole('seller'),
  asyncHandler(async (req, res) => {
    const match = /^data:(image\/[a-z]+);base64,([A-Za-z0-9+/=]+)$/.exec(String(req.body?.data || ''));
    if (!match || !TYPES.includes(match[1])) {
      return res.status(400).json({ error: 'Sube una foto en formato JPG, PNG o WebP.' });
    }
    const data = Buffer.from(match[2], 'base64');
    if (data.length > MAX_BYTES) {
      return res.status(413).json({ error: 'La foto es muy pesada. Prueba con otra.' });
    }
    const image = await Image.create({ owner: req.user._id, type: match[1], size: data.length, data });
    res.status(201).json({ id: String(image._id) });
  })
);

/** GET /api/images/:id — la foto, con caché larga (nunca cambia). */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Foto no encontrada.' });
    }
    const image = await Image.findById(req.params.id).select('type data');
    if (!image) return res.status(404).json({ error: 'Foto no encontrada.' });
    res.set('Content-Type', image.type);
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    res.send(image.data);
  })
);

export default router;

/** Borra una foto si pertenece a ese usuario (al reemplazarla o quitarla). */
export async function releaseImage(id: unknown, ownerId: unknown) {
  if (!id || !mongoose.Types.ObjectId.isValid(String(id))) return;
  await Image.deleteOne({ _id: id, owner: ownerId });
}

export const cleanImageId = (value: unknown) =>
  value && mongoose.Types.ObjectId.isValid(String(value)) ? String(value) : '';
