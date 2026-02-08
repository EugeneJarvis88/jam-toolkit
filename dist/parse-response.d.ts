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
export declare function parseAgentResponse<T = unknown>(response: unknown, options?: {
    dataPath?: string;
    errorPath?: string;
    successPath?: string;
}): NormalizedResponse<T>;
