export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

export function requireObjectId(value, label = 'id') {
  if (!/^[a-f\d]{24}$/i.test(value)) {
    throw new HttpError(400, `Invalid ${label}.`);
  }
  return value;
}

export function parseInteger(value, { name, min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    throw new HttpError(400, `${name} must be an integer.`);
  }
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) {
    throw new HttpError(400, `${name} must be between ${min} and ${max}.`);
  }
  return parsed;
}

export function roundToCents(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
