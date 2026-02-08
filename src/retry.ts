/**
 * Retry with exponential backoff
 */

export interface RetryOptions {
  maxAttempts?: number;
  backoff?: 'linear' | 'exponential';
  baseDelay?: number;
  maxDelay?: number;
  onRetry?: (error: Error, attempt: number) => void;
}

const defaults: Required<Omit<RetryOptions, 'onRetry'>> = {
  maxAttempts: 3,
  backoff: 'exponential',
  baseDelay: 1000,
  maxDelay: 30000,
};

export async function retry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const opts = { ...defaults, ...options };
  let lastError: Error;

  for (let attempt = 1; attempt <= opts.maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      
      if (attempt === opts.maxAttempts) {
        throw lastError;
      }

      opts.onRetry?.(lastError, attempt);

      const delay = opts.backoff === 'exponential'
        ? Math.min(opts.baseDelay * Math.pow(2, attempt - 1), opts.maxDelay)
        : Math.min(opts.baseDelay * attempt, opts.maxDelay);

      await sleep(delay);
    }
  }

  throw lastError!;
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
