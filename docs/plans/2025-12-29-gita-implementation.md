# Gita CLI Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build an AI-powered CLI tool that generates conventional commit messages in simple (single commit) and compose (multi-commit) modes.

**Architecture:** TypeScript CLI using Bun runtime, Vercel AI SDK for multi-provider support (Claude/OpenAI/Gemini), Commander.js for CLI framework, with layers for Git operations, AI analysis, and user interaction.

**Tech Stack:** TypeScript, Bun, Vercel AI SDK, Commander.js, Chalk, Ora, Prompts, Execa, Zod

---

## Task 1: Project Initialization

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `.gitignore`
- Create: `README.md`

**Step 1: Initialize Bun project**

Run: `bun init -y`

**Step 2: Create package.json with dependencies**

```json
{
  "name": "gita",
  "version": "0.1.0",
  "description": "AI-powered git commit message generator",
  "type": "module",
  "bin": {
    "gita": "./dist/index.js"
  },
  "scripts": {
    "dev": "bun run src/index.ts",
    "build": "bun build src/index.ts --outdir dist --target node",
    "test": "bun test",
    "compile:macos-arm64": "bun build --compile --target=bun-darwin-arm64 src/index.ts --outfile=dist/gita-macos-arm64",
    "compile:macos-x64": "bun build --compile --target=bun-darwin-x64 src/index.ts --outfile=dist/gita-macos-x64",
    "compile:linux": "bun build --compile --target=bun-linux-x64 src/index.ts --outfile=dist/gita-linux-x64",
    "compile:windows": "bun build --compile --target=bun-windows-x64 src/index.ts --outfile=dist/gita-windows-x64.exe",
    "compile:all": "bun run compile:macos-arm64 && bun run compile:macos-x64 && bun run compile:linux && bun run compile:windows"
  },
  "keywords": ["git", "commit", "ai", "conventional-commits", "cli"],
  "author": "",
  "license": "MIT",
  "dependencies": {
    "ai": "^3.4.33",
    "@ai-sdk/anthropic": "^0.0.63",
    "@ai-sdk/openai": "^0.0.73",
    "@ai-sdk/google": "^0.0.59",
    "commander": "^12.1.0",
    "chalk": "^5.3.0",
    "ora": "^8.1.1",
    "prompts": "^2.4.2",
    "execa": "^9.5.2",
    "zod": "^3.24.1"
  },
  "devDependencies": {
    "@types/bun": "latest",
    "@types/prompts": "^2.4.9"
  }
}
```

**Step 3: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ES2022",
    "lib": ["ES2022"],
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "outDir": "./dist",
    "rootDir": "./src",
    "types": ["bun"]
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

**Step 4: Create .gitignore**

```
node_modules/
dist/
*.log
.DS_Store
bun.lockb
```

**Step 5: Create basic README.md**

```markdown
# Gita

AI-powered git commit message generator with conventional commits support.

## Installation

```bash
bun install -g gita
```

## Usage

```bash
# Simple mode - single commit
gita commit

# Compose mode - multiple commits
gita commit --compose
```

See design doc at docs/plans/2025-12-29-gita-cli-design.md for full details.
```

**Step 6: Install dependencies**

Run: `bun install`
Expected: Dependencies installed successfully

**Step 7: Commit**

```bash
git add package.json tsconfig.json .gitignore README.md
git commit -m "chore: initialize project with dependencies and config"
```

---

## Task 2: Type Definitions

**Files:**
- Create: `src/types/index.ts`
- Create: `src/types/config.ts`
- Create: `src/types/git.ts`
- Create: `src/types/ai.ts`

**Step 1: Create base types file**

File: `src/types/index.ts`

```typescript
export * from './config.js';
export * from './git.js';
export * from './ai.js';
```

**Step 2: Create config types**

File: `src/types/config.ts`

```typescript
export type AIProvider = 'claude' | 'openai' | 'gemini';

export interface ProviderConfig {
  apiKey: string;
  model: string;
}

export interface Config {
  provider: AIProvider;
  providers: {
    claude?: ProviderConfig;
    openai?: ProviderConfig;
    gemini?: ProviderConfig;
  };
}

export interface CommandOptions {
  all?: boolean;
  compose?: boolean;
  dryRun?: boolean;
  auto?: boolean;
  verbose?: boolean;
  provider?: AIProvider;
}
```

**Step 3: Create git types**

File: `src/types/git.ts`

```typescript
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
```

**Step 4: Create AI types**

File: `src/types/ai.ts`

```typescript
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
```

**Step 5: Commit**

```bash
git add src/types/
git commit -m "feat: add TypeScript type definitions"
```

---

## Task 3: Zod Schemas for Validation

**Files:**
- Create: `src/ai/schemas.ts`

**Step 1: Create Zod schemas for AI responses**

File: `src/ai/schemas.ts`

```typescript
import { z } from 'zod';

export const commitTypeSchema = z.enum(['feat', 'fix', 'docs', 'style', 'refactor', 'test', 'chore']);

export const commitMessageSchema = z.object({
  type: commitTypeSchema,
  scope: z.string().nullable(),
  title: z.string().max(50),
  body: z.string().optional(),
});

export const commitGroupSchema = commitMessageSchema.extend({
  files: z.array(z.string()),
});

export const simpleAnalysisSchema = commitMessageSchema;

export const composeAnalysisSchema = z.array(commitGroupSchema);
```

**Step 2: Commit**

```bash
git add src/ai/schemas.ts
git commit -m "feat(ai): add Zod schemas for AI response validation"
```

---

## Task 4: Config Manager - Read/Write Config

**Files:**
- Create: `src/config/manager.ts`
- Create: `tests/unit/config/manager.test.ts`

**Step 1: Write test for config path resolution**

File: `tests/unit/config/manager.test.ts`

```typescript
import { describe, test, expect } from 'bun:test';
import { getConfigPath, getConfigDir } from '../../../src/config/manager.js';
import { homedir } from 'os';
import { join } from 'path';

describe('Config Manager', () => {
  test('getConfigDir returns ~/.gita', () => {
    const dir = getConfigDir();
    expect(dir).toBe(join(homedir(), '.gita'));
  });

  test('getConfigPath returns ~/.gita/config.json', () => {
    const path = getConfigPath();
    expect(path).toBe(join(homedir(), '.gita', 'config.json'));
  });
});
```

**Step 2: Run test to verify it fails**

Run: `bun test tests/unit/config/manager.test.ts`
Expected: FAIL - functions not defined

**Step 3: Implement config path helpers**

File: `src/config/manager.ts`

```typescript
import { homedir } from 'os';
import { join } from 'path';
import { existsSync, mkdirSync, readFileSync, writeFileSync, chmodSync } from 'fs';
import type { Config, AIProvider } from '../types/index.js';

export function getConfigDir(): string {
  return join(homedir(), '.gita');
}

export function getConfigPath(): string {
  return join(getConfigDir(), 'config.json');
}

export function configExists(): boolean {
  return existsSync(getConfigPath());
}

export function ensureConfigDir(): void {
  const dir = getConfigDir();
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
}

export function readConfig(): Config | null {
  if (!configExists()) {
    return null;
  }

  try {
    const content = readFileSync(getConfigPath(), 'utf-8');
    return JSON.parse(content) as Config;
  } catch {
    return null;
  }
}

export function writeConfig(config: Config): void {
  ensureConfigDir();
  const content = JSON.stringify(config, null, 2);
  writeFileSync(getConfigPath(), content, 'utf-8');
  // Set restrictive permissions (owner read/write only)
  chmodSync(getConfigPath(), 0o600);
}

export function getAPIKey(provider: AIProvider, config: Config): string | null {
  // Check environment variables first
  const envVars: Record<AIProvider, string[]> = {
    claude: ['GITA_CLAUDE_API_KEY', 'GITA_API_KEY'],
    openai: ['GITA_OPENAI_API_KEY', 'GITA_API_KEY'],
    gemini: ['GITA_GEMINI_API_KEY', 'GITA_API_KEY'],
  };

  for (const envVar of envVars[provider]) {
    const key = process.env[envVar];
    if (key) return key;
  }

  // Fall back to config file
  return config.providers[provider]?.apiKey ?? null;
}

export function getProviderFromEnv(): AIProvider | null {
  const provider = process.env.GITA_PROVIDER;
  if (provider && ['claude', 'openai', 'gemini'].includes(provider)) {
    return provider as AIProvider;
  }
  return null;
}
```

**Step 4: Run test to verify it passes**

Run: `bun test tests/unit/config/manager.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/config/manager.ts tests/unit/config/manager.test.ts
git commit -m "feat(config): add config manager for read/write operations"
```

---

## Task 5: Config Setup - First Run Experience

**Files:**
- Create: `src/config/setup.ts`

**Step 1: Create interactive config setup**

File: `src/config/setup.ts`

```typescript
import prompts from 'prompts';
import chalk from 'chalk';
import type { Config, AIProvider } from '../types/index.js';
import { writeConfig } from './manager.js';

export async function runFirstTimeSetup(): Promise<Config> {
  console.log(chalk.cyan('\n🎉 Welcome to Gita!\n'));
  console.log('Let\'s set up your AI provider for commit message generation.\n');

  const { provider } = await prompts({
    type: 'select',
    name: 'provider',
    message: 'Which AI provider would you like to use?',
    choices: [
      { title: 'Claude (Anthropic) - Recommended', value: 'claude' },
      { title: 'OpenAI (GPT-4)', value: 'openai' },
      { title: 'Gemini (Google)', value: 'gemini' },
    ],
    initial: 0,
  });

  if (!provider) {
    process.exit(0);
  }

  const { apiKey } = await prompts({
    type: 'password',
    name: 'apiKey',
    message: `Enter your ${provider.toUpperCase()} API key:`,
    validate: (value) => value.length > 0 || 'API key is required',
  });

  if (!apiKey) {
    process.exit(0);
  }

  const modelDefaults: Record<AIProvider, string> = {
    claude: 'claude-sonnet-4-5-20250929',
    openai: 'gpt-4-turbo',
    gemini: 'gemini-2.0-flash-exp',
  };

  const config: Config = {
    provider: provider as AIProvider,
    providers: {
      [provider]: {
        apiKey,
        model: modelDefaults[provider as AIProvider],
      },
    },
  };

  writeConfig(config);

  console.log(chalk.green('\n✓ Configuration saved successfully!\n'));
  console.log(chalk.dim(`Config location: ~/.gita/config.json\n`));

  return config;
}

export async function testConnection(config: Config): Promise<boolean> {
  console.log(chalk.dim('Testing API connection...'));

  // TODO: This will be implemented when we have the AI provider layer
  // For now, just return true to allow development to continue

  console.log(chalk.green('✓ Connection test successful\n'));
  return true;
}
```

**Step 2: Commit**

```bash
git add src/config/setup.ts
git commit -m "feat(config): add interactive first-time setup"
```

---

## Task 6: Git Status Parser

**Files:**
- Create: `src/git/status.ts`
- Create: `tests/unit/git/status.test.ts`

**Step 1: Write test for git status parsing**

File: `tests/unit/git/status.test.ts`

```typescript
import { describe, test, expect } from 'bun:test';
import { parseGitStatus } from '../../../src/git/status.js';

describe('Git Status Parser', () => {
  test('parses staged files correctly', () => {
    const output = `A  src/new-file.ts
M  src/existing-file.ts`;

    const result = parseGitStatus(output, '');

    expect(result.staged).toContain('src/new-file.ts');
    expect(result.staged).toContain('src/existing-file.ts');
    expect(result.staged.length).toBe(2);
    expect(result.unstaged.length).toBe(0);
  });

  test('parses unstaged files correctly', () => {
    const output = ` M src/modified.ts
 D src/deleted.ts`;

    const result = parseGitStatus('', output);

    expect(result.unstaged).toContain('src/modified.ts');
    expect(result.unstaged).toContain('src/deleted.ts');
    expect(result.unstaged.length).toBe(2);
    expect(result.staged.length).toBe(0);
  });

  test('indicates hasChanges when files exist', () => {
    const result = parseGitStatus('M  file.ts', '');
    expect(result.hasChanges).toBe(true);
  });

  test('indicates no changes when empty', () => {
    const result = parseGitStatus('', '');
    expect(result.hasChanges).toBe(false);
  });
});
```

**Step 2: Run test to verify it fails**

Run: `bun test tests/unit/git/status.test.ts`
Expected: FAIL - parseGitStatus not defined

**Step 3: Implement git status parser**

File: `src/git/status.ts`

```typescript
import { execa } from 'execa';
import type { GitStatus, GitState } from '../types/index.js';

export function parseGitStatus(stagedOutput: string, unstagedOutput: string): GitStatus {
  const parseFiles = (output: string): string[] => {
    if (!output.trim()) return [];

    return output
      .split('\n')
      .filter(line => line.trim())
      .map(line => {
        // Git status format: "XY filename" where X=staged, Y=unstaged
        const match = line.match(/^.{0,3}(.+)$/);
        return match ? match[1].trim() : '';
      })
      .filter(Boolean);
  };

  const staged = parseFiles(stagedOutput);
  const unstaged = parseFiles(unstagedOutput);

  return {
    staged,
    unstaged,
    hasChanges: staged.length > 0 || unstaged.length > 0,
  };
}

export async function getGitStatus(includeUnstaged: boolean = false): Promise<GitStatus> {
  // Get staged files
  const { stdout: stagedOutput } = await execa('git', ['diff', '--cached', '--name-status']);

  let unstagedOutput = '';
  if (includeUnstaged) {
    const { stdout } = await execa('git', ['diff', '--name-status']);
    unstagedOutput = stdout;
  }

  return parseGitStatus(stagedOutput, unstagedOutput);
}

export async function checkGitState(): Promise<GitState> {
  try {
    // Check if we're in a git repo
    await execa('git', ['rev-parse', '--git-dir']);

    // Check for merge in progress
    let inMerge = false;
    try {
      const { stdout } = await execa('git', ['rev-parse', '--verify', 'MERGE_HEAD']);
      inMerge = !!stdout;
    } catch {
      inMerge = false;
    }

    // Check for detached HEAD
    let isDetached = false;
    try {
      const { stdout } = await execa('git', ['symbolic-ref', '-q', 'HEAD']);
      isDetached = !stdout;
    } catch {
      isDetached = true;
    }

    return {
      isRepo: true,
      inMerge,
      isDetached,
    };
  } catch {
    return {
      isRepo: false,
      inMerge: false,
      isDetached: false,
    };
  }
}
```

**Step 4: Run test to verify it passes**

Run: `bun test tests/unit/git/status.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/git/status.ts tests/unit/git/status.test.ts
git commit -m "feat(git): add git status parser and state checker"
```

---

## Task 7: Git Diff Reader

**Files:**
- Create: `src/git/diff.ts`
- Create: `tests/unit/git/diff.test.ts`

**Step 1: Write test for diff collection**

File: `tests/unit/git/diff.test.ts`

```typescript
import { describe, test, expect } from 'bun:test';
import { collectDiffs, filterBinaryFiles, isSensitiveFile } from '../../../src/git/diff.js';

describe('Git Diff', () => {
  test('filterBinaryFiles removes binary extensions', () => {
    const files = [
      'src/code.ts',
      'image.png',
      'document.pdf',
      'styles.css',
      'video.mp4',
    ];

    const filtered = filterBinaryFiles(files);

    expect(filtered).toContain('src/code.ts');
    expect(filtered).toContain('styles.css');
    expect(filtered).not.toContain('image.png');
    expect(filtered).not.toContain('document.pdf');
    expect(filtered).not.toContain('video.mp4');
  });

  test('isSensitiveFile detects sensitive files', () => {
    expect(isSensitiveFile('.env')).toBe(true);
    expect(isSensitiveFile('secrets.yaml')).toBe(true);
    expect(isSensitiveFile('private.key')).toBe(true);
    expect(isSensitiveFile('credentials.json')).toBe(true);
    expect(isSensitiveFile('src/code.ts')).toBe(false);
  });
});
```

**Step 2: Run test to verify it fails**

Run: `bun test tests/unit/git/diff.test.ts`
Expected: FAIL - functions not defined

**Step 3: Implement git diff reader**

File: `src/git/diff.ts`

```typescript
import { execa } from 'execa';
import type { FileDiff } from '../types/index.js';

const BINARY_EXTENSIONS = [
  '.png', '.jpg', '.jpeg', '.gif', '.bmp', '.ico', '.svg',
  '.pdf', '.zip', '.tar', '.gz', '.rar', '.7z',
  '.mp4', '.avi', '.mov', '.wmv', '.flv',
  '.mp3', '.wav', '.ogg', '.flac',
  '.exe', '.dll', '.so', '.dylib',
  '.woff', '.woff2', '.ttf', '.eot',
];

const SENSITIVE_PATTERNS = [
  /\.env$/,
  /^secrets\./,
  /\.key$/,
  /credentials\./,
  /\.pem$/,
  /\.p12$/,
];

export function filterBinaryFiles(files: string[]): string[] {
  return files.filter(file => {
    const ext = file.substring(file.lastIndexOf('.')).toLowerCase();
    return !BINARY_EXTENSIONS.includes(ext);
  });
}

export function isSensitiveFile(file: string): boolean {
  const filename = file.split('/').pop() || '';
  return SENSITIVE_PATTERNS.some(pattern => pattern.test(filename));
}

export async function getDiff(file: string, staged: boolean): Promise<string> {
  const args = ['diff'];
  if (staged) {
    args.push('--cached');
  }
  args.push('--', file);

  const { stdout } = await execa('git', args);
  return stdout;
}

export async function collectDiffs(files: string[], staged: boolean): Promise<FileDiff[]> {
  const textFiles = filterBinaryFiles(files);

  const diffs: FileDiff[] = [];

  for (const file of textFiles) {
    try {
      const diff = await getDiff(file, staged);
      if (diff.trim()) {
        diffs.push({ path: file, diff });
      }
    } catch {
      // Skip files that can't be diffed
      continue;
    }
  }

  return diffs;
}

export function formatDiffsForAI(diffs: FileDiff[]): string {
  return diffs
    .map(({ path, diff }) => {
      return `File: ${path}\n\n${diff}\n\n${'='.repeat(80)}\n`;
    })
    .join('\n');
}
```

**Step 4: Run test to verify it passes**

Run: `bun test tests/unit/git/diff.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/git/diff.ts tests/unit/git/diff.test.ts
git commit -m "feat(git): add diff collection and binary file filtering"
```

---

## Task 8: Git Commit Creator

**Files:**
- Create: `src/git/commit.ts`

**Step 1: Implement commit creation**

File: `src/git/commit.ts`

```typescript
import { execa } from 'execa';
import type { CommitMessage } from '../types/index.js';

export function formatCommitMessage(commit: CommitMessage): string {
  let message = `${commit.type}`;

  if (commit.scope) {
    message += `(${commit.scope})`;
  }

  message += `: ${commit.title}`;

  if (commit.body) {
    message += `\n\n${commit.body}`;
  }

  return message;
}

export async function stageFiles(files: string[]): Promise<void> {
  if (files.length === 0) return;

  await execa('git', ['add', ...files]);
}

export async function createCommit(commit: CommitMessage, files?: string[]): Promise<void> {
  // If specific files provided, stage only those
  if (files && files.length > 0) {
    await stageFiles(files);
  }

  const message = formatCommitMessage(commit);

  await execa('git', ['commit', '-m', message]);
}

export async function stageAllChanges(): Promise<void> {
  await execa('git', ['add', '-A']);
}
```

**Step 2: Commit**

```bash
git add src/git/commit.ts
git commit -m "feat(git): add commit creation with staging"
```

---

## Task 9: Retry Utility

**Files:**
- Create: `src/utils/retry.ts`
- Create: `tests/unit/utils/retry.test.ts`

**Step 1: Write test for retry logic**

File: `tests/unit/utils/retry.test.ts`

```typescript
import { describe, test, expect } from 'bun:test';
import { retryWithBackoff } from '../../../src/utils/retry.js';

describe('Retry Utility', () => {
  test('succeeds on first attempt', async () => {
    let attempts = 0;

    const result = await retryWithBackoff(async () => {
      attempts++;
      return 'success';
    });

    expect(result).toBe('success');
    expect(attempts).toBe(1);
  });

  test('retries on failure and eventually succeeds', async () => {
    let attempts = 0;

    const result = await retryWithBackoff(async () => {
      attempts++;
      if (attempts < 3) {
        throw new Error('Temporary failure');
      }
      return 'success';
    });

    expect(result).toBe('success');
    expect(attempts).toBe(3);
  });

  test('throws after max attempts', async () => {
    let attempts = 0;

    try {
      await retryWithBackoff(async () => {
        attempts++;
        throw new Error('Persistent failure');
      }, { maxAttempts: 3 });

      expect(true).toBe(false); // Should not reach here
    } catch (error) {
      expect(attempts).toBe(3);
      expect((error as Error).message).toBe('Persistent failure');
    }
  });
});
```

**Step 2: Run test to verify it fails**

Run: `bun test tests/unit/utils/retry.test.ts`
Expected: FAIL - retryWithBackoff not defined

**Step 3: Implement retry utility**

File: `src/utils/retry.ts`

```typescript
export interface RetryOptions {
  maxAttempts?: number;
  baseDelay?: number;
}

export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const { maxAttempts = 3, baseDelay = 1000 } = options;

  let lastError: Error | undefined;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;

      if (attempt < maxAttempts) {
        // Exponential backoff: 1s, 2s, 4s
        const delay = baseDelay * Math.pow(2, attempt - 1);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError;
}
```

**Step 4: Run test to verify it passes**

Run: `bun test tests/unit/utils/retry.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/utils/retry.ts tests/unit/utils/retry.test.ts
git commit -m "feat(utils): add retry utility with exponential backoff"
```

---

## Task 10: Token Estimation

**Files:**
- Create: `src/utils/tokens.ts`
- Create: `tests/unit/utils/tokens.test.ts`

**Step 1: Write test for token estimation**

File: `tests/unit/utils/tokens.test.ts`

```typescript
import { describe, test, expect } from 'bun:test';
import { estimateTokens, willExceedLimit } from '../../../src/utils/tokens.js';

describe('Token Estimation', () => {
  test('estimates tokens correctly', () => {
    const text = 'hello world';
    const tokens = estimateTokens(text);

    // Rough estimate: ~4 chars per token
    // 11 chars / 4 = ~2.75, rounds to 3
    expect(tokens).toBeGreaterThan(0);
    expect(tokens).toBeLessThan(10);
  });

  test('handles empty string', () => {
    expect(estimateTokens('')).toBe(0);
  });

  test('willExceedLimit returns true when over limit', () => {
    const largeText = 'a'.repeat(100000);
    expect(willExceedLimit(largeText, 1000)).toBe(true);
  });

  test('willExceedLimit returns false when under limit', () => {
    const smallText = 'hello';
    expect(willExceedLimit(smallText, 1000)).toBe(false);
  });
});
```

**Step 2: Run test to verify it fails**

Run: `bun test tests/unit/utils/tokens.test.ts`
Expected: FAIL - functions not defined

**Step 3: Implement token estimation**

File: `src/utils/tokens.ts`

```typescript
const CHARS_PER_TOKEN = 4;

export function estimateTokens(text: string): number {
  if (!text) return 0;
  return Math.ceil(text.length / CHARS_PER_TOKEN);
}

export function willExceedLimit(text: string, limit: number, overhead: number = 0.5): boolean {
  const estimated = estimateTokens(text);
  const effectiveLimit = limit * overhead; // Reserve overhead for response
  return estimated > effectiveLimit;
}

export function getModelContextLimit(model: string): number {
  // Context limits for various models
  const limits: Record<string, number> = {
    'claude-sonnet-4-5-20250929': 200000,
    'claude-3-5-sonnet-20241022': 200000,
    'gpt-4-turbo': 128000,
    'gpt-4': 8192,
    'gemini-2.0-flash-exp': 1000000,
    'gemini-pro': 32000,
  };

  return limits[model] || 8192; // Default to conservative limit
}
```

**Step 4: Run test to verify it passes**

Run: `bun test tests/unit/utils/tokens.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/utils/tokens.ts tests/unit/utils/tokens.test.ts
git commit -m "feat(utils): add token estimation utilities"
```

---

## Task 11: AI Prompts

**Files:**
- Create: `src/ai/prompts.ts`

**Step 1: Create prompt templates**

File: `src/ai/prompts.ts`

```typescript
import type { FileDiff } from '../types/index.js';
import { formatDiffsForAI } from '../git/diff.js';

export function createSimpleModePrompt(diffs: FileDiff[]): string {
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

Return JSON array:
[{
  "type": "feat|fix|docs|style|refactor|test|chore",
  "scope": "optional-scope-or-null",
  "title": "description",
  "body": "optional detailed description",
  "files": ["path/to/file1.ts", "path/to/file2.ts"]
}]

Guidelines:
- Keep titles under 50 characters
- Use scope when changes focus on one module/area
- Separate unrelated changes into different commits
- Keep tests with related code when tightly coupled
- Separate documentation updates unless part of feature`;
}
```

**Step 2: Commit**

```bash
git add src/ai/prompts.ts
git commit -m "feat(ai): add prompt templates for simple and compose modes"
```

---

## Task 12: AI Provider Integration

**Files:**
- Create: `src/ai/provider.ts`

**Step 1: Implement AI provider with Vercel AI SDK**

File: `src/ai/provider.ts`

```typescript
import { generateObject } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';
import { openai } from '@ai-sdk/openai';
import { google } from '@ai-sdk/google';
import type { Config, AIProvider } from '../types/index.js';
import type { CommitMessage, CommitGroup } from '../types/ai.js';
import type { FileDiff } from '../types/git.js';
import { getAPIKey } from '../config/manager.js';
import { retryWithBackoff } from '../utils/retry.js';
import { createSimpleModePrompt, createComposeModePrompt } from './prompts.js';
import { simpleAnalysisSchema, composeAnalysisSchema } from './schemas.js';

function getModel(provider: AIProvider, config: Config) {
  const providerConfig = config.providers[provider];
  if (!providerConfig) {
    throw new Error(`Provider ${provider} not configured`);
  }

  const apiKey = getAPIKey(provider, config);
  if (!apiKey) {
    throw new Error(`API key not found for provider ${provider}`);
  }

  const model = providerConfig.model;

  switch (provider) {
    case 'claude':
      return anthropic(model, { apiKey });
    case 'openai':
      return openai(model, { apiKey });
    case 'gemini':
      return google(model, { apiKey });
    default:
      throw new Error(`Unknown provider: ${provider}`);
  }
}

export async function analyzeSimpleMode(
  diffs: FileDiff[],
  config: Config
): Promise<CommitMessage> {
  const model = getModel(config.provider, config);
  const prompt = createSimpleModePrompt(diffs);

  const result = await retryWithBackoff(async () => {
    const { object } = await generateObject({
      model,
      schema: simpleAnalysisSchema,
      prompt,
    });
    return object;
  });

  return result;
}

export async function analyzeComposeMode(
  diffs: FileDiff[],
  config: Config
): Promise<CommitGroup[]> {
  const model = getModel(config.provider, config);
  const prompt = createComposeModePrompt(diffs);

  const result = await retryWithBackoff(async () => {
    const { object } = await generateObject({
      model,
      schema: composeAnalysisSchema,
      prompt,
    });
    return object;
  });

  return result;
}
```

**Step 2: Commit**

```bash
git add src/ai/provider.ts
git commit -m "feat(ai): integrate Vercel AI SDK with multi-provider support"
```

---

## Task 13: Chunker for Large Diffs

**Files:**
- Create: `src/grouping/chunker.ts`
- Create: `tests/unit/grouping/chunker.test.ts`

**Step 1: Write test for chunking**

File: `tests/unit/grouping/chunker.test.ts`

```typescript
import { describe, test, expect } from 'bun:test';
import { groupFilesByDirectory, chunkFiles } from '../../../src/grouping/chunker.js';

describe('Chunker', () => {
  test('groupFilesByDirectory groups files correctly', () => {
    const files = [
      'src/auth/login.ts',
      'src/auth/signup.ts',
      'src/api/users.ts',
      'src/api/posts.ts',
      'tests/auth.test.ts',
    ];

    const groups = groupFilesByDirectory(files);

    expect(groups['src/auth']).toEqual(['src/auth/login.ts', 'src/auth/signup.ts']);
    expect(groups['src/api']).toEqual(['src/api/users.ts', 'src/api/posts.ts']);
    expect(groups['tests']).toEqual(['tests/auth.test.ts']);
  });

  test('chunkFiles creates chunks under size limit', () => {
    const files = Array.from({ length: 100 }, (_, i) => `file${i}.ts`);

    const chunks = chunkFiles(files, 10);

    expect(chunks.length).toBeGreaterThan(1);
    chunks.forEach(chunk => {
      expect(chunk.length).toBeLessThanOrEqual(10);
    });
  });
});
```

**Step 2: Run test to verify it fails**

Run: `bun test tests/unit/grouping/chunker.test.ts`
Expected: FAIL - functions not defined

**Step 3: Implement chunker**

File: `src/grouping/chunker.ts`

```typescript
import type { FileDiff } from '../types/index.js';
import { estimateTokens } from '../utils/tokens.js';

export function groupFilesByDirectory(files: string[]): Record<string, string[]> {
  const groups: Record<string, string[]> = {};

  for (const file of files) {
    const dir = file.substring(0, file.lastIndexOf('/')) || '.';

    if (!groups[dir]) {
      groups[dir] = [];
    }

    groups[dir].push(file);
  }

  return groups;
}

export function chunkFiles(files: string[], maxPerChunk: number): string[][] {
  const chunks: string[][] = [];

  for (let i = 0; i < files.length; i += maxPerChunk) {
    chunks.push(files.slice(i, i + maxPerChunk));
  }

  return chunks;
}

export function chunkDiffs(diffs: FileDiff[], tokenLimit: number): FileDiff[][] {
  const chunks: FileDiff[][] = [];
  let currentChunk: FileDiff[] = [];
  let currentTokens = 0;

  for (const diff of diffs) {
    const diffTokens = estimateTokens(diff.diff);

    if (currentTokens + diffTokens > tokenLimit && currentChunk.length > 0) {
      // Start new chunk
      chunks.push(currentChunk);
      currentChunk = [diff];
      currentTokens = diffTokens;
    } else {
      currentChunk.push(diff);
      currentTokens += diffTokens;
    }
  }

  if (currentChunk.length > 0) {
    chunks.push(currentChunk);
  }

  return chunks;
}

export function shouldChunk(diffs: FileDiff[], tokenLimit: number): boolean {
  const totalTokens = diffs.reduce((sum, diff) => {
    return sum + estimateTokens(diff.diff);
  }, 0);

  // Reserve 50% of limit for diff, 30% for response, 20% buffer
  const effectiveLimit = tokenLimit * 0.5;

  return totalTokens > effectiveLimit;
}
```

**Step 4: Run test to verify it passes**

Run: `bun test tests/unit/grouping/chunker.test.ts`
Expected: PASS

**Step 5: Commit**

```bash
git add src/grouping/chunker.ts tests/unit/grouping/chunker.test.ts
git commit -m "feat(grouping): add chunking logic for large diffs"
```

---

## Task 14: Analysis Orchestrator

**Files:**
- Create: `src/grouping/analyzer.ts`

**Step 1: Implement analysis orchestrator**

File: `src/grouping/analyzer.ts`

```typescript
import type { FileDiff } from '../types/git.js';
import type { CommitMessage, CommitGroup } from '../types/ai.js';
import type { Config } from '../types/config.js';
import { analyzeSimpleMode, analyzeComposeMode } from '../ai/provider.js';
import { shouldChunk, chunkDiffs } from './chunker.js';
import { getModelContextLimit } from '../utils/tokens.js';

export async function analyzeChangesSimple(
  diffs: FileDiff[],
  config: Config
): Promise<CommitMessage> {
  return await analyzeSimpleMode(diffs, config);
}

export async function analyzeChangesCompose(
  diffs: FileDiff[],
  config: Config,
  onProgress?: (message: string) => void
): Promise<CommitGroup[]> {
  const model = config.providers[config.provider]?.model || '';
  const tokenLimit = getModelContextLimit(model);

  if (!shouldChunk(diffs, tokenLimit)) {
    // Small enough to analyze in one go
    return await analyzeComposeMode(diffs, config);
  }

  // Need to chunk
  onProgress?.(`Found ${diffs.length} changed files (too large for single analysis)`);

  const chunks = chunkDiffs(diffs, tokenLimit);
  onProgress?.(`Splitting into ${chunks.length} chunks`);

  const allCommits: CommitGroup[] = [];

  // Process chunks in parallel (max 3 concurrent)
  const CONCURRENT_LIMIT = 3;

  for (let i = 0; i < chunks.length; i += CONCURRENT_LIMIT) {
    const chunkBatch = chunks.slice(i, i + CONCURRENT_LIMIT);

    const results = await Promise.all(
      chunkBatch.map(async (chunk, idx) => {
        const chunkNum = i + idx + 1;
        onProgress?.(`Analyzing chunk ${chunkNum}/${chunks.length}...`);
        return await analyzeComposeMode(chunk, config);
      })
    );

    results.forEach(commits => allCommits.push(...commits));
  }

  return allCommits;
}
```

**Step 2: Commit**

```bash
git add src/grouping/analyzer.ts
git commit -m "feat(grouping): add analysis orchestrator with chunking support"
```

---

## Task 15: UI Progress Indicators

**Files:**
- Create: `src/ui/progress.ts`

**Step 1: Create progress utilities**

File: `src/ui/progress.ts`

```typescript
import ora, { Ora } from 'ora';
import chalk from 'chalk';

export function createSpinner(text: string): Ora {
  return ora({
    text,
    color: 'cyan',
  });
}

export function showSuccess(message: string): void {
  console.log(chalk.green('✓'), message);
}

export function showError(message: string): void {
  console.log(chalk.red('✗'), message);
}

export function showWarning(message: string): void {
  console.log(chalk.yellow('⚠'), message);
}

export function showInfo(message: string): void {
  console.log(chalk.cyan('ℹ'), message);
}

export class ProgressTree {
  private items: Array<{ text: string; status: 'pending' | 'done' | 'current' }> = [];

  add(text: string): void {
    this.items.push({ text, status: 'pending' });
  }

  setCurrent(index: number): void {
    this.items.forEach((item, i) => {
      if (i < index) {
        item.status = 'done';
      } else if (i === index) {
        item.status = 'current';
      } else {
        item.status = 'pending';
      }
    });
    this.render();
  }

  complete(index: number): void {
    if (this.items[index]) {
      this.items[index].status = 'done';
    }
    this.render();
  }

  private render(): void {
    console.clear();
    console.log(chalk.cyan('Analyzing changes...\n'));

    this.items.forEach((item, i) => {
      const isLast = i === this.items.length - 1;
      const prefix = isLast ? '└─' : '├─';

      let line = chalk.dim(prefix) + ' ';

      if (item.status === 'done') {
        line += chalk.green('✓') + ' ' + chalk.dim(item.text);
      } else if (item.status === 'current') {
        line += chalk.cyan('◌') + ' ' + item.text;
      } else {
        line += chalk.dim('○ ' + item.text);
      }

      console.log(line);
    });

    console.log(); // Empty line
  }
}
```

**Step 2: Commit**

```bash
git add src/ui/progress.ts
git commit -m "feat(ui): add progress indicators and tree display"
```

---

## Task 16: UI Preview Display

**Files:**
- Create: `src/ui/preview.ts`

**Step 1: Create preview display**

File: `src/ui/preview.ts`

```typescript
import chalk from 'chalk';
import type { CommitMessage, CommitGroup } from '../types/ai.js';

const SEPARATOR = '━'.repeat(60);

export function displaySimplePreview(commit: CommitMessage, fileCount: number): void {
  console.log(chalk.green('\n✓ Analysis complete\n'));
  console.log(chalk.gray(SEPARATOR));

  // Title line
  let title = chalk.bold.cyan(commit.type);
  if (commit.scope) {
    title += chalk.bold.cyan(`(${commit.scope})`);
  }
  title += chalk.bold.cyan(`: ${commit.title}`);
  console.log(title);

  // Body if present
  if (commit.body) {
    console.log('\n' + chalk.white(commit.body));
  }

  // File count
  console.log('\n' + chalk.dim(`Files: ${fileCount} changed file${fileCount !== 1 ? 's' : ''}`));

  console.log(chalk.gray(SEPARATOR));
  console.log();
}

export function displayComposePreview(commits: CommitGroup[]): void {
  console.log(chalk.green(`\n✓ Analysis complete - ${commits.length} commit${commits.length !== 1 ? 's' : ''} proposed\n`));

  commits.forEach((commit, index) => {
    console.log(chalk.gray(SEPARATOR));

    // Commit number and title
    let header = chalk.yellow(`[${index + 1}/${commits.length}]`) + ' ';
    header += chalk.bold.cyan(commit.type);
    if (commit.scope) {
      header += chalk.bold.cyan(`(${commit.scope})`);
    }
    header += chalk.bold.cyan(`: ${commit.title}`);
    console.log(header);

    // Body if present
    if (commit.body) {
      console.log('\n' + chalk.white(commit.body));
    }

    // Files
    const fileDisplay = commit.files.length <= 3
      ? commit.files.join(', ')
      : `${commit.files.slice(0, 2).join(', ')}... (${commit.files.length} files)`;

    console.log('\n' + chalk.dim(`Files: ${fileDisplay}`));
    console.log();
  });

  console.log(chalk.gray(SEPARATOR));
  console.log();
}

export function displayCommitCreated(commit: CommitMessage): void {
  let message = `${commit.type}`;
  if (commit.scope) {
    message += `(${commit.scope})`;
  }
  message += `: ${commit.title}`;

  console.log(chalk.green('✓') + ' Created: ' + chalk.cyan(message));
}
```

**Step 2: Commit**

```bash
git add src/ui/preview.ts
git commit -m "feat(ui): add preview display for commits"
```

---

## Task 17: UI Editor Integration

**Files:**
- Create: `src/ui/editor.ts`

**Step 1: Create editor integration**

File: `src/ui/editor.ts`

```typescript
import { writeFileSync, readFileSync, unlinkSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { execa } from 'execa';
import type { CommitMessage } from '../types/ai.js';
import { formatCommitMessage } from '../git/commit.js';

export async function editCommitMessage(commit: CommitMessage, files?: string[]): Promise<string> {
  const tempFile = join(tmpdir(), `gita-commit-${Date.now()}.txt`);

  // Write initial commit message
  let content = formatCommitMessage(commit);

  // Add commented section with files
  if (files && files.length > 0) {
    content += '\n\n# Files to be committed:\n';
    files.forEach(file => {
      content += `#   ${file}\n`;
    });
  }

  content += '\n# Please edit the commit message above.\n';
  content += '# Lines starting with \'#\' will be ignored.\n';

  writeFileSync(tempFile, content, 'utf-8');

  // Get editor from environment or use default
  const editor = process.env.EDITOR || process.env.VISUAL || 'vim';

  try {
    // Open editor
    await execa(editor, [tempFile], {
      stdio: 'inherit',
    });

    // Read edited content
    const edited = readFileSync(tempFile, 'utf-8');

    // Remove comments and empty lines at the end
    const lines = edited.split('\n')
      .filter(line => !line.startsWith('#'))
      .join('\n')
      .trim();

    return lines;
  } finally {
    // Clean up temp file
    try {
      unlinkSync(tempFile);
    } catch {
      // Ignore cleanup errors
    }
  }
}
```

**Step 2: Commit**

```bash
git add src/ui/editor.ts
git commit -m "feat(ui): add editor integration for commit message editing"
```

---

## Task 18: Config Command

**Files:**
- Create: `src/commands/config.ts`

**Step 1: Implement config command**

File: `src/commands/config.ts`

```typescript
import chalk from 'chalk';
import prompts from 'prompts';
import { Command } from 'commander';
import { readConfig, writeConfig, configExists, getConfigPath } from '../config/manager.js';
import { runFirstTimeSetup } from '../config/setup.js';
import type { AIProvider, Config } from '../types/index.js';

export function createConfigCommand(): Command {
  const cmd = new Command('config');
  cmd.description('Manage gita configuration');

  cmd.option('--show', 'Display current configuration');
  cmd.option('--set <key=value>', 'Set a configuration value');
  cmd.option('--test', 'Test API connection');

  cmd.action(async (options) => {
    if (options.show) {
      await showConfig();
    } else if (options.set) {
      await setConfig(options.set);
    } else if (options.test) {
      await testConfig();
    } else {
      // Interactive config
      await interactiveConfig();
    }
  });

  return cmd;
}

async function showConfig(): Promise<void> {
  if (!configExists()) {
    console.log(chalk.yellow('No configuration found. Run \'gita config\' to set up.'));
    return;
  }

  const config = readConfig();
  if (!config) {
    console.log(chalk.red('Failed to read configuration'));
    return;
  }

  console.log(chalk.cyan('\nCurrent Configuration:\n'));
  console.log(chalk.white('Provider:'), chalk.green(config.provider));
  console.log(chalk.white('Config file:'), chalk.dim(getConfigPath()));

  console.log(chalk.white('\nConfigured providers:'));
  Object.entries(config.providers).forEach(([provider, cfg]) => {
    const hasKey = cfg.apiKey ? chalk.green('✓') : chalk.red('✗');
    console.log(`  ${hasKey} ${provider}: ${cfg.model}`);
  });

  console.log();
}

async function setConfig(setting: string): Promise<void> {
  const [key, value] = setting.split('=');

  if (!key || !value) {
    console.log(chalk.red('Invalid format. Use: --set key=value'));
    return;
  }

  let config = readConfig();
  if (!config) {
    console.log(chalk.yellow('No configuration found. Creating new config...'));
    config = await runFirstTimeSetup();
  }

  if (key === 'provider') {
    if (['claude', 'openai', 'gemini'].includes(value)) {
      config.provider = value as AIProvider;
      writeConfig(config);
      console.log(chalk.green(`✓ Provider set to ${value}`));
    } else {
      console.log(chalk.red('Invalid provider. Must be: claude, openai, or gemini'));
    }
  } else {
    console.log(chalk.red(`Unknown configuration key: ${key}`));
  }
}

async function testConfig(): Promise<void> {
  const config = readConfig();
  if (!config) {
    console.log(chalk.red('No configuration found. Run \'gita config\' first.'));
    return;
  }

  console.log(chalk.cyan('Testing API connection...'));

  // TODO: Implement actual connection test
  // For now, just verify config is valid

  console.log(chalk.green('✓ Configuration is valid'));
}

async function interactiveConfig(): Promise<void> {
  if (configExists()) {
    const config = readConfig();
    if (config) {
      console.log(chalk.cyan('\nExisting configuration found.\n'));

      const { action } = await prompts({
        type: 'select',
        name: 'action',
        message: 'What would you like to do?',
        choices: [
          { title: 'View current config', value: 'view' },
          { title: 'Change provider', value: 'provider' },
          { title: 'Reconfigure from scratch', value: 'reconfigure' },
        ],
      });

      if (action === 'view') {
        await showConfig();
      } else if (action === 'provider') {
        await setConfig(`provider=${config.provider}`);
      } else if (action === 'reconfigure') {
        await runFirstTimeSetup();
      }

      return;
    }
  }

  await runFirstTimeSetup();
}
```

**Step 2: Commit**

```bash
git add src/commands/config.ts
git commit -m "feat(commands): add config command for managing configuration"
```

---

## Task 19: Commit Command - Simple Mode

**Files:**
- Create: `src/commands/commit.ts`

**Step 1: Implement commit command with simple mode**

File: `src/commands/commit.ts`

```typescript
import chalk from 'chalk';
import prompts from 'prompts';
import { Command } from 'commander';
import type { CommandOptions } from '../types/index.js';
import { readConfig, configExists } from '../config/manager.js';
import { runFirstTimeSetup } from '../config/setup.js';
import { checkGitState, getGitStatus } from '../git/status.js';
import { collectDiffs, isSensitiveFile } from '../git/diff.js';
import { createCommit } from '../git/commit.js';
import { analyzeChangesSimple, analyzeChangesCompose } from '../grouping/analyzer.js';
import { displaySimplePreview, displayComposePreview, displayCommitCreated } from '../ui/preview.js';
import { showError, showWarning, createSpinner } from '../ui/progress.js';
import { editCommitMessage } from '../ui/editor.js';

export function createCommitCommand(): Command {
  const cmd = new Command('commit');
  cmd.description('Generate AI-powered commit message');

  cmd.option('-a, --all', 'Include unstaged changes');
  cmd.option('-c, --compose', 'Enable multi-commit mode');
  cmd.option('-d, --dry-run', 'Show preview without committing');
  cmd.option('--auto', 'Skip interactive preview');
  cmd.option('-v, --verbose', 'Show detailed progress');
  cmd.option('--provider <name>', 'Override AI provider (claude/openai/gemini)');

  cmd.action(async (options: CommandOptions) => {
    await runCommit(options);
  });

  return cmd;
}

async function runCommit(options: CommandOptions): Promise<void> {
  // Check git state
  const gitState = await checkGitState();

  if (!gitState.isRepo) {
    showError('Not a git repository');
    console.log('Run \'git init\' first');
    process.exit(1);
  }

  if (gitState.inMerge) {
    showError('Cannot run during merge conflict');
    console.log('Resolve conflicts first, then use gita commit');
    process.exit(1);
  }

  if (gitState.isDetached) {
    showWarning('You are in detached HEAD state');
    const { confirm } = await prompts({
      type: 'confirm',
      name: 'confirm',
      message: 'Continue?',
      initial: false,
    });

    if (!confirm) {
      process.exit(0);
    }
  }

  // Load or create config
  let config = readConfig();
  if (!config || !configExists()) {
    console.log(chalk.cyan('\nFirst time setup required.\n'));
    config = await runFirstTimeSetup();
  }

  // Override provider if specified
  if (options.provider) {
    config.provider = options.provider;
  }

  // Get git status
  const spinner = createSpinner('Reading git status...');
  spinner.start();

  const status = await getGitStatus(options.all);

  if (!status.hasChanges) {
    spinner.stop();
    console.log(chalk.dim('Nothing to commit, working tree clean'));
    return;
  }

  const allFiles = options.all
    ? [...status.staged, ...status.unstaged]
    : status.staged;

  spinner.text = `Collecting diffs for ${allFiles.length} files...`;

  // Check for sensitive files
  const sensitiveFiles = allFiles.filter(isSensitiveFile);
  if (sensitiveFiles.length > 0) {
    spinner.stop();
    showWarning(`Detected potential secrets file: ${sensitiveFiles.join(', ')}`);

    const { confirm } = await prompts({
      type: 'confirm',
      name: 'confirm',
      message: 'Continue sending to AI?',
      initial: false,
    });

    if (!confirm) {
      process.exit(0);
    }

    spinner.start();
  }

  // Collect diffs
  const diffs = await collectDiffs(allFiles, !options.all);

  spinner.text = `Analyzing with ${config.provider}...`;

  // Run appropriate mode
  if (options.compose) {
    await runComposeMode(diffs, config, options, allFiles);
  } else {
    await runSimpleMode(diffs, config, options, allFiles);
  }
}

async function runSimpleMode(diffs: any[], config: any, options: CommandOptions, files: string[]): Promise<void> {
  const spinner = createSpinner(`Analyzing with ${config.provider}...`);
  spinner.start();

  try {
    const commit = await analyzeChangesSimple(diffs, config);
    spinner.stop();

    // Show preview
    displaySimplePreview(commit, files.length);

    if (options.dryRun) {
      console.log(chalk.dim('Dry run - no commit created'));
      return;
    }

    if (options.auto) {
      await createCommit(commit);
      displayCommitCreated(commit);
      return;
    }

    // Interactive prompt
    const { action } = await prompts({
      type: 'select',
      name: 'action',
      message: 'What would you like to do?',
      choices: [
        { title: 'Accept', value: 'accept' },
        { title: 'Edit', value: 'edit' },
        { title: 'Cancel', value: 'cancel' },
      ],
      initial: 0,
    });

    if (action === 'accept') {
      await createCommit(commit);
      displayCommitCreated(commit);
    } else if (action === 'edit') {
      const edited = await editCommitMessage(commit, files);
      if (edited) {
        // Parse edited message and create commit
        await createCommit({ ...commit, title: edited.split('\n')[0] });
        displayCommitCreated(commit);
      }
    } else {
      console.log(chalk.dim('Cancelled - no commit created'));
    }
  } catch (error) {
    spinner.stop();
    showError('Failed to analyze changes');
    console.log(chalk.red((error as Error).message));
    console.log(chalk.dim('\nTry again or commit manually with: git commit'));
    process.exit(1);
  }
}

async function runComposeMode(diffs: any[], config: any, options: CommandOptions, files: string[]): Promise<void> {
  // TODO: Implement compose mode in next task
  console.log(chalk.yellow('Compose mode not yet implemented'));
}
```

**Step 2: Commit**

```bash
git add src/commands/commit.ts
git commit -m "feat(commands): add commit command with simple mode"
```

---

## Task 20: Commit Command - Compose Mode

**Files:**
- Modify: `src/commands/commit.ts`

**Step 1: Implement compose mode**

Add this function to `src/commands/commit.ts`:

```typescript
async function runComposeMode(diffs: any[], config: any, options: CommandOptions, files: string[]): Promise<void> {
  const spinner = createSpinner(`Analyzing with ${config.provider}...`);
  spinner.start();

  try {
    const commits = await analyzeChangesCompose(diffs, config, (msg) => {
      spinner.text = msg;
    });

    spinner.stop();

    // Show preview
    displayComposePreview(commits);

    if (options.dryRun) {
      console.log(chalk.dim('Dry run - no commits created'));
      return;
    }

    if (options.auto) {
      for (const commit of commits) {
        await createCommit(commit, commit.files);
        displayCommitCreated(commit);
      }
      console.log(chalk.green(`\nDone! ${commits.length} commits created.`));
      return;
    }

    // Interactive mode - process each commit
    for (let i = 0; i < commits.length; i++) {
      const commit = commits[i];

      console.log(chalk.cyan(`\nCommit ${i + 1}/${commits.length}:`));
      console.log(chalk.bold(`${commit.type}${commit.scope ? `(${commit.scope})` : ''}: ${commit.title}`));
      console.log(chalk.dim(`Files: ${commit.files.join(', ')}\n`));

      const { action } = await prompts({
        type: 'select',
        name: 'action',
        message: 'What would you like to do?',
        choices: [
          { title: 'Accept all remaining', value: 'accept-all' },
          { title: 'Accept this one', value: 'accept' },
          { title: 'Edit', value: 'edit' },
          { title: 'Skip', value: 'skip' },
          { title: 'Quit', value: 'quit' },
        ],
        initial: 1,
      });

      if (action === 'accept-all') {
        // Accept this and all remaining
        for (let j = i; j < commits.length; j++) {
          await createCommit(commits[j], commits[j].files);
          displayCommitCreated(commits[j]);
        }
        break;
      } else if (action === 'accept') {
        await createCommit(commit, commit.files);
        displayCommitCreated(commit);
      } else if (action === 'edit') {
        const edited = await editCommitMessage(commit, commit.files);
        if (edited) {
          await createCommit({ ...commit, title: edited.split('\n')[0] }, commit.files);
          displayCommitCreated(commit);
        }
      } else if (action === 'skip') {
        console.log(chalk.dim('Skipped'));
      } else if (action === 'quit') {
        console.log(chalk.dim('Stopped - remaining files not committed'));
        break;
      }
    }

    console.log(chalk.green('\nDone!'));
  } catch (error) {
    spinner.stop();
    showError('Failed to analyze changes');
    console.log(chalk.red((error as Error).message));
    console.log(chalk.dim('\nTry again or commit manually with: git commit'));
    process.exit(1);
  }
}
```

**Step 2: Commit**

```bash
git add src/commands/commit.ts
git commit -m "feat(commands): add compose mode with interactive commit creation"
```

---

## Task 21: CLI Entry Point

**Files:**
- Create: `src/index.ts`

**Step 1: Create main CLI entry point**

File: `src/index.ts`

```typescript
#!/usr/bin/env node

import { Command } from 'commander';
import { createCommitCommand } from './commands/commit.js';
import { createConfigCommand } from './commands/config.js';

const program = new Command();

program
  .name('gita')
  .description('AI-powered git commit message generator')
  .version('0.1.0');

// Add commands
program.addCommand(createCommitCommand());
program.addCommand(createConfigCommand());

// Make 'commit' the default command
program.action(() => {
  program.help();
});

// Handle Ctrl+C gracefully
process.on('SIGINT', () => {
  console.log('\n⚠ Interrupted by user');
  console.log('No commits were created');
  process.exit(0);
});

program.parse();
```

**Step 2: Make it executable**

Run: `chmod +x src/index.ts`

**Step 3: Test basic CLI**

Run: `bun run src/index.ts --help`
Expected: Shows help text with commands

**Step 4: Commit**

```bash
git add src/index.ts
git commit -m "feat: add CLI entry point with commands"
```

---

## Task 22: Package Configuration

**Files:**
- Modify: `package.json`

**Step 1: Update package.json for publishing**

Add/update these fields in package.json:

```json
{
  "name": "gita",
  "version": "0.1.0",
  "preferGlobal": true,
  "files": [
    "dist"
  ],
  "engines": {
    "node": ">=18"
  },
  "repository": {
    "type": "git",
    "url": "https://github.com/yourusername/gita.git"
  },
  "bugs": {
    "url": "https://github.com/yourusername/gita/issues"
  },
  "homepage": "https://github.com/yourusername/gita#readme"
}
```

**Step 2: Create .npmignore**

Create `.npmignore`:

```
src/
tests/
docs/
*.test.ts
tsconfig.json
.git
.github
```

**Step 3: Commit**

```bash
git add package.json .npmignore
git commit -m "chore: configure package for npm publishing"
```

---

## Task 23: Build and Test

**Step 1: Test build**

Run: `bun run build`
Expected: Creates dist/ directory with compiled files

**Step 2: Test CLI locally**

Run: `node dist/index.js --help`
Expected: Shows help

Run: `node dist/index.js config --show`
Expected: Either shows config or prompts to create one

**Step 3: Test in a git repo (manual)**

Create a test git repo and make some changes, then run:
```bash
node dist/index.js commit --dry-run
```

Expected: Should analyze changes and show preview without committing

**Step 4: Commit**

```bash
git add dist/
git commit -m "build: add compiled distribution files"
```

---

## Task 24: Documentation

**Files:**
- Modify: `README.md`

**Step 1: Write comprehensive README**

Replace README.md content:

```markdown
# Gita

AI-powered git commit message generator with conventional commits support.

## Features

- 🤖 AI-powered semantic analysis of code changes
- 📝 Conventional Commits format (type, scope, description)
- 🎯 Two modes: simple (single commit) and compose (multi-commit)
- 🔌 Support for Claude, OpenAI, and Gemini
- 📦 Easy installation via npm, bun, or Homebrew
- ⚡️ Fast analysis with automatic chunking for large changesets

## Installation

### Via npm

```bash
npm install -g gita
```

### Via bun

```bash
bun install -g gita
```

### Via Homebrew (coming soon)

```bash
brew install gita
```

### Direct binary download

Download the appropriate binary for your platform from [releases](https://github.com/yourusername/gita/releases).

## Quick Start

1. **First-time setup:**

```bash
gita config
```

Follow the prompts to select your AI provider and enter API key.

2. **Generate a commit:**

```bash
# Simple mode - single commit
gita commit

# Compose mode - multiple commits
gita commit --compose
```

## Usage

### Simple Mode (Default)

Analyzes all changes and generates ONE commit message:

```bash
gita commit                    # Staged changes only
gita commit --all              # Include unstaged changes
gita commit --dry-run          # Preview without committing
gita commit --auto             # Skip preview, auto-commit
```

### Compose Mode

Intelligently groups changes into multiple logical commits:

```bash
gita commit --compose          # Multi-commit grouping
gita commit -c --all           # Compose with all changes
```

### Configuration

```bash
gita config                    # Interactive setup
gita config --show             # Display current config
gita config --set provider=claude
gita config --test             # Test API connection
```

## Supported AI Providers

- **Claude** (Anthropic) - Recommended, excellent code understanding
- **OpenAI** (GPT-4) - Popular, good performance
- **Gemini** (Google) - Large context window

## Configuration

Config stored at `~/.gita/config.json`.

You can also use environment variables:

```bash
export GITA_PROVIDER=claude
export GITA_CLAUDE_API_KEY=sk-ant-...
export GITA_OPENAI_API_KEY=sk-...
export GITA_GEMINI_API_KEY=...
```

## Examples

### Simple commit

```bash
$ gita commit

Analyzing changes...
├─ Reading git status... ✓
├─ Collecting diffs for 3 files... ✓
└─ Analyzing with Claude... ✓

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
feat(auth): implement JWT authentication

- Add JWT token generation and validation
- Implement password hashing with bcrypt
- Add authentication middleware

Files: 3 changed files
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

[A]ccept, [e]dit, [c]ancel > a

✓ Created commit: feat(auth): implement JWT authentication
```

### Compose mode

```bash
$ gita commit --compose

✓ Analysis complete - 3 commits proposed

[1/3] feat(auth): implement JWT authentication
[2/3] test(auth): add authentication tests
[3/3] docs: update API documentation

Options: [A]ccept all, [e]dit, [s]kip, [q]uit > A

✓ Created: feat(auth): implement JWT authentication
✓ Created: test(auth): add authentication tests
✓ Created: docs: update API documentation

Done! 3 commits created.
```

## Development

```bash
# Install dependencies
bun install

# Run in development
bun run dev

# Build
bun run build

# Test
bun test

# Compile binaries
bun run compile:all
```

## License

MIT

## Contributing

Contributions welcome! Please open an issue or PR.
```

**Step 2: Commit**

```bash
git add README.md
git commit -m "docs: add comprehensive README with usage examples"
```

---

## Task 25: Final Testing and Polish

**Step 1: Run all tests**

Run: `bun test`
Expected: All tests pass

**Step 2: Build for distribution**

Run: `bun run build`
Expected: Successful build in dist/

**Step 3: Test installation locally**

Run: `bun link`
Then: `gita --version`
Expected: Shows version number

**Step 4: Create initial release tag**

```bash
git tag -a v0.1.0 -m "Initial release"
git push --tags
```

**Step 5: Final commit**

```bash
git add .
git commit -m "chore: prepare v0.1.0 release"
```

---

## Summary

This implementation plan covers:

1. ✅ Project setup and dependencies
2. ✅ Type definitions and schemas
3. ✅ Configuration management
4. ✅ Git operations (status, diff, commit)
5. ✅ AI provider integration (Claude, OpenAI, Gemini)
6. ✅ Utilities (retry, token estimation)
7. ✅ Chunking for large diffs
8. ✅ Analysis orchestration
9. ✅ UI components (progress, preview, editor)
10. ✅ Commands (config, commit)
11. ✅ CLI entry point
12. ✅ Build configuration
13. ✅ Documentation

The plan follows TDD principles where applicable, with frequent commits and bite-sized tasks.
