import { generateObject } from 'ai';
import { anthropic } from '@ai-sdk/anthropic';
import { openai } from '@ai-sdk/openai';
import { google } from '@ai-sdk/google';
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
      return anthropic(model, { apiKey });
    case 'openai':
      return openai(model, { apiKey });
    case 'gemini':
      return google(model, { apiKey });
    default:
      throw new Error(`Unknown provider: ${provider}`);
  }
}

export async function analyzeSimpleMode(
  diffs: FileDiff[],
  config: Config
): Promise<CommitMessage> {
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
  const model = getModel(config.provider, config);
  const prompt = createComposeModePrompt(diffs);

  const result = await retryWithBackoff(async () => {
    const { object } = await generateObject({
      model,
      schema: composeAnalysisSchema,
      prompt,
    });
    return object;
  });

  return result;
}
