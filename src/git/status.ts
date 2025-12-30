import { execa } from 'execa';
import type { GitStatus, GitState } from '../types/index.js';

export function parseGitStatus(statusOutput: string): GitStatus {
  const lines = statusOutput.split('\n').filter((line) => line.length > 0);
  const status: GitStatus = {
    staged: [],
    unstaged: [],
    untracked: [],
  };

  for (const line of lines) {
    const stagedChar = line[0];
    const unstagedChar = line[1];
    const filePath = line.slice(3);

    // Untracked files
    if (stagedChar === '?' && unstagedChar === '?') {
      status.untracked.push(filePath);
      continue;
    }

    // Staged files (index changed)
    if (stagedChar !== ' ' && stagedChar !== '?') {
      status.staged.push(filePath);
    }

    // Unstaged files (working tree changed)
    if (unstagedChar !== ' ' && unstagedChar !== '?') {
      status.unstaged.push(filePath);
    }
  }

  return status;
}

export async function getGitStatus(): Promise<GitStatus> {
  try {
    const { stdout } = await execa('git', ['status', '--porcelain']);
    return parseGitStatus(stdout);
  } catch (error) {
    throw new Error('Failed to get git status. Are you in a git repository?');
  }
}

export function checkGitState(status: GitStatus): GitState {
  if (status.staged.length > 0) {
    return 'has-staged';
  }

  if (status.unstaged.length > 0 || status.untracked.length > 0) {
    return 'has-changes';
  }

  return 'clean';
}
