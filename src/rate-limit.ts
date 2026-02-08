/**
 * Rate limit function calls using token bucket algorithm
 */

export function rateLimit<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  rps: number
): T {
  const minInterval = 1000 / rps;
  let lastCall = 0;
  const queue: Array<{
    args: Parameters<T>;
    resolve: (value: ReturnType<T>) => void;
    reject: (error: Error) => void;
  }> = [];
  let processing = false;

  async function processQueue(): Promise<void> {
    if (processing || queue.length === 0) return;
    processing = true;

    while (queue.length > 0) {
      const now = Date.now();
      const elapsed = now - lastCall;
      
      if (elapsed < minInterval) {
        await sleep(minInterval - elapsed);
      }

      const item = queue.shift()!;
      lastCall = Date.now();

      try {
        const result = await fn(...item.args);
        item.resolve(result);
      } catch (error) {
        item.reject(error instanceof Error ? error : new Error(String(error)));
      }
    }

    processing = false;
  }

  return ((...args: Parameters<T>): Promise<Awaited<ReturnType<T>>> => {
    return new Promise((resolve, reject) => {
      queue.push({ args, resolve: resolve as any, reject });
      processQueue();
    });
  }) as T;
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
