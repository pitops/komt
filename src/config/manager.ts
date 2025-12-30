import { homedir } from 'os';
import { join } from 'path';
import { existsSync, mkdirSync, readFileSync, writeFileSync, chmodSync } from 'fs';
import type { Config, AIProvider } from '../types/index.js';

export function getConfigDir(): string {
  return join(homedir(), '.komt');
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
    claude: ['KOMT_CLAUDE_API_KEY', 'KOMT_API_KEY'],
    openai: ['KOMT_OPENAI_API_KEY', 'KOMT_API_KEY'],
    gemini: ['KOMT_GEMINI_API_KEY', 'KOMT_API_KEY'],
  };

  for (const envVar of envVars[provider]) {
    const key = process.env[envVar];
    if (key) return key;
  }

  // Fall back to config file
  return config.providers[provider]?.apiKey ?? null;
}

export function getProviderFromEnv(): AIProvider | null {
  const provider = process.env.KOMT_PROVIDER;
  if (provider && ['claude', 'openai', 'gemini'].includes(provider)) {
    return provider as AIProvider;
  }
  return null;
}
