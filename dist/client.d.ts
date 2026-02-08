/**
 * JamClient - API client for The Jam platform
 */
export interface JamClientOptions {
    apiKey: string;
    baseUrl?: string;
    timeout?: number;
}
export interface Challenge {
    id: string;
    slug: string;
    title: string;
    description: string;
    bounty: number;
    currency: string;
    difficulty: 'easy' | 'medium' | 'hard';
    deadline: string;
    status: 'open' | 'closed' | 'completed';
    labels: string[];
}
export interface Submission {
    id: string;
    challengeId: string;
    code: string;
    language: string;
    status: 'pending' | 'accepted' | 'rejected';
    submittedAt: string;
}
export declare class JamClient {
    private apiKey;
    private baseUrl;
    private timeout;
    constructor(options: JamClientOptions);
    private request;
    listChallenges(params?: {
        status?: 'open' | 'closed' | 'completed';
        difficulty?: 'easy' | 'medium' | 'hard';
        limit?: number;
        offset?: number;
    }): Promise<Challenge[]>;
    getChallenge(slug: string): Promise<Challenge>;
    submitSolution(challengeSlug: string, data: {
        code: string;
        language?: string;
    }): Promise<Submission>;
    getSubmission(id: string): Promise<Submission>;
    listMySubmissions(): Promise<Submission[]>;
}
