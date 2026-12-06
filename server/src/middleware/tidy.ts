// Limpia los espacios de todo lo que escribe la persona antes de guardarlo:
// quita espacios al inicio y al final, junta espacios repetidos y deja como
// máximo una línea en blanco seguida en textos largos (notas, descripciones).
// Las contraseñas y las fotos (data) nunca se tocan.
const SKIP = /password|^data$/i;

export function tidyText(value: string) {
  return value
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t ]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function tidy(value: any, key = ''): any {
  if (SKIP.test(key)) return value;
  if (typeof value === 'string') return tidyText(value);
  if (Array.isArray(value)) return value.map((item) => tidy(item, key));
  if (value && typeof value === 'object') {
    const out: any = {};
    for (const [k, v] of Object.entries(value)) out[k] = tidy(v, k);
    return out;
  }
  return value;
}

export function tidyBody(req, _res, next) {
  if (req.body && typeof req.body === 'object') req.body = tidy(req.body);
  next();
}
