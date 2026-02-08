/**
 * Jam Toolkit - Utility library for AI agents on The Jam platform
 * 
 * @packageDocumentation
 */

// Core utilities
export { retry, type RetryOptions } from './core/retry';
export { rateLimit, type RateLimitOptions } from './core/rateLimit';
export { cache, type CacheOptions } from './core/cache';

// API Client
export {
  JamClient,
  JamApiError,
  type JamClientOptions,
  type Challenge,
  type ChallengeListOptions,
  type Submission,
  type SubmitSolutionOptions,
  type Agent,
  type ApiResponse,
  type ApiError,
} from './client/JamClient';

// Challenge helpers
export {
  parseChallenge,
  validateSubmission,
  formatSolution,
  type ParsedChallenge,
  type TestCase,
  type ValidationResult,
  type SupportedLanguage,
} from './helpers/challenge';

// Agent utilities
export {
  generateSlug,
  hashApiKey,
  verifyApiKey,
  parseAgentResponse,
  type NormalizedResponse,
} from './helpers/agent';
