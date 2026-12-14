import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import type {
  AiChatInput,
  AiChatResponse,
  UpdateConversationInput,
} from '../../types/assistant';
import { expenseKeys, expenseTypeKeys } from '../expenses/expenses.api';
import { llmKeys } from '../llms/llms.api';
import { taskKeys } from '../tasks/tasks.api';
import {
  conversationKeys,
  deleteConversation,
  getConversation,
  getConversations,
  sendAiChat,
  streamAiChat,
  updateConversation,
  type AiStreamHandlers,
} from './assistant.api';

export function useConversations() {
  return useQuery({
    queryKey: conversationKeys.lists(),
    queryFn: getConversations,
  });
}

export function useConversation(id: string | null) {
  return useQuery({
    queryKey: conversationKeys.detail(id ?? ''),
    queryFn: () => getConversation(id!),
    enabled: Boolean(id),
  });
}

export function useUpdateConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateConversationInput }) =>
      updateConversation(id, input),
    onSuccess: (_data, variables) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: conversationKeys.lists() }),
        queryClient.invalidateQueries({
          queryKey: conversationKeys.detail(variables.id),
        }),
      ]),
  });
}

export function useDeleteConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteConversation(id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: conversationKeys.all }),
  });
}

function invalidateChatQueries(queryClient: QueryClient, data: AiChatResponse) {
  const invalidations: Promise<void>[] = [
    queryClient.invalidateQueries({ queryKey: conversationKeys.lists() }),
    queryClient.invalidateQueries({
      queryKey: conversationKeys.detail(data.conversationId),
    }),
    queryClient.invalidateQueries({ queryKey: llmKeys.lists() }),
  ];
  if (data.executedTools.length > 0) {
    invalidations.push(
      queryClient.invalidateQueries({ queryKey: taskKeys.all }),
      queryClient.invalidateQueries({ queryKey: expenseKeys.all }),
      queryClient.invalidateQueries({ queryKey: expenseTypeKeys.all }),
    );
  }
  return Promise.all(invalidations);
}

export function useSendAiChat() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: AiChatInput) => sendAiChat(input),
    onSuccess: (data) => invalidateChatQueries(queryClient, data),
  });
}

export function useStreamAiChat() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      input,
      handlers,
    }: {
      input: AiChatInput;
      handlers?: AiStreamHandlers;
    }) => streamAiChat(input, handlers),
    onSuccess: (data) => invalidateChatQueries(queryClient, data),
  });
}

