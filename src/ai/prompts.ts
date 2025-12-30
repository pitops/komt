import type { FileDiff } from '../types/index.js';
import { formatDiffsForAI } from '../git/diff.js';

export function createSimpleModePrompt(diffs: FileDiff[]): string {
  if (diffs.length === 0) {
    throw new Error('Cannot create commit prompt: no diffs provided');
  }

  const diffsText = formatDiffsForAI(diffs);

  return `You are analyzing git changes to create ONE conventional commit message.

Changed files and diffs:

${diffsText}

Create a single commit following Conventional Commits format:
- Type: feat/fix/docs/style/refactor/test/chore
- Scope: optional, only if changes focus on one area
- Title: concise description (50 chars max)
- Body: detailed bullets if complex (multiple changes or 5+ files)

Return JSON:
{
  "type": "feat|fix|docs|style|refactor|test|chore",
  "scope": "optional-scope-or-null",
  "title": "description",
  "body": "optional detailed description"
}

Rules:
- Use scope only if changes are focused on a single area/module
- Include body only for complex changes (5+ files or significant changes)
- Keep title under 50 characters
- Body should use bullet points if present`;
}

export function createComposeModePrompt(diffs: FileDiff[]): string {
  if (diffs.length === 0) {
    throw new Error('Cannot create commit prompt: no diffs provided');
  }

  const diffsText = formatDiffsForAI(diffs);

  return `You are analyzing git changes to create multiple logical commits following Conventional Commits.

Changed files and diffs:

${diffsText}

Group these changes into logical commits. Each commit should represent one cohesive change or feature.

Rules:
- Smart scope inference (if focused on one area)
- Detailed body for complex commits (5+ files, architectural changes)
- Simple title only for simple changes
- Group related changes together (e.g., feature + tests in same commit if tightly coupled)

Return JSON object with commits array:
{
  "commits": [{
    "type": "feat|fix|docs|style|refactor|test|chore",
    "scope": "optional-scope-or-null",
    "title": "description",
    "body": "optional detailed description",
    "files": ["path/to/file1.ts", "path/to/file2.ts"]
  }]
}

Guidelines:
- Keep titles under 50 characters
- Use scope when changes focus on one module/area
- Separate unrelated changes into different commits
- Keep tests with related code when tightly coupled
- Separate documentation updates unless part of feature`;
}
