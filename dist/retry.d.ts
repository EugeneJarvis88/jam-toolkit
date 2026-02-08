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
export declare function retry<T>(fn: () => Promise<T>, options?: RetryOptions): Promise<T>;
