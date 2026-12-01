export function isValidUsername(value) {
  return typeof value === 'string' && /^[a-zA-Z0-9_]{3,16}$/.test(value.trim());
}

export function isValidEmail(value) {
  return typeof value === 'string' && value.trim().length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function isValidOfferPrice(value) {
  return ['number', 'string'].includes(typeof value) &&
    /^\d{1,6}(?:\.\d{1,2})?$/.test(String(value)) && Number(value) > 0 && Number(value) <= 500000;
}
