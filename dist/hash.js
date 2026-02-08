"use strict";
/**
 * Secure API key hashing using SHA-256
 * Works in both Node.js and browsers
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.hashApiKey = hashApiKey;
async function hashApiKey(key, options = {}) {
    const algorithm = options.algorithm ?? 'SHA-256';
    const salt = options.salt ?? '';
    const encoding = options.encoding ?? 'hex';
    const data = salt + key;
    // Use Web Crypto API (works in browsers and Node.js 15+)
    if (typeof crypto !== 'undefined' && crypto.subtle) {
        const encoder = new TextEncoder();
        const hashBuffer = await crypto.subtle.digest(algorithm, encoder.encode(data));
        return bufferToString(hashBuffer, encoding);
    }
    // Fallback for older Node.js
    if (typeof require !== 'undefined') {
        try {
            const cryptoModule = require('crypto');
            const hash = cryptoModule.createHash(algorithm.toLowerCase().replace('-', ''));
            hash.update(data);
            return hash.digest(encoding);
        }
        catch {
            // Continue to error
        }
    }
    throw new Error('No crypto implementation available');
}
function bufferToString(buffer, encoding) {
    const bytes = new Uint8Array(buffer);
    if (encoding === 'hex') {
        return Array.from(bytes)
            .map(b => b.toString(16).padStart(2, '0'))
            .join('');
    }
    // Base64
    if (typeof btoa !== 'undefined') {
        return btoa(String.fromCharCode(...bytes));
    }
    // Node.js Buffer fallback
    if (typeof Buffer !== 'undefined') {
        return Buffer.from(bytes).toString('base64');
    }
    throw new Error('Cannot encode to base64');
}
