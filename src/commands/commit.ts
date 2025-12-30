import chalk from 'chalk';
import prompts from 'prompts';
import { Command } from 'commander';
import { getGitStatus, checkGitState } from '../git/status.js';
import { collectDiffs } from '../git/diff.js';
import { stageFiles, createCommit, stageAllChanges, unstageAllFiles, stashUnstagedFiles, popStash } from '../git/commit.js';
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

    // Handle different modes
    if (options.compose) {
      // Compose mode has special handling
      if (options.all) {
        // Compose with -a: stage everything first, then collect staged diffs
        await stageAllChanges();
        const newStatus = await getGitStatus();
        const diffs = await collectDiffs(newStatus.staged, true);

        if (diffs.length === 0) {
          console.log(chalk.yellow('No analyzable changes found'));
          return;
        }

        await runComposeMode(diffs, config, options, false); // false = no stash needed
      } else {
        // Compose without -a: only staged files, stash unstaged
        if (gitState === 'has-changes') {
          console.log(chalk.yellow('No staged changes. Use -a to stage all changes, or stage files manually.'));
          return;
        }

        const diffs = await collectDiffs(status.staged, true);

        if (diffs.length === 0) {
          console.log(chalk.yellow('No analyzable changes found'));
          return;
        }

        // Check if there are unstaged files to stash
        const hasUnstaged = status.unstaged.length > 0 || status.untracked.length > 0;
        await runComposeMode(diffs, config, options, hasUnstaged);
      }
    } else {
      // Simple mode: standard flow
      if (options.all) {
        await stageAllChanges();
      } else if (gitState === 'has-changes') {
        console.log(chalk.yellow('No staged changes. Use -a to stage all changes, or stage files manually.'));
        return;
      }

      const newStatus = await getGitStatus();
      const diffs = await collectDiffs(newStatus.staged, true);

      if (diffs.length === 0) {
        console.log(chalk.yellow('No analyzable changes found'));
        return;
      }

      await runSimpleMode(diffs, config, options);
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
  options: { edit?: boolean; yes?: boolean },
  shouldStash: boolean
): Promise<void> {
  // Show progress
  showProgress('Analyzing changes and composing commits...');

  let hasStash = false;

  try {
    // Analyze and group changes
    const commits = await orchestrateComposeMode(diffs, config);

    if (commits.length === 0) {
      console.log(chalk.yellow('\nNo commits could be composed from the changes'));
      return;
    }

    // Preview all commits
    previewComposeCommits(commits);

    // Stash unstaged files if needed (to preserve work in progress)
    if (shouldStash) {
      hasStash = await stashUnstagedFiles();
      if (hasStash) {
        console.log(chalk.dim('(Stashed unstaged files temporarily)'));
      }
    }

    // Unstage all files before we start creating individual commits
    await unstageAllFiles();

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

      // Stage only this commit's files
      await stageFiles(commit.files);

      // Create commit
      await createCommit(finalMessage);
      console.log(chalk.green('✓ Commit created'));

      // Unstage any remaining files for the next iteration
      await unstageAllFiles();
    }

    console.log(chalk.green('\n✓ All commits processed successfully'));

    // Restore stashed files if we stashed any
    if (hasStash) {
      await popStash();
      console.log(chalk.dim('(Restored unstaged files)'));
    }
  } catch (error) {
    // Try to restore stash even if there was an error
    if (hasStash) {
      try {
        await popStash();
        console.log(chalk.dim('(Restored unstaged files)'));
      } catch (stashError) {
        console.log(chalk.yellow('\nWarning: Failed to restore stashed files. Run "git stash pop" manually.'));
      }
    }
    throw error;
  }
}
