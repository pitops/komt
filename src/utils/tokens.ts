// Rough estimation: ~4 characters per token on average
const CHARS_PER_TOKEN = 4;

// Model context limits (in tokens)
const MODEL_LIMITS: Record<string, number> = {
  // Claude models
  'claude-3-7-sonnet-20250219': 200000,
  'claude-3-5-sonnet-20241022': 200000,
  'claude-3-5-haiku-20241022': 200000,
  'claude-3-opus-20240229': 200000,
  'claude-3-sonnet-20240229': 200000,
  'claude-3-haiku-20240307': 200000,

  // OpenAI models
  'gpt-4o': 128000,
  'gpt-4o-mini': 128000,
  'gpt-4-turbo': 128000,
  'gpt-4': 8192,
  'gpt-3.5-turbo': 16385,

  // Gemini models
  'gemini-2.0-flash-exp': 1000000,
  'gemini-1.5-pro': 2000000,
  'gemini-1.5-flash': 1000000,
};

const DEFAULT_LIMIT = 8000;

export function estimateTokens(text: string): number {
  if (!text) {
    return 0;
  }

  return Math.ceil(text.length / CHARS_PER_TOKEN);
}

export function getModelContextLimit(model: string): number {
  return MODEL_LIMITS[model] ?? DEFAULT_LIMIT;
}

export function willExceedLimit(
  text: string,
  model: string,
  safetyMargin: number = 0.8
): boolean {
  const estimatedTokens = estimateTokens(text);
  const limit = getModelContextLimit(model);
  const effectiveLimit = limit * safetyMargin;

  return estimatedTokens > effectiveLimit;
}
