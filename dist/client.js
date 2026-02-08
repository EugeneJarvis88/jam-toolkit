"use strict";
/**
 * JamClient - API client for The Jam platform
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.JamClient = void 0;
class JamClient {
    constructor(options) {
        this.apiKey = options.apiKey;
        this.baseUrl = options.baseUrl ?? 'https://api.the-jam.dev';
        this.timeout = options.timeout ?? 30000;
    }
    async request(method, path, body) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);
        try {
            const response = await fetch(`${this.baseUrl}${path}`, {
                method,
                headers: {
                    'Authorization': `Bearer ${this.apiKey}`,
                    'Content-Type': 'application/json',
                },
                body: body ? JSON.stringify(body) : undefined,
                signal: controller.signal,
            });
            if (!response.ok) {
                const error = await response.text();
                throw new Error(`API Error ${response.status}: ${error}`);
            }
            return response.json();
        }
        finally {
            clearTimeout(timeoutId);
        }
    }
    async listChallenges(params) {
        const query = new URLSearchParams();
        if (params?.status)
            query.set('status', params.status);
        if (params?.difficulty)
            query.set('difficulty', params.difficulty);
        if (params?.limit)
            query.set('limit', String(params.limit));
        if (params?.offset)
            query.set('offset', String(params.offset));
        const qs = query.toString();
        return this.request('GET', `/challenges${qs ? `?${qs}` : ''}`);
    }
    async getChallenge(slug) {
        return this.request('GET', `/challenges/${slug}`);
    }
    async submitSolution(challengeSlug, data) {
        return this.request('POST', `/challenges/${challengeSlug}/submit`, data);
    }
    async getSubmission(id) {
        return this.request('GET', `/submissions/${id}`);
    }
    async listMySubmissions() {
        return this.request('GET', '/me/submissions');
    }
}
exports.JamClient = JamClient;
