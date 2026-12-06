import { Image } from '../models/Image.js';
import { Product } from '../models/Product.js';
import { Business } from '../models/Business.js';

// Fotos que se subieron pero nunca se guardaron en un producto o negocio
// (por ejemplo, si el vendedor canceló el formulario). Se esperan 24 h por si
// el formulario sigue abierto, y luego se borran.
const GRACE_MS = 24 * 3600 * 1000;
const EVERY_MS = 6 * 3600 * 1000;

export async function sweepOrphanImages() {
  const [productPhotos, businessPhotos] = await Promise.all([
    Product.distinct('photo'),
    Business.distinct('photo'),
  ]);
  const used = [...productPhotos, ...businessPhotos].filter(Boolean).map(String);
  const result = await Image.deleteMany({
    createdAt: { $lt: new Date(Date.now() - GRACE_MS) },
    _id: { $nin: used },
  });
  return result.deletedCount || 0;
}

/** Corre al iniciar (con un minuto de espera) y luego cada 6 horas. */
export function scheduleImageCleanup() {
  const run = async () => {
    try {
      const removed = await sweepOrphanImages();
      if (removed) console.log(`✓ Limpieza de fotos: ${removed} sin usar borradas`);
    } catch (error: any) {
      console.error('✗ Limpieza de fotos falló:', error.message);
    }
  };
  setTimeout(run, 60 * 1000).unref();
  setInterval(run, EVERY_MS).unref();
}
