import prompts from 'prompts';
import chalk from 'chalk';
import type { Config, AIProvider } from '../types/index.js';
import { writeConfig } from './manager.js';

const MODEL_DEFAULTS: Record<AIProvider, string> = {
  claude: 'claude-3-7-sonnet-20250219',
  openai: 'gpt-4o',
  gemini: 'gemini-2.0-flash-exp',
};

export async function runFirstTimeSetup(): Promise<Config> {
  console.log(chalk.blue.bold('\n🎉 Welcome to gita!\n'));
  console.log(chalk.dim('Let\'s set up your AI provider for generating commit messages.\n'));

  // Provider selection
  const { provider } = await prompts({
    type: 'select',
    name: 'provider',
    message: 'Select your AI provider:',
    choices: [
      { title: 'Claude (Anthropic)', value: 'claude' },
      { title: 'OpenAI (GPT)', value: 'openai' },
      { title: 'Gemini (Google)', value: 'gemini' },
    ],
    initial: 0,
  });

  if (!provider) {
    console.log(chalk.yellow('\nSetup cancelled.'));
    process.exit(0);
  }

  // API key input
  const { apiKey } = await prompts({
    type: 'password',
    name: 'apiKey',
    message: `Enter your ${provider} API key:`,
    validate: (value) => value.length > 0 || 'API key is required',
  });

  if (!apiKey) {
    console.log(chalk.yellow('\nSetup cancelled.'));
    process.exit(0);
  }

  // Model selection with default
  const defaultModel = MODEL_DEFAULTS[provider];
  const { model } = await prompts({
    type: 'text',
    name: 'model',
    message: `Model name (default: ${defaultModel}):`,
    initial: defaultModel,
  });

  const finalModel = model || defaultModel;

  // Create config
  const config: Config = {
    provider,
    providers: {
      [provider]: {
        apiKey,
        model: finalModel,
      },
    },
  };

  // Save config
  writeConfig(config);

  // Display success
  console.log(chalk.green('\n✓ Configuration saved successfully!'));
  console.log(chalk.dim(`Config location: ~/.gita/config.json\n`));
  console.log(chalk.blue('Testing connection...\n'));

  // Test connection
  await testConnection(config);

  console.log(chalk.green('\n✓ Setup complete! You can now use gita to generate commit messages.\n'));

  return config;
}

export async function testConnection(config: Config): Promise<void> {
  // Placeholder for connection testing
  // This will be implemented when we add the AI providers
  console.log(chalk.dim(`Provider: ${config.provider}`));
  console.log(chalk.dim(`Model: ${config.providers[config.provider]?.model}`));
  console.log(chalk.yellow('Connection test not yet implemented'));
}
