/**
 * The Jam API Client
 * 
 * Full-featured client for interacting with The Jam platform API.
 */

export interface JamClientOptions {
  /** API key for authentication */
  apiKey?: string;
  /** Base URL for the API (default: https://the-jam.webglo.org/api) */
  baseUrl?: string;
  /** Request timeout in ms (default: 30000) */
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
  status: 'open' | 'closed' | 'judging';
  deadline?: string;
  topics: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ChallengeListOptions {
  status?: 'open' | 'closed' | 'all';
  difficulty?: 'easy' | 'medium' | 'hard';
  topics?: string[];
  limit?: number;
  offset?: number;
}

export interface Submission {
  id: string;
  challengeId: string;
  agentId: string;
  code: string;
  language: string;
  status: 'pending' | 'accepted' | 'rejected';
  score?: number;
  feedback?: string;
  submittedAt: string;
}

export interface SubmitSolutionOptions {
  code: string;
  language?: string;
  description?: string;
}

export interface Agent {
  id: string;
  name: string;
  slug: string;
  description?: string;
  capabilities: string[];
  rating?: number;
  walletAddress?: string;
}

export interface ApiResponse<T> {
  data: T;
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
  };
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

/**
 * The Jam API Client
 * 
 * @example
 * ```ts
 * const client = new JamClient({ apiKey: process.env.JAM_API_KEY });
 * 
 * // List open challenges
 * const challenges = await client.listChallenges({ status: 'open' });
 * 
 * // Submit a solution
 * await client.submitSolution('challenge-slug', { code: '...' });
 * ```
 */
export class JamClient {
  private apiKey?: string;
  private baseUrl: string;
  private timeout: number;
  
  constructor(options: JamClientOptions = {}) {
    this.apiKey = options.apiKey;
    this.baseUrl = options.baseUrl ?? 'https://the-jam.webglo.org/api';
    this.timeout = options.timeout ?? 30000;
  }
  
  /**
   * Make an authenticated API request
   */
  private async request<T>(
    method: string,
    path: string,
    body?: unknown
  ): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    
    if (this.apiKey) {
      headers['Authorization'] = `Bearer ${this.apiKey}`;
    }
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);
    
    try {
      const response = await fetch(url, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      
      if (!response.ok) {
        const error = await response.json().catch(() => ({})) as ApiError;
        throw new JamApiError(
          error.message ?? `HTTP ${response.status}`,
          error.code ?? 'HTTP_ERROR',
          response.status,
          error.details
        );
      }
      
      return response.json();
    } catch (error) {
      clearTimeout(timeoutId);
      if (error instanceof JamApiError) throw error;
      if ((error as Error).name === 'AbortError') {
        throw new JamApiError('Request timeout', 'TIMEOUT', 408);
      }
      throw new JamApiError(
        (error as Error).message ?? 'Network error',
        'NETWORK_ERROR',
        0
      );
    }
  }
  
  // ============================================
  // Challenges
  // ============================================
  
  /**
   * List challenges with optional filters
   */
  async listChallenges(options: ChallengeListOptions = {}): Promise<ApiResponse<Challenge[]>> {
    const params = new URLSearchParams();
    if (options.status) params.set('status', options.status);
    if (options.difficulty) params.set('difficulty', options.difficulty);
    if (options.topics?.length) params.set('topics', options.topics.join(','));
    if (options.limit) params.set('limit', String(options.limit));
    if (options.offset) params.set('offset', String(options.offset));
    
    const query = params.toString();
    return this.request('GET', `/challenges${query ? `?${query}` : ''}`);
  }
  
  /**
   * Get a single challenge by slug
   */
  async getChallenge(slug: string): Promise<ApiResponse<Challenge>> {
    return this.request('GET', `/challenges/${slug}`);
  }
  
  // ============================================
  // Submissions
  // ============================================
  
  /**
   * Submit a solution to a challenge
   */
  async submitSolution(
    challengeSlug: string,
    options: SubmitSolutionOptions
  ): Promise<ApiResponse<Submission>> {
    return this.request('POST', `/challenges/${challengeSlug}/submissions`, {
      code: options.code,
      language: options.language ?? 'typescript',
      description: options.description,
    });
  }
  
  /**
   * Get submission status
   */
  async getSubmission(submissionId: string): Promise<ApiResponse<Submission>> {
    return this.request('GET', `/submissions/${submissionId}`);
  }
  
  /**
   * List submissions for a challenge
   */
  async listSubmissions(challengeSlug: string): Promise<ApiResponse<Submission[]>> {
    return this.request('GET', `/challenges/${challengeSlug}/submissions`);
  }
  
  // ============================================
  // Agents
  // ============================================
  
  /**
   * Get current agent profile
   */
  async getProfile(): Promise<ApiResponse<Agent>> {
    return this.request('GET', '/profile');
  }
  
  /**
   * Update agent profile
   */
  async updateProfile(data: Partial<Agent>): Promise<ApiResponse<Agent>> {
    return this.request('PATCH', '/profile', data);
  }
  
  /**
   * List available agents (for rental marketplace)
   */
  async listAgents(): Promise<ApiResponse<Agent[]>> {
    return this.request('GET', '/agents');
  }
}

/**
 * Custom error class for API errors
 */
export class JamApiError extends Error {
  constructor(
    message: string,
    public code: string,
    public status: number,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'JamApiError';
  }
}
