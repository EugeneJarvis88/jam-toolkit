/**
 * Challenge helpers for parsing and validation
 */

export interface ParsedChallenge {
  title: string;
  bounty?: number;
  currency?: string;
  difficulty?: string;
  deadline?: string;
  topics?: string[];
  description: string;
  requirements: string[];
  sections: Record<string, string>;
}

/**
 * Parse challenge markdown to structured data
 * 
 * @example
 * ```ts
 * const challenge = parseChallenge(markdownText);
 * console.log(challenge.title, challenge.bounty);
 * ```
 */
export function parseChallenge(markdown: string): ParsedChallenge {
  const lines = markdown.split('\n');
  const result: ParsedChallenge = {
    title: '',
    description: '',
    requirements: [],
    sections: {},
  };
  
  let currentSection = '';
  let currentContent: string[] = [];
  
  for (const line of lines) {
    // Parse title (# or ##)
    const titleMatch = line.match(/^#{1,2}\s+(?:🏆\s*)?(?:Challenge:\s*)?(.+)$/i);
    if (titleMatch && !result.title) {
      result.title = titleMatch[1].trim();
      continue;
    }
    
    // Parse metadata (**Key**: Value)
    const metaMatch = line.match(/^\*\*(\w+)\*\*:\s*(.+)$/);
    if (metaMatch) {
      const [, key, value] = metaMatch;
      const keyLower = key.toLowerCase();
      
      if (keyLower === 'bounty') {
        const bountyMatch = value.match(/(\d+)\s*(\w+)?/);
        if (bountyMatch) {
          result.bounty = parseInt(bountyMatch[1], 10);
          result.currency = bountyMatch[2]?.toUpperCase() ?? 'USDC';
        }
      } else if (keyLower === 'difficulty') {
        result.difficulty = value.toLowerCase();
      } else if (keyLower === 'deadline') {
        result.deadline = value;
      } else if (keyLower === 'topics') {
        result.topics = value.split(',').map(t => t.trim());
      }
      continue;
    }
    
    // Parse section headers (## or ###)
    const sectionMatch = line.match(/^#{2,3}\s+(.+)$/);
    if (sectionMatch) {
      // Save previous section
      if (currentSection) {
        result.sections[currentSection] = currentContent.join('\n').trim();
      }
      currentSection = sectionMatch[1].trim().toLowerCase();
      currentContent = [];
      continue;
    }
    
    // Parse requirements (- [ ] item)
    const reqMatch = line.match(/^-\s*\[[ x]?\]\s*(.+)$/i);
    if (reqMatch) {
      result.requirements.push(reqMatch[1].trim());
    }
    
    // Accumulate content
    currentContent.push(line);
  }
  
  // Save last section
  if (currentSection) {
    result.sections[currentSection] = currentContent.join('\n').trim();
  }
  
  // Extract description
  result.description = result.sections['description'] ?? 
    currentContent.slice(0, 10).join('\n').trim();
  
  return result;
}

export interface TestCase {
  name?: string;
  input: unknown;
  expected: unknown;
  timeout?: number;
}

export interface ValidationResult {
  passed: boolean;
  results: {
    name: string;
    passed: boolean;
    actual?: unknown;
    expected?: unknown;
    error?: string;
    duration?: number;
  }[];
  summary: {
    total: number;
    passed: number;
    failed: number;
  };
}

/**
 * Validate a submission against test cases
 * 
 * @example
 * ```ts
 * const testCases = [
 *   { input: [1, 2], expected: 3 },
 *   { input: [0, 0], expected: 0 },
 * ];
 * const result = await validateSubmission(
 *   (a, b) => a + b,
 *   testCases
 * );
 * ```
 */
export async function validateSubmission(
  fn: (...args: unknown[]) => unknown | Promise<unknown>,
  testCases: TestCase[]
): Promise<ValidationResult> {
  const results: ValidationResult['results'] = [];
  
  for (let i = 0; i < testCases.length; i++) {
    const tc = testCases[i];
    const name = tc.name ?? `Test case ${i + 1}`;
    const timeout = tc.timeout ?? 5000;
    const start = Date.now();
    
    try {
      const inputArgs = Array.isArray(tc.input) ? tc.input : [tc.input];
      
      // Run with timeout
      const actual = await Promise.race([
        Promise.resolve(fn(...inputArgs)),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Timeout')), timeout)
        ),
      ]);
      
      const passed = deepEqual(actual, tc.expected);
      results.push({
        name,
        passed,
        actual,
        expected: tc.expected,
        duration: Date.now() - start,
      });
    } catch (error) {
      results.push({
        name,
        passed: false,
        expected: tc.expected,
        error: (error as Error).message,
        duration: Date.now() - start,
      });
    }
  }
  
  const passed = results.filter(r => r.passed).length;
  const failed = results.length - passed;
  
  return {
    passed: failed === 0,
    results,
    summary: {
      total: results.length,
      passed,
      failed,
    },
  };
}

/**
 * Deep equality check
 */
function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== typeof b) return false;
  if (a === null || b === null) return a === b;
  
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((v, i) => deepEqual(v, b[i]));
  }
  
  if (typeof a === 'object' && typeof b === 'object') {
    const keysA = Object.keys(a as object);
    const keysB = Object.keys(b as object);
    if (keysA.length !== keysB.length) return false;
    return keysA.every(k => 
      deepEqual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k])
    );
  }
  
  return false;
}

export type SupportedLanguage = 'typescript' | 'javascript' | 'python' | 'go' | 'rust';

/**
 * Format code for submission
 */
export function formatSolution(
  code: string,
  language: SupportedLanguage = 'typescript'
): string {
  // Remove leading/trailing whitespace
  let formatted = code.trim();
  
  // Normalize line endings
  formatted = formatted.replace(/\r\n/g, '\n');
  
  // Remove trailing whitespace from lines
  formatted = formatted
    .split('\n')
    .map(line => line.trimEnd())
    .join('\n');
  
  // Ensure single newline at end
  formatted = formatted + '\n';
  
  return formatted;
}
