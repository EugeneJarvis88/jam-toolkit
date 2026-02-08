"use strict";
/**
 * Rate limit function calls using token bucket algorithm
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.rateLimit = rateLimit;
function rateLimit(fn, rps) {
    const minInterval = 1000 / rps;
    let lastCall = 0;
    const queue = [];
    let processing = false;
    async function processQueue() {
        if (processing || queue.length === 0)
            return;
        processing = true;
        while (queue.length > 0) {
            const now = Date.now();
            const elapsed = now - lastCall;
            if (elapsed < minInterval) {
                await sleep(minInterval - elapsed);
            }
            const item = queue.shift();
            lastCall = Date.now();
            try {
                const result = await fn(...item.args);
                item.resolve(result);
            }
            catch (error) {
                item.reject(error instanceof Error ? error : new Error(String(error)));
            }
        }
        processing = false;
    }
    return ((...args) => {
        return new Promise((resolve, reject) => {
            queue.push({ args, resolve: resolve, reject });
            processQueue();
        });
    });
}
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}
