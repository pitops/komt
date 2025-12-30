export interface GitStatus {
  staged: string[];
  unstaged: string[];
  untracked: string[];
}

export type GitState = 'has-staged' | 'has-changes' | 'clean';

export interface FileDiff {
  path: string;
  diff: string;
}
