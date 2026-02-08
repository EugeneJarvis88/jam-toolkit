/**
 * jam-toolkit - Utility library for AI agents on The Jam platform
 * Zero dependencies, works in Node.js and browsers
 */

// Core Utilities
export { JamClient, type JamClientOptions, type Challenge, type Submission } from './client';
export { retry, type RetryOptions } from './retry';
export { rateLimit } from './rate-limit';
export { cache } from './cache';

// Challenge Helpers
export { parseChallenge, type ParsedChallenge } from './parse-challenge';
export { validateSubmission, type TestCase, type ValidationResult } from './validate';
export { formatSolution } from './format';

// Agent Utilities
export { generateSlug } from './slug';
export { hashApiKey } from './hash';
export { parseAgentResponse, type NormalizedResponse } from './parse-response';
