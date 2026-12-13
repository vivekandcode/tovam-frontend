import { apiRequest } from '../../lib/api';
import type {
  AiChatInput,
  AiChatResponse,
  Conversation,
  ConversationDetail,
  UpdateConversationInput,
} from '../../types/assistant';

export const conversationKeys = {
  all: ['conversations'] as const,
  lists: () => [...conversationKeys.all, 'list'] as const,
  detail: (id: string) => [...conversationKeys.all, 'detail', id] as const,
};

export const getConversations = () =>
  apiRequest<Conversation[]>('/conversations');

export const getConversation = (id: string) =>
  apiRequest<ConversationDetail>(`/conversations/${id}`);

export const updateConversation = (id: string, input: UpdateConversationInput) =>
  apiRequest<Conversation>(`/conversations/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });

export const deleteConversation = (id: string) =>
  apiRequest<void>(`/conversations/${id}`, {
    method: 'DELETE',
  });

export const sendAiChat = (input: AiChatInput) =>
  apiRequest<AiChatResponse>('/ai/chat', {
    method: 'POST',
    body: JSON.stringify(input),
  });

export interface AiTranscribeResponse {
  text: string;
  provider: string;
  model: string;
}

export function transcribeAudio(
  audioBlob: Blob,
  aiProviderConfigId?: string,
  provider?: 'groq' | 'openai',
) {
  const formData = new FormData();
  formData.append('audio', audioBlob, 'recording.webm');
  if (aiProviderConfigId) {
    formData.append('aiProviderConfigId', aiProviderConfigId);
  }
  if (provider) {
    formData.append('provider', provider);
  }
  return apiRequest<AiTranscribeResponse>('/ai/transcribe', {
    method: 'POST',
    body: formData,
  });
}
