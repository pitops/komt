import chalk from 'chalk';
import prompts from 'prompts';
import { Command } from 'commander';
import { getGitStatus, checkGitState } from '../git/status.js';
import { collectDiffs } from '../git/diff.js';
import { stageFiles, createCommit, stageAllChanges, unstageAllFiles } from '../git/commit.js';
import { readConfig, configExists } from '../config/manager.js';
import { runFirstTimeSetup } from '../config/setup.js';
import { orchestrateSimpleMode, orchestrateComposeMode } from '../grouping/analyzer.js';
import { previewSimpleCommit, previewComposeCommits, formatCommitMessage } from '../ui/preview.js';
import { openEditor } from '../ui/editor.js';
import { showProgress } from '../ui/progress.js';
import type { CommitMessage, CommitGroup } from '../types/ai.js';

export function createCommitCommand(): Command {
  const cmd = new Command('commit');
  cmd.description('Generate AI-powered commit messages');

  cmd.option('-c, --compose', 'Compose mode: split changes into multiple commits');
  cmd.option('-e, --edit', 'Open editor to modify commit message');
  cmd.option('-a, --all', 'Stage all changes before committing');
  cmd.option('-y, --yes', 'Skip confirmation prompt');

  cmd.action(async (options) => {
    await runCommit(options);
  });

  return cmd;
}

async function runCommit(options: {
  compose?: boolean;
  edit?: boolean;
  all?: boolean;
  yes?: boolean;
}): Promise<void> {
  try {
    // Check config
    if (!configExists()) {
      console.log(chalk.yellow('\nNo configuration found. Let\'s set up gita first.\n'));
      await runFirstTimeSetup();
    }

    const config = readConfig();
    if (!config) {
      console.log(chalk.red('Failed to read configuration'));
      process.exit(1);
    }

    // Get git status first
    const status = await getGitStatus();
    const gitState = checkGitState(status);

    // Check if there are changes to commit
    if (gitState === 'clean') {
      console.log(chalk.yellow('No changes to commit'));
      return;
    }

    // In compose mode with -a flag, collect all changes but don't stage yet
    // In other modes, stage everything if -a flag is used
    if (options.compose && options.all) {
      // Compose mode: collect all files but don't stage yet
      const allFiles = [...status.staged, ...status.unstaged, ...status.untracked];
      const diffs = await collectDiffs(allFiles, false);

      if (diffs.length === 0) {
        console.log(chalk.yellow('No analyzable changes found'));
        return;
      }

      await runComposeMode(diffs, config, options);
    } else {
      // Simple mode or compose without -a: use normal flow
      if (options.all) {
        await stageAllChanges();
        // Re-get status after staging
        const newStatus = await getGitStatus();
        const diffs = await collectDiffs(newStatus.staged, true);

        if (diffs.length === 0) {
          console.log(chalk.yellow('No analyzable changes found'));
          return;
        }

        if (options.compose) {
          await runComposeMode(diffs, config, options);
        } else {
          await runSimpleMode(diffs, config, options);
        }
      } else {
        // No -a flag: require staged files
        if (gitState === 'has-changes') {
          console.log(chalk.yellow('No staged changes. Use -a to stage all changes, or stage files manually.'));
          return;
        }

        const diffs = await collectDiffs(status.staged, true);

        if (diffs.length === 0) {
          console.log(chalk.yellow('No analyzable changes found'));
          return;
        }

        if (options.compose) {
          await runComposeMode(diffs, config, options);
        } else {
          await runSimpleMode(diffs, config, options);
        }
      }
    }
  } catch (error) {
    console.log(chalk.red(`\nError: ${error instanceof Error ? error.message : String(error)}`));
    process.exit(1);
  }
}

async function runSimpleMode(
  diffs: any[],
  config: any,
  options: { edit?: boolean; yes?: boolean }
): Promise<void> {
  // Show progress
  showProgress('Analyzing changes...');

  try {
    // Analyze changes
    const commit = await orchestrateSimpleMode(diffs, config);

    // Preview commit
    previewSimpleCommit(commit, diffs.length);

    // Edit if requested
    let finalMessage = formatCommitMessage(commit);
    if (options.edit) {
      const files = diffs.map((d) => d.path);
      finalMessage = await openEditor(commit, files);
    }

    // Confirm
    if (!options.yes) {
      const { confirmed } = await prompts({
        type: 'confirm',
        name: 'confirmed',
        message: 'Create this commit?',
        initial: true,
      });

      if (!confirmed) {
        console.log(chalk.yellow('\nCommit cancelled'));
        return;
      }
    }

    // Create commit
    await createCommit(finalMessage);
    console.log(chalk.green('\n✓ Commit created successfully'));
  } catch (error) {
    throw error;
  }
}

async function runComposeMode(
  diffs: any[],
  config: any,
  options: { edit?: boolean; yes?: boolean }
): Promise<void> {
  // Show progress
  showProgress('Analyzing changes and composing commits...');

  try {
    // Analyze and group changes
    const commits = await orchestrateComposeMode(diffs, config);

    if (commits.length === 0) {
      console.log(chalk.yellow('\nNo commits could be composed from the changes'));
      return;
    }

    // Preview all commits
    previewComposeCommits(commits);

    // Interactive prompt for each commit
    for (let i = 0; i < commits.length; i++) {
      const commit = commits[i];
      console.log(chalk.cyan(`\n[${i + 1}/${commits.length}] Processing commit: ${commit.type}${commit.scope ? `(${commit.scope})` : ''}: ${commit.title}`));

      // Edit if requested
      let finalMessage = formatCommitMessage(commit);
      if (options.edit) {
        finalMessage = await openEditor(commit, commit.files);
      }

      // Confirm this commit
      if (!options.yes) {
        const { action } = await prompts({
          type: 'select',
          name: 'action',
          message: 'What would you like to do with this commit?',
          choices: [
            { title: 'Create commit', value: 'create' },
            { title: 'Skip this commit', value: 'skip' },
            { title: 'Cancel all remaining commits', value: 'cancel' },
          ],
          initial: 0,
        });

        if (action === 'cancel') {
          console.log(chalk.yellow('\nRemaining commits cancelled'));
          break;
        }

        if (action === 'skip') {
          console.log(chalk.dim('Skipped'));
          continue;
        }
      }

      // Unstage all files first, then stage only this commit's files
      await unstageAllFiles();
      await stageFiles(commit.files);

      // Create commit
      await createCommit(finalMessage);
      console.log(chalk.green('✓ Commit created'));
    }

    console.log(chalk.green('\n✓ All commits processed successfully'));
  } catch (error) {
    throw error;
  }
}
