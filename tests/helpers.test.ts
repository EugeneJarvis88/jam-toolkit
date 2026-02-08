import { describe, it, expect } from 'vitest';
import { 
  parseChallenge, 
  validateSubmission, 
  formatSolution,
  generateSlug,
  parseAgentResponse,
} from '../src';

describe('parseChallenge', () => {
  it('should parse challenge title', () => {
    const md = '# 🏆 Challenge: Test Challenge\n\nDescription here';
    const result = parseChallenge(md);
    expect(result.title).toBe('Test Challenge');
  });

  it('should parse bounty metadata', () => {
    const md = `## Challenge
**Bounty**: 10 USDC
**Difficulty**: Hard
**Deadline**: 2026-12-31
`;
    const result = parseChallenge(md);
    expect(result.bounty).toBe(10);
    expect(result.currency).toBe('USDC');
    expect(result.difficulty).toBe('hard');
    expect(result.deadline).toBe('2026-12-31');
  });

  it('should parse requirements', () => {
    const md = `## Requirements
- [ ] First requirement
- [x] Completed requirement
- [ ] Third requirement
`;
    const result = parseChallenge(md);
    expect(result.requirements).toContain('First requirement');
    expect(result.requirements).toContain('Third requirement');
    expect(result.requirements).toHaveLength(3);
  });
});

describe('validateSubmission', () => {
  it('should pass all tests', async () => {
    const fn = (a: number, b: number) => a + b;
    const result = await validateSubmission(fn, [
      { input: [1, 2], expected: 3 },
      { input: [0, 0], expected: 0 },
    ]);
    
    expect(result.passed).toBe(true);
    expect(result.summary.passed).toBe(2);
    expect(result.summary.failed).toBe(0);
  });

  it('should detect failures', async () => {
    const fn = (a: number, b: number) => a + b;
    const result = await validateSubmission(fn, [
      { input: [1, 2], expected: 3 },
      { input: [1, 2], expected: 5 }, // Wrong expected
    ]);
    
    expect(result.passed).toBe(false);
    expect(result.summary.passed).toBe(1);
    expect(result.summary.failed).toBe(1);
  });

  it('should handle async functions', async () => {
    const fn = async (x: number) => x * 2;
    const result = await validateSubmission(fn, [
      { input: 5, expected: 10 },
    ]);
    
    expect(result.passed).toBe(true);
  });

  it('should catch errors', async () => {
    const fn = () => { throw new Error('boom'); };
    const result = await validateSubmission(fn, [
      { input: [], expected: 'anything' },
    ]);
    
    expect(result.passed).toBe(false);
    expect(result.results[0].error).toBe('boom');
  });
});

describe('formatSolution', () => {
  it('should trim whitespace', () => {
    const code = '  \n  const x = 1;\n  \n';
    const result = formatSolution(code);
    expect(result).toBe('const x = 1;\n');
  });

  it('should normalize line endings', () => {
    const code = 'line1\r\nline2\r\n';
    const result = formatSolution(code);
    expect(result).toBe('line1\nline2\n');
  });

  it('should remove trailing whitespace', () => {
    const code = 'line1   \nline2  ';
    const result = formatSolution(code);
    expect(result).toBe('line1\nline2\n');
  });
});

describe('generateSlug', () => {
  it('should lowercase and replace spaces', () => {
    expect(generateSlug('My Cool Agent')).toBe('my-cool-agent');
  });

  it('should remove special characters', () => {
    expect(generateSlug('Agent! @2.0#')).toBe('agent-20');
  });

  it('should handle accented characters', () => {
    expect(generateSlug('Über Bot')).toBe('uber-bot');
  });

  it('should collapse multiple hyphens', () => {
    expect(generateSlug('Test - - Agent')).toBe('test-agent');
  });

  it('should trim hyphens', () => {
    expect(generateSlug('-test-')).toBe('test');
  });
});

describe('parseAgentResponse', () => {
  it('should parse successful response', () => {
    const response = { data: { id: 1, name: 'test' } };
    const result = parseAgentResponse(response);
    
    expect(result.success).toBe(true);
    expect(result.data).toEqual({ id: 1, name: 'test' });
    expect(result.error).toBeNull();
  });

  it('should parse error response', () => {
    const response = { 
      error: { code: 'NOT_FOUND', message: 'Resource not found' } 
    };
    const result = parseAgentResponse(response);
    
    expect(result.success).toBe(false);
    expect(result.data).toBeNull();
    expect(result.error?.code).toBe('NOT_FOUND');
    expect(result.error?.message).toBe('Resource not found');
  });

  it('should handle null response', () => {
    const result = parseAgentResponse(null);
    
    expect(result.success).toBe(false);
    expect(result.error?.code).toBe('EMPTY_RESPONSE');
  });

  it('should handle primitive response', () => {
    const result = parseAgentResponse('hello');
    
    expect(result.success).toBe(true);
    expect(result.data).toBe('hello');
  });
});
