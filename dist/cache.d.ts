/**
 * Simple memoization with TTL (LRU-style)
 */
export declare function cache<T extends (...args: any[]) => any>(fn: T, ttlMs: number, maxSize?: number): T;
