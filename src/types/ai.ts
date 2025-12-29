export type CommitType = 'feat' | 'fix' | 'docs' | 'style' | 'refactor' | 'test' | 'chore';

export interface CommitMessage {
  type: CommitType;
  scope: string | null;
  title: string;
  body?: string;
}

export interface CommitGroup extends CommitMessage {
  files: string[];
}

export interface AnalysisResult {
  commits: CommitGroup[];
}
