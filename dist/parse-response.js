"use strict";
/**
 * Normalize API responses from various agent platforms
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseAgentResponse = parseAgentResponse;
function parseAgentResponse(response, options = {}) {
    const startTime = Date.now();
    const result = {
        success: false,
        data: null,
        error: null,
        meta: {
            timestamp: new Date().toISOString(),
        },
        raw: response,
    };
    // Handle null/undefined
    if (response == null) {
        result.error = 'Empty response';
        return result;
    }
    // Handle string responses
    if (typeof response === 'string') {
        try {
            response = JSON.parse(response);
        }
        catch {
            result.data = response;
            result.success = true;
            return result;
        }
    }
    // Handle error instances
    if (response instanceof Error) {
        result.error = response.message;
        return result;
    }
    // Handle object responses
    if (typeof response === 'object') {
        const obj = response;
        // Extract success status
        if (options.successPath) {
            result.success = !!getPath(obj, options.successPath);
        }
        else {
            result.success =
                obj.success === true ||
                    obj.ok === true ||
                    obj.status === 'success' ||
                    obj.status === 'ok' ||
                    (obj.error == null && obj.errors == null);
        }
        // Extract data
        if (options.dataPath) {
            result.data = getPath(obj, options.dataPath);
        }
        else {
            result.data = (obj.data ?? obj.result ?? obj.body ?? obj);
        }
        // Extract error
        if (options.errorPath) {
            const err = getPath(obj, options.errorPath);
            if (err)
                result.error = String(err);
        }
        else {
            const err = obj.error ?? obj.message ?? obj.errors;
            if (err && !result.success) {
                result.error = typeof err === 'string'
                    ? err
                    : JSON.stringify(err);
            }
        }
        // Extract metadata
        if (obj.requestId || obj.request_id) {
            result.meta.requestId = String(obj.requestId ?? obj.request_id);
        }
        if (obj.rateLimit || obj.rate_limit) {
            const rl = (obj.rateLimit ?? obj.rate_limit);
            result.meta.rateLimit = {
                remaining: rl.remaining ?? rl.x_remaining ?? 0,
                limit: rl.limit ?? rl.x_limit ?? 0,
                reset: rl.reset ?? rl.x_reset ?? 0,
            };
        }
    }
    result.meta.latencyMs = Date.now() - startTime;
    return result;
}
function getPath(obj, path) {
    const parts = path.split('.');
    let current = obj;
    for (const part of parts) {
        if (current == null || typeof current !== 'object') {
            return undefined;
        }
        current = current[part];
    }
    return current;
}
