import { describe, test, expect, beforeEach } from 'bun:test';
import { retryWithBackoff } from '../../../src/utils/retry.js';

describe('retryWithBackoff', () => {
  let callCount: number;

  beforeEach(() => {
    callCount = 0;
  });

  test('succeeds on first try', async () => {
    const fn = async () => {
      callCount++;
      return 'success';
    };

    const result = await retryWithBackoff(fn);
    expect(result).toBe('success');
    expect(callCount).toBe(1);
  });

  test('retries and eventually succeeds', async () => {
    const fn = async () => {
      callCount++;
      if (callCount < 3) {
        throw new Error('Temporary failure');
      }
      return 'success';
    };

    const result = await retryWithBackoff(fn, { maxRetries: 3, initialDelay: 10 });
    expect(result).toBe('success');
    expect(callCount).toBe(3);
  });

  test('throws error after max retries', async () => {
    const fn = async () => {
      callCount++;
      throw new Error('Permanent failure');
    };

    await expect(
      retryWithBackoff(fn, { maxRetries: 2, initialDelay: 10 })
    ).rejects.toThrow('Permanent failure');
    expect(callCount).toBe(3); // Initial attempt + 2 retries
  });

  test('respects custom max retries', async () => {
    const fn = async () => {
      callCount++;
      throw new Error('Always fails');
    };

    await expect(
      retryWithBackoff(fn, { maxRetries: 1, initialDelay: 10 })
    ).rejects.toThrow();
    expect(callCount).toBe(2); // Initial attempt + 1 retry
  });
});
