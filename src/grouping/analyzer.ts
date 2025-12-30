import type { Config } from '../types/index.js';
import type { CommitMessage, CommitGroup } from '../types/ai.js';
import type { FileDiff } from '../types/git.js';
import { analyzeSimpleMode, analyzeComposeMode } from '../ai/provider.js';
import { willExceedLimit } from '../utils/tokens.js';
import { chunkDiffsBySize } from './chunker.js';
import { formatDiffsForAI } from '../git/diff.js';

const SAFETY_MARGIN = 0.5; // Use 50% of context for diffs

export async function orchestrateSimpleMode(
  diffs: FileDiff[],
  config: Config
): Promise<CommitMessage> {
  const providerConfig = config.providers[config.provider];
  if (!providerConfig) {
    throw new Error(`Provider ${config.provider} not configured`);
  }

  const model = providerConfig.model;
  const diffsText = formatDiffsForAI(diffs);

  // Check if diffs will exceed model limit
  if (willExceedLimit(diffsText, model, SAFETY_MARGIN)) {
    throw new Error(
      'Changes are too large for a single commit. Consider using --compose mode to split into multiple commits.'
    );
  }

  return await analyzeSimpleMode(diffs, config);
}

export async function orchestrateComposeMode(
  diffs: FileDiff[],
  config: Config
): Promise<CommitGroup[]> {
  const providerConfig = config.providers[config.provider];
  if (!providerConfig) {
    throw new Error(`Provider ${config.provider} not configured`);
  }

  const model = providerConfig.model;
  const diffsText = formatDiffsForAI(diffs);

  // If diffs fit within limit, analyze all at once
  if (!willExceedLimit(diffsText, model, SAFETY_MARGIN)) {
    return await analyzeComposeMode(diffs, config);
  }

  // Otherwise, chunk and analyze separately
  const limit = Math.floor(
    (await import('../utils/tokens.js')).getModelContextLimit(model) * SAFETY_MARGIN
  );
  const chunks = chunkDiffsBySize(diffs, limit);

  // Analyze each chunk
  const allGroups: CommitGroup[] = [];
  for (const chunk of chunks) {
    const groups = await analyzeComposeMode(chunk, config);
    allGroups.push(...groups);
  }

  return allGroups;
}
