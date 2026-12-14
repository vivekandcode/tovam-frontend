import { apiRequest } from '../../lib/api';
import type {
  AiProviderMetadata,
  CreateProviderConnectionInput,
  DiscoveredModel,
  DiscoverModelsInput,
  LlmConfig,
  ProviderConnection,
  TestConnectionInput,
  TestConnectionResult,
  UpdateAiModelInput,
  UpdateProviderConnectionInput,
} from '../../types/llm';

export const llmKeys = {
  all: ['llms'] as const,
  providers: () => [...llmKeys.all, 'providers'] as const,
  connections: () => [...llmKeys.all, 'connections'] as const,
  connectionDetail: (id: string) => [...llmKeys.all, 'connection', id] as const,
  lists: () => [...llmKeys.all, 'list'] as const,
  detail: (id: string) => [...llmKeys.all, 'detail', id] as const,
};

export const getAiProviders = () =>
  apiRequest<AiProviderMetadata[]>('/ai-providers');

export const discoverModels = (input: DiscoverModelsInput) =>
  apiRequest<DiscoveredModel[]>('/ai-provider-configs/discover-models', {
    method: 'POST',
    body: JSON.stringify(input),
  });

export const discoverProviderModelsById = (providerId: string) =>
  apiRequest<DiscoveredModel[]>(`/ai/providers/${providerId}/discover-models`, {
    method: 'POST',
  });

export const testLlmConnection = (input: TestConnectionInput) =>
  apiRequest<TestConnectionResult>('/ai-provider-configs/test-connection', {
    method: 'POST',
    body: JSON.stringify(input),
  });

// --- Provider Connections ---
export const getProviderConnections = () =>
  apiRequest<ProviderConnection[]>('/ai/providers');

export const getProviderConnection = (id: string) =>
  apiRequest<ProviderConnection>(`/ai/providers/${id}`);

export const createProviderConnection = (input: CreateProviderConnectionInput) =>
  apiRequest<ProviderConnection>('/ai/providers', {
    method: 'POST',
    body: JSON.stringify(input),
  });

export const updateProviderConnection = (
  id: string,
  input: UpdateProviderConnectionInput,
) =>
  apiRequest<ProviderConnection>(`/ai/providers/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });

export const deleteProviderConnection = (id: string) =>
  apiRequest<void>(`/ai/providers/${id}`, {
    method: 'DELETE',
  });

// --- Individual Models & Fallback Chain ---
export const getLlms = () => apiRequest<LlmConfig[]>('/ai/models');

export const getLlm = (id: string) => apiRequest<LlmConfig>(`/ai/models/${id}`);

export const updateLlm = (id: string, input: UpdateAiModelInput) =>
  apiRequest<LlmConfig>(`/ai/models/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });

export const activateLlm = (id: string) =>
  apiRequest<LlmConfig>(`/ai/models/${id}/activate`, {
    method: 'POST',
  });

export const refreshLlmQuota = (id: string) =>
  apiRequest<LlmConfig>(`/ai/models/${id}/refresh-quota`, {
    method: 'POST',
  });

export const reorderLlms = (orderedIds: string[]) =>
  apiRequest<LlmConfig[]>('/ai/models/reorder', {
    method: 'PATCH',
    body: JSON.stringify({ orderedIds }),
  });

export const deleteLlm = (id: string) =>
  apiRequest<void>(`/ai/models/${id}`, {
    method: 'DELETE',
  });
