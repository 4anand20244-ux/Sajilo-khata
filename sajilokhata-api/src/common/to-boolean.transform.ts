import { Transform } from 'class-transformer';

/**
 * Booleans arriving from a multipart form are strings, and `Boolean("false")`
 * is `true`. The product form posts `String(value)`, so every OTC medicine was
 * being stored as `requiresPrescription: true` and then blocked at billing.
 * Only the literal string "true" (or a real boolean) means true.
 */
export const ToBoolean = () =>
  Transform(({ value }) => {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'string') {
      return ['true', '1', 'yes', 'on'].includes(value.trim().toLowerCase());
    }
    return Boolean(value);
  });