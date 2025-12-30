import { execa } from 'execa';

export function formatCommitMessage(message: string): string {
  // Ensure message is properly formatted
  return message.trim();
}

export async function stageFiles(files: string[]): Promise<void> {
  if (files.length === 0) {
    return;
  }

  try {
    await execa('git', ['add', '--', ...files]);
  } catch (error) {
    throw new Error(`Failed to stage files: ${error}`);
  }
}

export async function createCommit(message: string): Promise<void> {
  const formattedMessage = formatCommitMessage(message);

  if (!formattedMessage) {
    throw new Error('Commit message cannot be empty');
  }

  try {
    await execa('git', ['commit', '-m', formattedMessage]);
  } catch (error) {
    throw new Error(`Failed to create commit: ${error}`);
  }
}

export async function stageAllChanges(): Promise<void> {
  try {
    await execa('git', ['add', '-A']);
  } catch (error) {
    throw new Error(`Failed to stage all changes: ${error}`);
  }
}

export async function unstageAllFiles(): Promise<void> {
  try {
    await execa('git', ['reset', 'HEAD']);
  } catch (error) {
    throw new Error(`Failed to unstage files: ${error}`);
  }
}
