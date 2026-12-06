/**
 * Security guards and sanitization helpers for untrusted trace inputs.
 * Enforces byte-size, event-count, and JSON nesting-depth caps, strips
 * prototype-pollution keys, and redacts sensitive keys for safe export.
 */

export const MAX_TRACE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_EVENTS_COUNT = 50_000;
export const MAX_JSON_DEPTH = 64;

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const SENSITIVE_KEY_EXACT = new Set([
  'apikey',
  'api_key',
  'api-key',
  'token',
  'access_token',
  'accesstoken',
  'refresh_token',
  'refreshtoken',
  'id_token',
  'idtoken',
  'auth_token',
  'authtoken',
  'bearer_token',
  'bearertoken',
  'authorization',
  'password',
  'passwd',
  'secret',
  'client_secret',
  'clientsecret',
  'api_secret',
  'apisecret',
  'bearer',
]);

export type ByteSizeCheckResult = { ok: true } | { ok: false; error: string };

/**
 * Checks whether a string or File fits within MAX_TRACE_BYTES (10 MB).
 */
export function checkByteSize(input: string | File): ByteSizeCheckResult {
  const byteLength =
    typeof input === 'string'
      ? new TextEncoder().encode(input).byteLength
      : input.size;

  if (byteLength > MAX_TRACE_BYTES) {
    const sizeMb = (byteLength / (1024 * 1024)).toFixed(2);
    const maxMb = (MAX_TRACE_BYTES / (1024 * 1024)).toFixed(0);
    return {
      ok: false,
      error: `Trace input (${sizeMb} MB) exceeds the maximum allowed size of ${maxMb} MB.`,
    };
  }

  return { ok: true };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Recursively strips `__proto__`, `constructor`, and `prototype` keys using
 * null-prototype objects and enforces `maxDepth`. Throws an Error if depth is exceeded.
 */
export function sanitizeJsonValue(
  value: unknown,
  maxDepth: number = MAX_JSON_DEPTH
): unknown {
  function walk(node: unknown, depth: number): unknown {
    if (depth > maxDepth) {
      throw new Error(
        `JSON nesting depth exceeds the maximum allowed limit of ${maxDepth} levels.`
      );
    }

    if (
      node === null ||
      typeof node === 'string' ||
      typeof node === 'number' ||
      typeof node === 'boolean' ||
      typeof node === 'undefined'
    ) {
      return node;
    }

    if (Array.isArray(node)) {
      return node.map((item) => walk(item, depth + 1));
    }

    if (isPlainObject(node)) {
      const safeObj = Object.create(null) as Record<string, unknown>;
      for (const key of Object.keys(node)) {
        if (DANGEROUS_KEYS.has(key)) {
          continue;
        }
        safeObj[key] = walk(node[key], depth + 1);
      }
      return safeObj;
    }

    return String(node);
  }

  return walk(value, 0);
}

function isSensitiveKey(key: string): boolean {
  const normalized = key.trim().toLowerCase();
  return SENSITIVE_KEY_EXACT.has(normalized);
}

/**
 * Recursively masks common secret keys (apiKey, api_key, token, authorization,
 * password, secret, bearer, etc.) with `"[REDACTED]"` for safe diagnostic export.
 */
export function redactSensitiveKeys(value: unknown): unknown {
  function walk(node: unknown): unknown {
    if (
      node === null ||
      typeof node === 'string' ||
      typeof node === 'number' ||
      typeof node === 'boolean' ||
      typeof node === 'undefined'
    ) {
      return node;
    }

    if (Array.isArray(node)) {
      return node.map((item) => walk(item));
    }

    if (isPlainObject(node)) {
      const redactedObj = Object.create(null) as Record<string, unknown>;
      for (const key of Object.keys(node)) {
        if (DANGEROUS_KEYS.has(key)) {
          continue;
        }
        if (isSensitiveKey(key)) {
          redactedObj[key] = '[REDACTED]';
        } else {
          redactedObj[key] = walk(node[key]);
        }
      }
      return redactedObj;
    }

    return node;
  }

  return walk(value);
}
