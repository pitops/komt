import { execa } from 'execa';
import type { FileDiff } from '../types/index.js';

const BINARY_INDICATORS = ['Binary files', 'GIT binary patch'];

const SENSITIVE_PATTERNS = [
  /\.env/i,
  /credentials/i,
  /secrets/i,
  /\.pem$/,
  /\.key$/,
  /id_rsa/,
  /\.pgp$/,
];

export function filterBinaryFiles(diffs: FileDiff[]): FileDiff[] {
  return diffs.filter((diff) => {
    return !BINARY_INDICATORS.some((indicator) => diff.diff.includes(indicator));
  });
}

export function isSensitiveFile(path: string): boolean {
  return SENSITIVE_PATTERNS.some((pattern) => pattern.test(path));
}

export async function getDiff(filePath: string, staged: boolean = false): Promise<string> {
  try {
    const args = ['diff'];
    if (staged) {
      args.push('--cached');
    }
    args.push('--', filePath);

    const { stdout } = await execa('git', args);
    return stdout;
  } catch (error) {
    return '';
  }
}

export async function collectDiffs(files: string[], staged: boolean = false): Promise<FileDiff[]> {
  const diffs: FileDiff[] = [];

  for (const file of files) {
    if (isSensitiveFile(file)) {
      continue; // Skip sensitive files
    }

    const diff = await getDiff(file, staged);
    if (diff) {
      diffs.push({ path: file, diff });
    }
  }

  return filterBinaryFiles(diffs);
}

export function formatDiffsForAI(diffs: FileDiff[]): string {
  if (diffs.length === 0) {
    return '';
  }

  return diffs
    .map((diff) => {
      return `\`\`\`diff ${diff.path}\n${diff.diff}\n\`\`\``;
    })
    .join('\n\n');
}
