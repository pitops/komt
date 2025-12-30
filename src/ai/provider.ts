import { generateObject } from 'ai';
import { createAnthropic } from '@ai-sdk/anthropic';
import { createOpenAI } from '@ai-sdk/openai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import type { Config, AIProvider } from '../types/index.js';
import type { CommitMessage, CommitGroup } from '../types/ai.js';
import type { FileDiff } from '../types/git.js';
import { getAPIKey } from '../config/manager.js';
import { retryWithBackoff } from '../utils/retry.js';
import { createSimpleModePrompt, createComposeModePrompt } from './prompts.js';
import { simpleAnalysisSchema, composeAnalysisSchema } from './schemas.js';

function getModel(provider: AIProvider, config: Config) {
  const providerConfig = config.providers[provider];
  if (!providerConfig) {
    throw new Error(`Provider ${provider} not configured`);
  }

  const apiKey = getAPIKey(provider, config);
  if (!apiKey) {
    throw new Error(`API key not found for provider ${provider}`);
  }

  const model = providerConfig.model;

  switch (provider) {
    case 'claude':
      const anthropic = createAnthropic({ apiKey });
      return anthropic(model);
    case 'openai':
      const openai = createOpenAI({ apiKey });
      return openai(model);
    case 'gemini':
      const google = createGoogleGenerativeAI({ apiKey });
      return google(model);
  }

  // TypeScript will error here if a provider case is missing
  const _exhaustive: never = provider;
  throw new Error(`Unknown provider: ${_exhaustive}`);
}

export async function analyzeSimpleMode(
  diffs: FileDiff[],
  config: Config
): Promise<CommitMessage> {
  if (diffs.length === 0) {
    throw new Error('No changes to analyze');
  }

  const model = getModel(config.provider, config);
  const prompt = createSimpleModePrompt(diffs);

  const result = await retryWithBackoff(async () => {
    const { object } = await generateObject({
      model,
      schema: simpleAnalysisSchema,
      prompt,
    });
    return object;
  });

  return result;
}

export async function analyzeComposeMode(
  diffs: FileDiff[],
  config: Config
): Promise<CommitGroup[]> {
  if (diffs.length === 0) {
    throw new Error('No changes to analyze');
  }

  const model = getModel(config.provider, config);
  const prompt = createComposeModePrompt(diffs);

  const result = await retryWithBackoff(async () => {
    const { object } = await generateObject({
      model,
      schema: composeAnalysisSchema,
      prompt,
    });
    return object.commits;
  });

  return result;
}
