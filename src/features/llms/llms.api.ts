import { apiRequest } from '../../lib/api';
import type {
  AiProviderMetadata,
  CreateLlmConfigInput,
  DiscoveredModel,
  DiscoverModelsInput,
  LlmConfig,
  TestConnectionInput,
  TestConnectionResult,
  UpdateLlmConfigInput,
} from '../../types/llm';

export const llmKeys = {
  all: ['llms'] as const,
  providers: () => [...llmKeys.all, 'providers'] as const,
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

export const testLlmConnection = (input: TestConnectionInput) =>
  apiRequest<TestConnectionResult>('/ai-provider-configs/test-connection', {
    method: 'POST',
    body: JSON.stringify(input),
  });

export const getLlms = () => apiRequest<LlmConfig[]>('/ai/config');

export const getLlm = (id: string) => apiRequest<LlmConfig>(`/ai/config/${id}`);

export const createLlm = (input: CreateLlmConfigInput) =>
  apiRequest<LlmConfig>('/ai/config', {
    method: 'POST',
    body: JSON.stringify(input),
  });

export const updateLlm = (id: string, input: UpdateLlmConfigInput) =>
  apiRequest<LlmConfig>(`/ai/config/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });

export const activateLlm = (id: string) =>
  apiRequest<LlmConfig>(`/ai/config/${id}/activate`, {
    method: 'POST',
  });

export const refreshLlmQuota = (id: string) =>
  apiRequest<LlmConfig>(`/ai/config/${id}/refresh-quota`, {
    method: 'POST',
  });

export const reorderLlms = (orderedIds: string[]) =>
  apiRequest<LlmConfig[]>('/ai/config/reorder', {
    method: 'PATCH',
    body: JSON.stringify({ orderedIds }),
  });

export const deleteLlm = (id: string) =>
  apiRequest<void>(`/ai/config/${id}`, {
    method: 'DELETE',
  });
