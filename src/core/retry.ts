/**
 * Retry options for exponential backoff
 */
export interface RetryOptions {
  /** Maximum number of retry attempts (default: 3) */
  maxAttempts?: number;
  /** Backoff strategy: 'exponential' | 'linear' | 'constant' (default: 'exponential') */
  backoff?: 'exponential' | 'linear' | 'constant';
  /** Initial delay in ms (default: 1000) */
  initialDelay?: number;
  /** Maximum delay in ms (default: 30000) */
  maxDelay?: number;
  /** Multiplier for exponential backoff (default: 2) */
  multiplier?: number;
  /** Jitter factor 0-1 to randomize delays (default: 0.1) */
  jitter?: number;
  /** Function to determine if error is retryable */
  retryIf?: (error: unknown) => boolean;
  /** Callback on each retry attempt */
  onRetry?: (error: unknown, attempt: number) => void;
}

/**
 * Default retry options
 */
const defaultOptions: Required<RetryOptions> = {
  maxAttempts: 3,
  backoff: 'exponential',
  initialDelay: 1000,
  maxDelay: 30000,
  multiplier: 2,
  jitter: 0.1,
  retryIf: () => true,
  onRetry: () => {},
};

/**
 * Calculate delay for current attempt
 */
function calculateDelay(attempt: number, options: Required<RetryOptions>): number {
  let delay: number;
  
  switch (options.backoff) {
    case 'exponential':
      delay = options.initialDelay * Math.pow(options.multiplier, attempt - 1);
      break;
    case 'linear':
      delay = options.initialDelay * attempt;
      break;
    case 'constant':
    default:
      delay = options.initialDelay;
  }
  
  // Apply max delay cap
  delay = Math.min(delay, options.maxDelay);
  
  // Apply jitter
  if (options.jitter > 0) {
    const jitterAmount = delay * options.jitter;
    delay += Math.random() * jitterAmount * 2 - jitterAmount;
  }
  
  return Math.max(0, Math.floor(delay));
}

/**
 * Sleep for specified milliseconds
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Retry a function with exponential backoff
 * 
 * @example
 * ```ts
 * const result = await retry(
 *   () => fetchData(),
 *   { maxAttempts: 3, backoff: 'exponential' }
 * );
 * ```
 */
export async function retry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const opts = { ...defaultOptions, ...options };
  let lastError: unknown;
  
  for (let attempt = 1; attempt <= opts.maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      // Check if we should retry
      if (attempt >= opts.maxAttempts || !opts.retryIf(error)) {
        throw error;
      }
      
      // Call onRetry callback
      opts.onRetry(error, attempt);
      
      // Wait before next attempt
      const delay = calculateDelay(attempt, opts);
      await sleep(delay);
    }
  }
  
  throw lastError;
}
