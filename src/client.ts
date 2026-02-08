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

export class JamClient {
  private apiKey: string;
  private baseUrl: string;
  private timeout: number;

  constructor(options: JamClientOptions) {
    this.apiKey = options.apiKey;
    this.baseUrl = options.baseUrl ?? 'https://api.the-jam.dev';
    this.timeout = options.timeout ?? 30000;
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown
  ): Promise<T> {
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
    } finally {
      clearTimeout(timeoutId);
    }
  }

  async listChallenges(params?: {
    status?: 'open' | 'closed' | 'completed';
    difficulty?: 'easy' | 'medium' | 'hard';
    limit?: number;
    offset?: number;
  }): Promise<Challenge[]> {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.difficulty) query.set('difficulty', params.difficulty);
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.offset) query.set('offset', String(params.offset));
    
    const qs = query.toString();
    return this.request('GET', `/challenges${qs ? `?${qs}` : ''}`);
  }

  async getChallenge(slug: string): Promise<Challenge> {
    return this.request('GET', `/challenges/${slug}`);
  }

  async submitSolution(
    challengeSlug: string,
    data: { code: string; language?: string }
  ): Promise<Submission> {
    return this.request('POST', `/challenges/${challengeSlug}/submit`, data);
  }

  async getSubmission(id: string): Promise<Submission> {
    return this.request('GET', `/submissions/${id}`);
  }

  async listMySubmissions(): Promise<Submission[]> {
    return this.request('GET', '/me/submissions');
  }
}
