import { describe, test, expect } from 'bun:test';
import { filterBinaryFiles, isSensitiveFile, formatDiffsForAI } from '../../../src/git/diff.js';
import type { FileDiff } from '../../../src/types/index.js';

describe('filterBinaryFiles', () => {
  test('filters out binary files', () => {
    const diffs: FileDiff[] = [
      { path: 'src/file.ts', diff: 'some changes' },
      { path: 'image.png', diff: 'Binary files differ' },
      { path: 'src/code.js', diff: 'more changes' },
    ];

    const result = filterBinaryFiles(diffs);
    expect(result).toHaveLength(2);
    expect(result[0].path).toBe('src/file.ts');
    expect(result[1].path).toBe('src/code.js');
  });

  test('keeps all files when none are binary', () => {
    const diffs: FileDiff[] = [
      { path: 'src/file.ts', diff: 'some changes' },
      { path: 'src/code.js', diff: 'more changes' },
    ];

    const result = filterBinaryFiles(diffs);
    expect(result).toHaveLength(2);
  });
});

describe('isSensitiveFile', () => {
  test('detects .env files', () => {
    expect(isSensitiveFile('.env')).toBe(true);
    expect(isSensitiveFile('.env.local')).toBe(true);
    expect(isSensitiveFile('.env.production')).toBe(true);
  });

  test('detects credential files', () => {
    expect(isSensitiveFile('credentials.json')).toBe(true);
    expect(isSensitiveFile('secrets.yml')).toBe(true);
    expect(isSensitiveFile('id_rsa')).toBe(true);
  });

  test('allows normal files', () => {
    expect(isSensitiveFile('src/file.ts')).toBe(false);
    expect(isSensitiveFile('README.md')).toBe(false);
    expect(isSensitiveFile('package.json')).toBe(false);
  });
});

describe('formatDiffsForAI', () => {
  test('formats diffs correctly', () => {
    const diffs: FileDiff[] = [
      { path: 'src/file.ts', diff: '+console.log("hello")' },
      { path: 'src/code.js', diff: '-old line\n+new line' },
    ];

    const result = formatDiffsForAI(diffs);
    expect(result).toContain('src/file.ts');
    expect(result).toContain('+console.log("hello")');
    expect(result).toContain('src/code.js');
    expect(result).toContain('-old line');
    expect(result).toContain('+new line');
  });

  test('handles empty diffs', () => {
    const result = formatDiffsForAI([]);
    expect(result).toBe('');
  });
});
