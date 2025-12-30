import { describe, test, expect } from 'bun:test';
import { estimateTokens, willExceedLimit, getModelContextLimit } from '../../../src/utils/tokens.js';

describe('estimateTokens', () => {
  test('estimates tokens for simple text', () => {
    const text = 'Hello world';
    const tokens = estimateTokens(text);
    expect(tokens).toBeGreaterThan(0);
    expect(tokens).toBeLessThan(10);
  });

  test('estimates tokens for larger text', () => {
    const text = 'This is a much longer piece of text that should result in more tokens being estimated';
    const tokens = estimateTokens(text);
    expect(tokens).toBeGreaterThan(10);
  });

  test('returns 0 for empty string', () => {
    const tokens = estimateTokens('');
    expect(tokens).toBe(0);
  });

  test('handles multi-line text', () => {
    const text = `Line 1
Line 2
Line 3`;
    const tokens = estimateTokens(text);
    expect(tokens).toBeGreaterThan(0);
  });
});

describe('getModelContextLimit', () => {
  test('returns correct limit for Claude models', () => {
    expect(getModelContextLimit('claude-3-7-sonnet-20250219')).toBe(200000);
    expect(getModelContextLimit('claude-3-5-sonnet-20241022')).toBe(200000);
  });

  test('returns correct limit for OpenAI models', () => {
    expect(getModelContextLimit('gpt-4o')).toBe(128000);
    expect(getModelContextLimit('gpt-4-turbo')).toBe(128000);
  });

  test('returns correct limit for Gemini models', () => {
    expect(getModelContextLimit('gemini-2.0-flash-exp')).toBe(1000000);
    expect(getModelContextLimit('gemini-1.5-pro')).toBe(2000000);
  });

  test('returns default limit for unknown models', () => {
    expect(getModelContextLimit('unknown-model')).toBe(8000);
  });
});

describe('willExceedLimit', () => {
  test('returns false when under limit', () => {
    const text = 'Short text';
    const result = willExceedLimit(text, 'claude-3-7-sonnet-20250219');
    expect(result).toBe(false);
  });

  test('returns true when over limit', () => {
    const longText = 'a'.repeat(1000000); // Very long text
    const result = willExceedLimit(longText, 'gpt-4o');
    expect(result).toBe(true);
  });

  test('uses safety margin', () => {
    // Create text that's close to the limit but not over
    // gpt-4o has 128000 token limit, with 0.8 safety margin = 102400 effective limit
    const tokens = 120000; // This exceeds the safety margin
    const charsPerToken = 4;
    const text = 'a'.repeat(tokens * charsPerToken);

    // Should return true because it exceeds the safety margin limit
    const result = willExceedLimit(text, 'gpt-4o', 0.8);
    expect(result).toBe(true);
  });
});
