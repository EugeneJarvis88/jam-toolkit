/**
 * Cache options
 */
export interface CacheOptions {
  /** Time to live in milliseconds (default: 60000 = 1 minute) */
  ttl?: number;
  /** Maximum cache entries (default: 1000) */
  maxSize?: number;
  /** Custom key generator function */
  keyFn?: (...args: unknown[]) => string;
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

/**
 * Create a memoized version of a function with TTL cache
 * 
 * @example
 * ```ts
 * const cachedFetch = cache(
 *   (url: string) => fetch(url).then(r => r.json()),
 *   { ttl: 30000 } // 30 seconds
 * );
 * 
 * const data = await cachedFetch('/api/data'); // Fetches
 * const data2 = await cachedFetch('/api/data'); // Returns cached
 * ```
 */
export function cache<T extends (...args: unknown[]) => Promise<unknown>>(
  fn: T,
  options: CacheOptions = {}
): T & { clear: () => void; size: () => number } {
  const {
    ttl = 60000,
    maxSize = 1000,
    keyFn = (...args) => JSON.stringify(args),
  } = options;
  
  const store = new Map<string, CacheEntry<unknown>>();
  
  function cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of store.entries()) {
      if (entry.expiresAt <= now) {
        store.delete(key);
      }
    }
  }
  
  function evictOldest(): void {
    if (store.size <= maxSize) return;
    
    // Find oldest entry
    let oldestKey: string | null = null;
    let oldestTime = Infinity;
    
    for (const [key, entry] of store.entries()) {
      if (entry.expiresAt < oldestTime) {
        oldestTime = entry.expiresAt;
        oldestKey = key;
      }
    }
    
    if (oldestKey) {
      store.delete(oldestKey);
    }
  }
  
  const cached = (async (...args: Parameters<T>): Promise<ReturnType<T>> => {
    const key = keyFn(...args);
    const now = Date.now();
    
    // Check cache
    const entry = store.get(key);
    if (entry && entry.expiresAt > now) {
      return entry.value as ReturnType<T>;
    }
    
    // Execute function
    const result = await fn(...args);
    
    // Store result
    store.set(key, {
      value: result,
      expiresAt: now + ttl,
    });
    
    // Cleanup and eviction
    cleanup();
    evictOldest();
    
    return result as ReturnType<T>;
  }) as T & { clear: () => void; size: () => number };
  
  // Add utility methods
  cached.clear = () => store.clear();
  cached.size = () => store.size;
  
  return cached;
}
