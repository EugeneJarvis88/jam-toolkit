/**
 * Normalize API responses from various agent platforms
 */

export interface NormalizedResponse<T = unknown> {
  success: boolean;
  data: T | null;
  error: string | null;
  meta: {
    requestId?: string;
    timestamp: string;
    latencyMs?: number;
    rateLimit?: {
      remaining: number;
      limit: number;
      reset: number;
    };
  };
  raw: unknown;
}

export function parseAgentResponse<T = unknown>(
  response: unknown,
  options: {
    dataPath?: string;
    errorPath?: string;
    successPath?: string;
  } = {}
): NormalizedResponse<T> {
  const startTime = Date.now();
  
  const result: NormalizedResponse<T> = {
    success: false,
    data: null,
    error: null,
    meta: {
      timestamp: new Date().toISOString(),
    },
    raw: response,
  };

  // Handle null/undefined
  if (response == null) {
    result.error = 'Empty response';
    return result;
  }

  // Handle string responses
  if (typeof response === 'string') {
    try {
      response = JSON.parse(response);
    } catch {
      result.data = response as any;
      result.success = true;
      return result;
    }
  }

  // Handle error instances
  if (response instanceof Error) {
    result.error = response.message;
    return result;
  }

  // Handle object responses
  if (typeof response === 'object') {
    const obj = response as Record<string, unknown>;

    // Extract success status
    if (options.successPath) {
      result.success = !!getPath(obj, options.successPath);
    } else {
      result.success = 
        obj.success === true ||
        obj.ok === true ||
        obj.status === 'success' ||
        obj.status === 'ok' ||
        (obj.error == null && obj.errors == null);
    }

    // Extract data
    if (options.dataPath) {
      result.data = getPath(obj, options.dataPath) as T;
    } else {
      result.data = (obj.data ?? obj.result ?? obj.body ?? obj) as T;
    }

    // Extract error
    if (options.errorPath) {
      const err = getPath(obj, options.errorPath);
      if (err) result.error = String(err);
    } else {
      const err = obj.error ?? obj.message ?? obj.errors;
      if (err && !result.success) {
        result.error = typeof err === 'string' 
          ? err 
          : JSON.stringify(err);
      }
    }

    // Extract metadata
    if (obj.requestId || obj.request_id) {
      result.meta.requestId = String(obj.requestId ?? obj.request_id);
    }
    
    if (obj.rateLimit || obj.rate_limit) {
      const rl = (obj.rateLimit ?? obj.rate_limit) as Record<string, number>;
      result.meta.rateLimit = {
        remaining: rl.remaining ?? rl.x_remaining ?? 0,
        limit: rl.limit ?? rl.x_limit ?? 0,
        reset: rl.reset ?? rl.x_reset ?? 0,
      };
    }
  }

  result.meta.latencyMs = Date.now() - startTime;
  return result;
}

function getPath(obj: Record<string, unknown>, path: string): unknown {
  const parts = path.split('.');
  let current: unknown = obj;
  
  for (const part of parts) {
    if (current == null || typeof current !== 'object') {
      return undefined;
    }
    current = (current as Record<string, unknown>)[part];
  }
  
  return current;
}
