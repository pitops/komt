import { writeFileSync, readFileSync, unlinkSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { execa } from 'execa';
import type { CommitMessage } from '../types/ai.js';
import { formatCommitMessage } from './preview.js';

export async function openEditor(commit: CommitMessage, files: string[]): Promise<string> {
  // Format commit message
  const message = formatCommitMessage(commit);

  // Create temp file
  const tempFile = join(tmpdir(), `gita-commit-${Date.now()}.txt`);

  // Write commit message with commented file list
  const content = [
    message,
    '',
    '# Please edit the commit message above.',
    '# Lines starting with # will be ignored.',
    '#',
    '# Files to be committed:',
    ...files.map((file) => `#   ${file}`),
  ].join('\n');

  writeFileSync(tempFile, content, 'utf-8');

  try {
    // Get editor from environment
    const editor = process.env.EDITOR || process.env.VISUAL || 'vim';

    // Open editor
    await execa(editor, [tempFile], {
      stdio: 'inherit',
    });

    // Read edited content
    const edited = readFileSync(tempFile, 'utf-8');

    // Remove comments and empty lines
    const cleaned = edited
      .split('\n')
      .filter((line) => !line.startsWith('#'))
      .join('\n')
      .trim();

    return cleaned;
  } finally {
    // Clean up temp file
    try {
      unlinkSync(tempFile);
    } catch {
      // Ignore cleanup errors
    }
  }
}
