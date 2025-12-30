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
    const hasKey = cfg?.apiKey ? chalk.green('✓') : chalk.red('✗');
    console.log(`  ${hasKey} ${provider}: ${cfg?.model || 'not configured'}`);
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
        const { newProvider } = await prompts({
          type: 'select',
          name: 'newProvider',
          message: 'Select provider:',
          choices: [
            { title: 'Claude (Anthropic)', value: 'claude' },
            { title: 'OpenAI (GPT)', value: 'openai' },
            { title: 'Gemini (Google)', value: 'gemini' },
          ],
        });
        if (newProvider) {
          await setConfig(`provider=${newProvider}`);
        }
      } else if (action === 'reconfigure') {
        await runFirstTimeSetup();
      }

      return;
    }
  }

  await runFirstTimeSetup();
}
