import type { FileDiff } from '../types/index.js';

export function groupFilesByDirectory(files: string[]): Record<string, string[]> {
  const groups: Record<string, string[]> = {};

  for (const file of files) {
    const parts = file.split('/');
    const dir = parts.length > 1 ? parts.slice(0, -1).join('/') : '.';

    if (!groups[dir]) {
      groups[dir] = [];
    }
    groups[dir].push(file);
  }

  return groups;
}

export function chunkFiles(files: string[], maxChunkSize: number): string[][] {
  const chunks: string[][] = [];

  for (let i = 0; i < files.length; i += maxChunkSize) {
    chunks.push(files.slice(i, i + maxChunkSize));
  }

  return chunks;
}

export function chunkDiffsBySize(
  diffs: FileDiff[],
  maxTokens: number,
  charsPerToken: number = 4
): FileDiff[][] {
  const maxChars = maxTokens * charsPerToken;
  const chunks: FileDiff[][] = [];
  let currentChunk: FileDiff[] = [];
  let currentSize = 0;

  for (const diff of diffs) {
    const diffSize = diff.diff.length;

    if (currentSize + diffSize > maxChars && currentChunk.length > 0) {
      chunks.push(currentChunk);
      currentChunk = [];
      currentSize = 0;
    }

    currentChunk.push(diff);
    currentSize += diffSize;
  }

  if (currentChunk.length > 0) {
    chunks.push(currentChunk);
  }

  return chunks;
}
