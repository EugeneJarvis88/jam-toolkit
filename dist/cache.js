"use strict";
/**
 * Simple memoization with TTL (LRU-style)
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.cache = cache;
function cache(fn, ttlMs, maxSize = 100) {
    const store = new Map();
    function makeKey(args) {
        return JSON.stringify(args);
    }
    function cleanup() {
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
    return ((...args) => {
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
            return result.then((value) => {
                store.set(key, { value, expires: now + ttlMs });
                cleanup();
                return value;
            });
        }
        store.set(key, { value: result, expires: now + ttlMs });
        cleanup();
        return result;
    });
}
