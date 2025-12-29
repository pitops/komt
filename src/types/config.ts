export type AIProvider = 'claude' | 'openai' | 'gemini';

export interface ProviderConfig {
  apiKey: string;
  model: string;
}

export interface Config {
  provider: AIProvider;
  providers: {
    claude?: ProviderConfig;
    openai?: ProviderConfig;
    gemini?: ProviderConfig;
  };
}

export interface CommandOptions {
  all?: boolean;
  compose?: boolean;
  dryRun?: boolean;
  auto?: boolean;
  verbose?: boolean;
  provider?: AIProvider;
}
