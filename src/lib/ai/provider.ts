import { getGeminiConfig, isGeminiConfigured } from './gemini-service';

export interface AIProviderConfig {
  provider: 'gemini';
  model: string;
}

export function getAIConfig(): AIProviderConfig | null {
  const cfg = getGeminiConfig();
  if (!cfg) return null;
  return {
    provider: 'gemini',
    model: cfg.model,
  };
}

export function isAIConfigured(): boolean {
  return isGeminiConfigured();
}
