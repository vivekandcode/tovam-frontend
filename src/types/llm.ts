export type AiProvider =
  | 'gemini'
  | 'openai'
  | 'anthropic'
  | 'groq'
  | 'openrouter'
  | 'ollama_cloud'
  | 'ollama_local';

export type AiApiFormat = 'OPENAI_COMPATIBLE' | 'GEMINI' | 'ANTHROPIC';

export interface AiProviderMetadata {
  id: string;
  provider: AiProvider;
  name: string;
  defaultBaseUrl: string;
  apiFormat: AiApiFormat;
  supportedApiFormats: AiApiFormat[];
  supportsModelDiscovery: boolean;
  requiresApiKey: boolean;
  allowsCustomBaseUrl: boolean;
  allowsLocalhost: boolean;
  capabilities: {
    chat: boolean;
    tools: boolean;
    streaming: boolean;
  };
}

export interface DiscoveredModel {
  id: string;
  name: string;
}

export interface DiscoverModelsInput {
  provider: AiProvider;
  apiKey?: string;
  baseUrl?: string;
}

export interface TestConnectionInput {
  provider: AiProvider;
  apiKey?: string;
  baseUrl?: string;
  model: string;
}

export interface TestConnectionResult {
  success: boolean;
  message: string;
}

export interface QuotaSnapshot {
  source: 'api' | 'headers';
  limitRequests?: number | null;
  remainingRequests?: number | null;
  requestsResetAt?: string | null;
  limitTokens?: number | null;
  remainingTokens?: number | null;
  tokensResetAt?: string | null;
  creditLimit?: number | null;
  creditRemaining?: number | null;
  creditReset?: string | null;
  usage?: number | null;
  lastRateLimitedAt?: string | null;
}

export interface LlmConfig {
  id: string;
  userId: string;
  providerConfigId: string;
  provider: AiProvider;
  providerLabel: string | null;
  label?: string | null;
  baseUrl: string | null;
  apiFormat: AiApiFormat;
  keyHint: string;
  providerEnabled: boolean;
  model: string;
  displayName: string | null;
  isActive: boolean;
  isEnabled: boolean;
  priority: number;
  capabilities?: {
    tools?: boolean;
  } | null;
  quotaSnapshot?: QuotaSnapshot | null;
  quotaUpdatedAt?: string | null;
  lastUsedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProviderModelSelection {
  model: string;
  displayName?: string;
}

export interface ProviderConnection {
  id: string;
  userId: string;
  provider: AiProvider;
  label: string | null;
  baseUrl: string | null;
  apiFormat: AiApiFormat;
  keyHint: string;
  isEnabled: boolean;
  quotaSnapshot?: QuotaSnapshot | null;
  quotaUpdatedAt?: string | null;
  models: LlmConfig[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateProviderConnectionInput {
  provider: AiProvider;
  label?: string;
  apiKey?: string;
  baseUrl?: string;
  apiFormat?: AiApiFormat;
  isEnabled?: boolean;
  models?: ProviderModelSelection[];
}

export interface UpdateProviderConnectionInput {
  provider?: AiProvider;
  label?: string;
  apiKey?: string;
  baseUrl?: string;
  apiFormat?: AiApiFormat;
  isEnabled?: boolean;
  models?: ProviderModelSelection[];
}

export interface UpdateAiModelInput {
  displayName?: string;
  isActive?: boolean;
  isEnabled?: boolean;
  priority?: number;
}
