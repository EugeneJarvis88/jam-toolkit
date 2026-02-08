import { describe, it, expect, vi } from 'vitest';
import { retry, rateLimit, cache } from '../src';

describe('retry', () => {
  it('should return result on success', async () => {
    const fn = vi.fn().mockResolvedValue('success');
    const result = await retry(fn);
    expect(result).toBe('success');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('should retry on failure', async () => {
    const fn = vi.fn()
      .mockRejectedValueOnce(new Error('fail'))
      .mockResolvedValue('success');
    
    const result = await retry(fn, { maxAttempts: 2, initialDelay: 10 });
    expect(result).toBe('success');
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('should throw after max attempts', async () => {
    const fn = vi.fn().mockRejectedValue(new Error('always fail'));
    
    await expect(retry(fn, { maxAttempts: 2, initialDelay: 10 }))
      .rejects.toThrow('always fail');
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('should call onRetry callback', async () => {
    const fn = vi.fn()
      .mockRejectedValueOnce(new Error('fail'))
      .mockResolvedValue('success');
    const onRetry = vi.fn();
    
    await retry(fn, { maxAttempts: 2, initialDelay: 10, onRetry });
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(onRetry).toHaveBeenCalledWith(expect.any(Error), 1);
  });

  it('should respect retryIf condition', async () => {
    const fn = vi.fn().mockRejectedValue({ status: 404 });
    
    await expect(retry(fn, {
      maxAttempts: 3,
      initialDelay: 10,
      retryIf: (err: any) => err.status !== 404,
    })).rejects.toEqual({ status: 404 });
    
    expect(fn).toHaveBeenCalledTimes(1); // No retry because retryIf returned false
  });
});

describe('rateLimit', () => {
  it('should execute function normally under limit', async () => {
    const fn = vi.fn().mockResolvedValue('result');
    const limited = rateLimit(fn, 10);
    
    const result = await limited();
    expect(result).toBe('result');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('should queue requests when rate limited', async () => {
    const fn = vi.fn().mockImplementation(async (x: number) => x * 2);
    const limited = rateLimit(fn, { rps: 100, burst: 1, queue: true });
    
    const results = await Promise.all([
      limited(1),
      limited(2),
      limited(3),
    ]);
    
    expect(results).toEqual([2, 4, 6]);
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('should reject when queue is disabled', async () => {
    const fn = vi.fn().mockResolvedValue('result');
    const limited = rateLimit(fn, { rps: 1, burst: 1, queue: false });
    
    // First call uses the token
    const promise1 = limited();
    
    // Second call should fail (no tokens, no queue)
    await expect(limited()).rejects.toThrow('Rate limit exceeded');
    
    await promise1; // Clean up
  });
});

describe('cache', () => {
  it('should cache results', async () => {
    const fn = vi.fn().mockResolvedValue('result');
    const cached = cache(fn, { ttl: 1000 });
    
    const result1 = await cached('key');
    const result2 = await cached('key');
    
    expect(result1).toBe('result');
    expect(result2).toBe('result');
    expect(fn).toHaveBeenCalledTimes(1); // Only called once
  });

  it('should use different cache keys for different args', async () => {
    const fn = vi.fn().mockImplementation(async (x: string) => x.toUpperCase());
    const cached = cache(fn, { ttl: 1000 });
    
    const result1 = await cached('a');
    const result2 = await cached('b');
    
    expect(result1).toBe('A');
    expect(result2).toBe('B');
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('should expire cache entries', async () => {
    const fn = vi.fn().mockResolvedValue('result');
    const cached = cache(fn, { ttl: 50 });
    
    await cached('key');
    expect(fn).toHaveBeenCalledTimes(1);
    
    // Wait for expiry
    await new Promise(r => setTimeout(r, 100));
    
    await cached('key');
    expect(fn).toHaveBeenCalledTimes(2); // Called again after expiry
  });

  it('should clear cache', async () => {
    const fn = vi.fn().mockResolvedValue('result');
    const cached = cache(fn, { ttl: 10000 });
    
    await cached('key');
    expect(cached.size()).toBe(1);
    
    cached.clear();
    expect(cached.size()).toBe(0);
    
    await cached('key');
    expect(fn).toHaveBeenCalledTimes(2);
  });
});
