export const SENSITIVE_FIELDS = [
  'password',
  'token',
  'refreshToken',
  'secret',
  'apiKey',
  'authorization',
  'email',
];

function isCyclic(obj: any): boolean {
  const seenObjects = new WeakSet();

  function detect(obj: any): boolean {
    if (obj && typeof obj === 'object') {
      if (seenObjects.has(obj)) return true;
      seenObjects.add(obj);

      for (const key in obj) {
        if (
          Object.prototype.hasOwnProperty.call(obj, key) &&
          detect(obj[key])
        ) {
          return true;
        }
      }
    }
    return false;
  }

  return detect(obj);
}

export function sanitizeObject<T>(obj: T, seen = new WeakSet()): T {
  if (!obj || typeof obj !== 'object') {
    return obj;
  }

  if (seen.has(obj)) {
    return '[Circular Reference]' as any;
  }

  if (isCyclic(obj)) {
    if (obj.constructor && obj.constructor.name) {
      return `[Cyclic ${obj.constructor.name}]` as any;
    }
    return '[Cyclic Object]' as any;
  }

  seen.add(obj);

  if (obj instanceof Date) {
    return obj;
  }

  if (Array.isArray(obj)) {
    const result = obj.map((item) => sanitizeObject(item, seen)) as any;
    seen.delete(obj);
    return result;
  }

  const result: any = {};

  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      if (
        key === 'socket' ||
        key === 'res' ||
        key === '_readableState' ||
        key === '_writableState'
      ) {
        result[key] = `[${key} object]`;
        continue;
      }

      if (SENSITIVE_FIELDS.includes(key)) {
        result[key] = '***REDACTED***';
      } else {
        try {
          result[key] = sanitizeObject(obj[key], seen);
        } catch (error) {
          result[key] = `[Error sanitizing: ${error.message}]`;
        }
      }
    }
  }

  seen.delete(obj);
  return result;
}

export function sanitizeDto<T>(dto: T): T {
  return sanitizeObject(dto);
}
