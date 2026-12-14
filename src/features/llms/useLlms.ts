import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CreateProviderConnectionInput,
  DiscoverModelsInput,
  TestConnectionInput,
  UpdateAiModelInput,
  UpdateProviderConnectionInput,
} from '../../types/llm';
import {
  activateLlm,
  createProviderConnection,
  deleteLlm,
  deleteProviderConnection,
  discoverModels,
  discoverProviderModelsById,
  getAiProviders,
  getLlm,
  getLlms,
  getProviderConnection,
  getProviderConnections,
  llmKeys,
  refreshLlmQuota,
  reorderLlms,
  testLlmConnection,
  updateLlm,
  updateProviderConnection,
} from './llms.api';

export function useAiProviders() {
  return useQuery({
    queryKey: llmKeys.providers(),
    queryFn: getAiProviders,
    staleTime: 5 * 60_000,
  });
}

export function useDiscoverModels() {
  return useMutation({
    mutationFn: (input: DiscoverModelsInput) => discoverModels(input),
  });
}

export function useDiscoverProviderModelsById() {
  return useMutation({
    mutationFn: (providerId: string) => discoverProviderModelsById(providerId),
  });
}

export function useTestLlmConnection() {
  return useMutation({
    mutationFn: (input: TestConnectionInput) => testLlmConnection(input),
  });
}

export function useProviderConnections() {
  return useQuery({
    queryKey: llmKeys.connections(),
    queryFn: getProviderConnections,
  });
}

export function useProviderConnection(id: string | undefined) {
  return useQuery({
    queryKey: llmKeys.connectionDetail(id ?? ''),
    queryFn: () => getProviderConnection(id!),
    enabled: Boolean(id),
  });
}

export function useCreateProviderConnection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateProviderConnectionInput) =>
      createProviderConnection(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: llmKeys.all }),
  });
}

export function useUpdateProviderConnection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: UpdateProviderConnectionInput;
    }) => updateProviderConnection(id, input),
    onSuccess: (_data, variables) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: llmKeys.all }),
        queryClient.invalidateQueries({
          queryKey: llmKeys.connectionDetail(variables.id),
        }),
      ]),
  });
}

export function useDeleteProviderConnection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteProviderConnection(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: llmKeys.all }),
  });
}

export function useLlms() {
  return useQuery({ queryKey: llmKeys.lists(), queryFn: getLlms });
}

export function useLlm(id: string | undefined) {
  return useQuery({
    queryKey: llmKeys.detail(id ?? ''),
    queryFn: () => getLlm(id!),
    enabled: Boolean(id),
  });
}

export function useUpdateLlm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateAiModelInput }) =>
      updateLlm(id, input),
    onSuccess: (_data, variables) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: llmKeys.all }),
        queryClient.invalidateQueries({ queryKey: llmKeys.detail(variables.id) }),
      ]),
  });
}

export function useActivateLlm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => activateLlm(id),
    onSuccess: (_data, id) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: llmKeys.all }),
        queryClient.invalidateQueries({ queryKey: llmKeys.detail(id) }),
      ]),
  });
}

export function useRefreshLlmQuota() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => refreshLlmQuota(id),
    onSuccess: (_data, id) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: llmKeys.all }),
        queryClient.invalidateQueries({ queryKey: llmKeys.detail(id) }),
      ]),
  });
}

export function useReorderLlms() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (orderedIds: string[]) => reorderLlms(orderedIds),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: llmKeys.lists() }),
  });
}

export function useDeleteLlm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteLlm(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: llmKeys.all }),
  });
}
