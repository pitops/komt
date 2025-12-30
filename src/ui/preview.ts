import chalk from 'chalk';
import type { CommitMessage, CommitGroup } from '../types/ai.js';
import { drawSeparator } from './progress.js';

export function formatCommitMessage(commit: CommitMessage): string {
  const { type, scope, title, body } = commit;

  let firstLine = type;
  if (scope) {
    firstLine += `(${scope})`;
  }
  firstLine += `: ${title}`;

  if (body) {
    return `${firstLine}\n\n${body}`;
  }

  return firstLine;
}

export function previewSimpleCommit(commit: CommitMessage, fileCount: number): void {
  drawSeparator();

  const formatted = formatCommitMessage(commit);
  const lines = formatted.split('\n');

  // Highlight first line (title)
  console.log(chalk.bold.white(lines[0]));

  // Show body if present
  if (lines.length > 1) {
    console.log();
    lines.slice(2).forEach((line) => {
      console.log(chalk.gray(line));
    });
  }

  console.log();
  console.log(chalk.dim(`Files: ${fileCount} changed files`));
  drawSeparator();
}

export function previewComposeCommits(commits: CommitGroup[]): void {
  console.log();
  console.log(chalk.green(`✓ Analysis complete - ${commits.length} commits proposed`));
  console.log();

  commits.forEach((commit, index) => {
    drawSeparator();

    const formatted = formatCommitMessage(commit);
    const lines = formatted.split('\n');

    // Show commit number and title
    console.log(chalk.bold.white(`[${index + 1}/${commits.length}] ${lines[0]}`));

    // Show body if present
    if (lines.length > 1) {
      console.log();
      lines.slice(2).forEach((line) => {
        console.log(chalk.gray(line));
      });
    }

    // Show files
    console.log();
    const fileDisplay = commit.files.length <= 3
      ? commit.files.join(', ')
      : `${commit.files.slice(0, 3).join(', ')}... (${commit.files.length} files)`;
    console.log(chalk.dim(`Files: ${fileDisplay}`));
  });

  drawSeparator();
}
