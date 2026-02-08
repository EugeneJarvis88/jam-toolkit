/**
 * Simple memoization with TTL (LRU-style)
 */

interface CacheEntry<T> {
  value: T;
  expires: number;
}

export function cache<T extends (...args: any[]) => any>(
  fn: T,
  ttlMs: number,
  maxSize: number = 100
): T {
  const store = new Map<string, CacheEntry<ReturnType<T>>>();

  function makeKey(args: any[]): string {
    return JSON.stringify(args);
  }

  function cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of store) {
      if (entry.expires < now) {
        store.delete(key);
      }
    }
    
    // LRU eviction if over maxSize
    if (store.size > maxSize) {
      const keysToDelete = Array.from(store.keys()).slice(0, store.size - maxSize);
      keysToDelete.forEach(k => store.delete(k));
    }
  }

  return ((...args: Parameters<T>): ReturnType<T> => {
    const key = makeKey(args);
    const now = Date.now();

    const cached = store.get(key);
    if (cached && cached.expires > now) {
      // Move to end (most recently used)
      store.delete(key);
      store.set(key, cached);
      return cached.value;
    }

    const result = fn(...args);
    
    // Handle promises
    if (result instanceof Promise) {
      return result.then((value: any) => {
        store.set(key, { value, expires: now + ttlMs });
        cleanup();
        return value;
      }) as ReturnType<T>;
    }

    store.set(key, { value: result, expires: now + ttlMs });
    cleanup();
    return result;
  }) as T;
}
