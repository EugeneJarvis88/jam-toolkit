const { test, describe } = require('node:test');
const assert = require('node:assert');

// Test retry
describe('retry', () => {
  test('retries on failure', async () => {
    let attempts = 0;
    const fn = async () => {
      attempts++;
      if (attempts < 3) throw new Error('fail');
      return 'success';
    };

    // Simple retry implementation for testing
    async function retry(fn, maxAttempts) {
      for (let i = 1; i <= maxAttempts; i++) {
        try {
          return await fn();
        } catch (e) {
          if (i === maxAttempts) throw e;
        }
      }
    }

    const result = await retry(fn, 3);
    assert.strictEqual(result, 'success');
    assert.strictEqual(attempts, 3);
  });
});

// Test slug
describe('generateSlug', () => {
  function generateSlug(name) {
    return name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[\s_]+/g, '-')
      .replace(/[^a-z0-9-]/gi, '')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }

  test('converts spaces to dashes', () => {
    assert.strictEqual(generateSlug('Hello World'), 'hello-world');
  });

  test('removes special characters', () => {
    assert.strictEqual(generateSlug('Hello @World!'), 'hello-world');
  });

  test('handles accented characters', () => {
    assert.strictEqual(generateSlug('Café'), 'cafe');
  });
});

// Test cache
describe('cache', () => {
  test('returns cached value within TTL', () => {
    const store = new Map();
    
    function cache(fn, ttl) {
      return (...args) => {
        const key = JSON.stringify(args);
        const cached = store.get(key);
        if (cached && cached.expires > Date.now()) {
          return cached.value;
        }
        const value = fn(...args);
        store.set(key, { value, expires: Date.now() + ttl });
        return value;
      };
    }

    let calls = 0;
    const fn = (x) => { calls++; return x * 2; };
    const cached = cache(fn, 1000);

    assert.strictEqual(cached(5), 10);
    assert.strictEqual(cached(5), 10);
    assert.strictEqual(calls, 1); // Only called once
  });
});

// Test parseAgentResponse
describe('parseAgentResponse', () => {
  function parseAgentResponse(response) {
    const result = {
      success: false,
      data: null,
      error: null,
      meta: { timestamp: new Date().toISOString() },
      raw: response,
    };

    if (response == null) {
      result.error = 'Empty response';
      return result;
    }

    if (typeof response === 'object') {
      result.success = response.success === true || response.ok === true;
      result.data = response.data ?? response.result ?? response;
      if (response.error && !result.success) {
        result.error = String(response.error);
      }
    }

    return result;
  }

  test('normalizes success response', () => {
    const result = parseAgentResponse({ success: true, data: { id: 1 } });
    assert.strictEqual(result.success, true);
    assert.deepStrictEqual(result.data, { id: 1 });
  });

  test('normalizes error response', () => {
    const result = parseAgentResponse({ success: false, error: 'Not found' });
    assert.strictEqual(result.success, false);
    assert.strictEqual(result.error, 'Not found');
  });

  test('handles null response', () => {
    const result = parseAgentResponse(null);
    assert.strictEqual(result.success, false);
    assert.strictEqual(result.error, 'Empty response');
  });
});

console.log('All tests defined - run with: node --test tests/');
