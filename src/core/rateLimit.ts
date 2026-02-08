/**
 * Rate limit options
 */
export interface RateLimitOptions {
  /** Requests per second (default: 1) */
  rps?: number;
  /** Maximum burst size for token bucket (default: rps) */
  burst?: number;
  /** Queue pending requests instead of rejecting (default: true) */
  queue?: boolean;
  /** Maximum queue size (default: 100) */
  maxQueue?: number;
}

interface QueueItem<T> {
  fn: () => Promise<T>;
  resolve: (value: T) => void;
  reject: (error: unknown) => void;
}

/**
 * Create a rate-limited version of an async function
 * 
 * Uses token bucket algorithm for smooth rate limiting.
 * 
 * @example
 * ```ts
 * const limitedFetch = rateLimit(fetch, 2); // 2 requests per second
 * await limitedFetch(url1);
 * await limitedFetch(url2);
 * ```
 */
export function rateLimit<T extends (...args: unknown[]) => Promise<unknown>>(
  fn: T,
  rpsOrOptions: number | RateLimitOptions = 1
): T {
  const options: Required<RateLimitOptions> = typeof rpsOrOptions === 'number'
    ? { rps: rpsOrOptions, burst: rpsOrOptions, queue: true, maxQueue: 100 }
    : { rps: 1, burst: rpsOrOptions.rps ?? 1, queue: true, maxQueue: 100, ...rpsOrOptions };
  
  const { rps, burst, queue: shouldQueue, maxQueue } = options;
  const intervalMs = 1000 / rps;
  
  let tokens = burst;
  let lastRefill = Date.now();
  let processing = false;
  const pendingQueue: QueueItem<unknown>[] = [];
  
  function refillTokens(): void {
    const now = Date.now();
    const elapsed = now - lastRefill;
    const newTokens = (elapsed / 1000) * rps;
    tokens = Math.min(burst, tokens + newTokens);
    lastRefill = now;
  }
  
  async function processQueue(): Promise<void> {
    if (processing || pendingQueue.length === 0) return;
    processing = true;
    
    while (pendingQueue.length > 0) {
      refillTokens();
      
      if (tokens >= 1) {
        tokens -= 1;
        const item = pendingQueue.shift()!;
        try {
          const result = await item.fn();
          item.resolve(result);
        } catch (error) {
          item.reject(error);
        }
      } else {
        // Wait for token refill
        const waitTime = Math.ceil((1 - tokens) * intervalMs);
        await new Promise(r => setTimeout(r, waitTime));
      }
    }
    
    processing = false;
  }
  
  return ((...args: Parameters<T>): Promise<ReturnType<T>> => {
    return new Promise((resolve, reject) => {
      const wrappedFn = () => fn(...args) as Promise<ReturnType<T>>;
      
      refillTokens();
      
      // If we have tokens available, execute immediately
      if (tokens >= 1) {
        tokens -= 1;
        wrappedFn().then(resolve).catch(reject);
        return;
      }
      
      // Queue or reject
      if (!shouldQueue) {
        reject(new Error('Rate limit exceeded'));
        return;
      }
      
      if (pendingQueue.length >= maxQueue) {
        reject(new Error('Rate limit queue full'));
        return;
      }
      
      pendingQueue.push({
        fn: wrappedFn,
        resolve: resolve as (value: unknown) => void,
        reject,
      });
      
      processQueue();
    });
  }) as T;
}
