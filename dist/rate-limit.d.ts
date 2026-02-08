/**
 * Rate limit function calls using token bucket algorithm
 */
export declare function rateLimit<T extends (...args: any[]) => Promise<any>>(fn: T, rps: number): T;
