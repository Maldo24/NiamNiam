export function slugify(value) {
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export async function uniqueSlug(model, base, currentId = null) {
  const root = slugify(base) || 'negocio';
  let candidate = root;
  let i = 1;
  for (;;) {
    const found = await model.findOne({ slug: candidate });
    if (!found || String(found._id) === String(currentId)) return candidate;
    i += 1;
    candidate = `${root}-${i}`;
  }
}

export const cleanPhone = (value) =>
  String(value || '').replace(/\D/g, '').slice(0, 8);
