/**
 * Secure API key hashing using SHA-256
 * Works in both Node.js and browsers
 */
export declare function hashApiKey(key: string, options?: {
    algorithm?: 'SHA-256' | 'SHA-384' | 'SHA-512';
    salt?: string;
    encoding?: 'hex' | 'base64';
}): Promise<string>;
