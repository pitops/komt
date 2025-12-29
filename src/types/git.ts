export interface GitStatus {
  staged: string[];
  unstaged: string[];
  hasChanges: boolean;
}

export interface FileDiff {
  path: string;
  diff: string;
}

export interface GitState {
  isRepo: boolean;
  inMerge: boolean;
  isDetached: boolean;
}
