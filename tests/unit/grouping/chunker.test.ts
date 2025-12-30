import { describe, test, expect } from 'bun:test';
import { groupFilesByDirectory, chunkFiles } from '../../../src/grouping/chunker.js';

describe('Chunker', () => {
  test('groupFilesByDirectory groups files correctly', () => {
    const files = [
      'src/auth/login.ts',
      'src/auth/logout.ts',
      'src/api/users.ts',
      'src/api/posts.ts',
      'tests/auth.test.ts',
      'README.md',
    ];

    const grouped = groupFilesByDirectory(files);

    expect(grouped).toHaveProperty('src/auth');
    expect(grouped['src/auth']).toEqual(['src/auth/login.ts', 'src/auth/logout.ts']);
    expect(grouped).toHaveProperty('src/api');
    expect(grouped['src/api']).toEqual(['src/api/users.ts', 'src/api/posts.ts']);
    expect(grouped).toHaveProperty('tests');
    expect(grouped['tests']).toEqual(['tests/auth.test.ts']);
    expect('.' in grouped).toBe(true);
    expect(grouped['.']).toEqual(['README.md']);
  });

  test('chunkFiles creates balanced chunks', () => {
    const files = Array.from({ length: 100 }, (_, i) => `file${i}.ts`);
    const maxChunkSize = 30;

    const chunks = chunkFiles(files, maxChunkSize);

    // All chunks should be <= maxChunkSize
    chunks.forEach((chunk) => {
      expect(chunk.length).toBeLessThanOrEqual(maxChunkSize);
    });

    // All files should be included
    const allFiles = chunks.flat();
    expect(allFiles).toHaveLength(100);
  });
});
