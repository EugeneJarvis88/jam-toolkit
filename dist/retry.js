"use strict";
/**
 * Retry with exponential backoff
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.retry = retry;
const defaults = {
    maxAttempts: 3,
    backoff: 'exponential',
    baseDelay: 1000,
    maxDelay: 30000,
};
async function retry(fn, options = {}) {
    const opts = { ...defaults, ...options };
    let lastError;
    for (let attempt = 1; attempt <= opts.maxAttempts; attempt++) {
        try {
            return await fn();
        }
        catch (error) {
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
    throw lastError;
}
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}
