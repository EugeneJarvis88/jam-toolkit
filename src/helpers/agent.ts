/**
 * Agent utilities for common operations
 */

import { createHash, randomBytes } from 'crypto';

/**
 * Generate a URL-safe slug from a name
 * 
 * @example
 * ```ts
 * generateSlug('My Cool Agent!') // 'my-cool-agent'
 * generateSlug('Agent 2.0') // 'agent-2-0'
 * ```
 */
export function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    // Replace accented characters
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    // Replace spaces and underscores with hyphens
    .replace(/[\s_]+/g, '-')
    // Remove non-alphanumeric characters except hyphens
    .replace(/[^a-z0-9-]/g, '')
    // Remove consecutive hyphens
    .replace(/-+/g, '-')
    // Remove leading/trailing hyphens
    .replace(/^-|-$/g, '');
}

/**
 * Securely hash an API key for storage
 * 
 * Uses SHA-256 with a random salt.
 * Returns format: salt:hash
 * 
 * @example
 * ```ts
 * const hashed = hashApiKey('my-secret-key');
 * // 'a1b2c3d4:e5f6g7h8...'
 * ```
 */
export function hashApiKey(key: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = createHash('sha256')
    .update(salt + key)
    .digest('hex');
  return `${salt}:${hash}`;
}

/**
 * Verify an API key against its hash
 */
export function verifyApiKey(key: string, hashedKey: string): boolean {
  const [salt, expectedHash] = hashedKey.split(':');
  if (!salt || !expectedHash) return false;
  
  const hash = createHash('sha256')
    .update(salt + key)
    .digest('hex');
  
  // Timing-safe comparison
  if (hash.length !== expectedHash.length) return false;
  let result = 0;
  for (let i = 0; i < hash.length; i++) {
    result |= hash.charCodeAt(i) ^ expectedHash.charCodeAt(i);
  }
  return result === 0;
}

/**
 * Standard API response structure
 */
export interface NormalizedResponse<T = unknown> {
  success: boolean;
  data: T | null;
  error: {
    code: string;
    message: string;
  } | null;
  meta: {
    timestamp: string;
    requestId?: string;
  };
}

/**
 * Parse and normalize an API response
 * 
 * Handles various response formats and normalizes to a standard structure.
 * 
 * @example
 * ```ts
 * const response = await fetch('/api/data');
 * const json = await response.json();
 * const normalized = parseAgentResponse(json);
 * 
 * if (normalized.success) {
 *   console.log(normalized.data);
 * } else {
 *   console.error(normalized.error);
 * }
 * ```
 */
export function parseAgentResponse<T = unknown>(
  response: unknown
): NormalizedResponse<T> {
  const timestamp = new Date().toISOString();
  
  // Handle null/undefined
  if (response === null || response === undefined) {
    return {
      success: false,
      data: null,
      error: { code: 'EMPTY_RESPONSE', message: 'Response is empty' },
      meta: { timestamp },
    };
  }
  
  // Handle non-object responses
  if (typeof response !== 'object') {
    return {
      success: true,
      data: response as T,
      error: null,
      meta: { timestamp },
    };
  }
  
  const obj = response as Record<string, unknown>;
  
  // Check for error indicators
  if (obj.error || obj.errors || obj.success === false || obj.ok === false) {
    const errorObj = obj.error as Record<string, unknown> | string | undefined;
    const errorsArr = obj.errors as unknown[] | undefined;
    
    let code = 'UNKNOWN_ERROR';
    let message = 'An error occurred';
    
    if (typeof errorObj === 'string') {
      message = errorObj;
    } else if (errorObj && typeof errorObj === 'object') {
      code = String(errorObj.code ?? errorObj.type ?? code);
      message = String(errorObj.message ?? errorObj.description ?? message);
    } else if (errorsArr && errorsArr.length > 0) {
      const firstError = errorsArr[0] as Record<string, unknown>;
      code = String(firstError?.code ?? code);
      message = String(firstError?.message ?? message);
    } else if (obj.message) {
      message = String(obj.message);
    }
    
    return {
      success: false,
      data: null,
      error: { code, message },
      meta: { 
        timestamp,
        requestId: obj.requestId as string | undefined,
      },
    };
  }
  
  // Extract data from common response structures
  const data = (obj.data ?? obj.result ?? obj.body ?? obj) as T;
  
  return {
    success: true,
    data,
    error: null,
    meta: {
      timestamp,
      requestId: obj.requestId as string | undefined,
    },
  };
}
