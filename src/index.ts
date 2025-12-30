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
