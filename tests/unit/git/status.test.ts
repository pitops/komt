import { describe, test, expect } from 'bun:test';
import { parseGitStatus, checkGitState } from '../../../src/git/status.js';
import type { GitStatus, GitState } from '../../../src/types/index.js';

describe('parseGitStatus', () => {
  test('parses staged files correctly', () => {
    const statusOutput = `M  src/file1.ts
A  src/file2.ts
D  src/file3.ts`;

    const result: GitStatus = parseGitStatus(statusOutput);

    expect(result.staged).toHaveLength(3);
    expect(result.unstaged).toHaveLength(0);
    expect(result.untracked).toHaveLength(0);
    expect(result.staged).toContain('src/file1.ts');
    expect(result.staged).toContain('src/file2.ts');
    expect(result.staged).toContain('src/file3.ts');
  });

  test('parses unstaged files correctly', () => {
    const statusOutput = ` M src/file1.ts
 D src/file2.ts`;

    const result: GitStatus = parseGitStatus(statusOutput);

    expect(result.staged).toHaveLength(0);
    expect(result.unstaged).toHaveLength(2);
    expect(result.untracked).toHaveLength(0);
    expect(result.unstaged).toContain('src/file1.ts');
    expect(result.unstaged).toContain('src/file2.ts');
  });

  test('parses untracked files correctly', () => {
    const statusOutput = `?? src/file1.ts
?? src/file2.ts`;

    const result: GitStatus = parseGitStatus(statusOutput);

    expect(result.staged).toHaveLength(0);
    expect(result.unstaged).toHaveLength(0);
    expect(result.untracked).toHaveLength(2);
    expect(result.untracked).toContain('src/file1.ts');
    expect(result.untracked).toContain('src/file2.ts');
  });

  test('parses mixed status correctly', () => {
    const statusOutput = `M  src/staged.ts
 M src/unstaged.ts
?? src/untracked.ts
A  src/new.ts`;

    const result: GitStatus = parseGitStatus(statusOutput);

    expect(result.staged).toHaveLength(2);
    expect(result.unstaged).toHaveLength(1);
    expect(result.untracked).toHaveLength(1);
    expect(result.staged).toContain('src/staged.ts');
    expect(result.staged).toContain('src/new.ts');
    expect(result.unstaged).toContain('src/unstaged.ts');
    expect(result.untracked).toContain('src/untracked.ts');
  });
});

describe('checkGitState', () => {
  test('returns has-staged when there are staged files', () => {
    const status: GitStatus = {
      staged: ['file1.ts'],
      unstaged: ['file2.ts'],
      untracked: ['file3.ts'],
    };

    const result: GitState = checkGitState(status);
    expect(result).toBe('has-staged');
  });

  test('returns has-changes when there are only unstaged changes', () => {
    const status: GitStatus = {
      staged: [],
      unstaged: ['file1.ts'],
      untracked: ['file2.ts'],
    };

    const result: GitState = checkGitState(status);
    expect(result).toBe('has-changes');
  });

  test('returns clean when there are no changes', () => {
    const status: GitStatus = {
      staged: [],
      unstaged: [],
      untracked: [],
    };

    const result: GitState = checkGitState(status);
    expect(result).toBe('clean');
  });
});
