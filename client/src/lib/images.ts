import { API_BASE, api } from './api';

/** URL pública de una foto guardada. */
export const imageUrl = (id: string) => `${API_BASE}/api/images/${id}`;

const MAX_SIDE = 1200;
const MAX_INPUT = 15 * 1024 * 1024;

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No pudimos leer esa foto. Prueba con otra (JPG o PNG).'));
    };
    img.src = url;
  });
}

/**
 * Achica la foto en el teléfono antes de subirla: máximo 1200 px por lado y
 * WebP (o JPEG si el navegador no tiene WebP). Queda en ~100-200 KB.
 */
export async function compressImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Ese archivo no es una foto. Elige una imagen JPG o PNG.');
  }
  if (file.size > MAX_INPUT) {
    throw new Error('La foto pesa más de 15 MB. Elige una más liviana.');
  }
  const img = await loadImage(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Tu navegador no pudo preparar la foto.');
  context.drawImage(img, 0, 0, width, height);
  let data = canvas.toDataURL('image/webp', 0.8);
  if (!data.startsWith('data:image/webp')) data = canvas.toDataURL('image/jpeg', 0.82);
  // Si aún pesa mucho, bajamos un poco la calidad.
  if (data.length > 900 * 1024) data = canvas.toDataURL('image/jpeg', 0.65);
  return data;
}

/** Sube una foto ya achicada y devuelve su id. */
export async function uploadImage(dataUrl: string): Promise<string> {
  const result = await api('/images', { method: 'POST', body: { data: dataUrl } });
  return result.id;
}
