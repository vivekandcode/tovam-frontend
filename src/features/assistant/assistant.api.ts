import { API_BASE_URL, ApiError, apiRequest } from '../../lib/api';
import { getAccessToken } from '../auth/auth.storage';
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

export interface AiStreamHandlers {
  onMeta?: (meta: {
    conversationId: string;
    aiModelId: string;
    provider: string;
    model: string;
  }) => void;
  onDelta?: (text: string) => void;
  onStatus?: (tool: string) => void;
  signal?: AbortSignal;
}

type AiStreamEventPayload =
  | {
      type: 'meta';
      conversationId: string;
      aiModelId: string;
      provider: string;
      model: string;
    }
  | { type: 'delta'; text: string }
  | { type: 'status'; tool: string }
  | { type: 'done'; response: AiChatResponse }
  | { type: 'error'; message?: string };

export async function streamAiChat(
  input: AiChatInput,
  handlers: AiStreamHandlers = {},
): Promise<AiChatResponse> {
  const token = getAccessToken();
  const response = await fetch(`${API_BASE_URL}/ai/chat/stream`, {
    method: 'POST',
    signal: handlers.signal,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as {
      message?: string | string[];
    } | null;
    const message = Array.isArray(body?.message)
      ? body.message.join(', ')
      : body?.message ?? `Request failed (${response.status})`;
    throw new ApiError(message, response.status);
  }

  if (!response.body) {
    throw new ApiError('Streaming response body is unavailable.', 500);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let finalResponse: AiChatResponse | null = null;

  const processLine = (rawLine: string) => {
    const line = rawLine.trim();
    if (!line.startsWith('data:')) return;
    const jsonStr = line.slice(5).trim();
    if (!jsonStr || jsonStr === '[DONE]') return;

    let event: AiStreamEventPayload;
    try {
      event = JSON.parse(jsonStr) as AiStreamEventPayload;
    } catch {
      return;
    }

    if (event.type === 'meta') {
      handlers.onMeta?.(event);
    } else if (event.type === 'delta' && typeof event.text === 'string') {
      handlers.onDelta?.(event.text);
    } else if (event.type === 'status' && typeof event.tool === 'string') {
      handlers.onStatus?.(event.tool);
    } else if (event.type === 'done' && event.response) {
      finalResponse = event.response;
    } else if (event.type === 'error') {
      throw new ApiError(event.message || 'Assistant streaming failed', 502);
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      processLine(line);
    }
  }

  if (buffer.trim()) {
    processLine(buffer);
  }

  if (!finalResponse) {
    throw new ApiError('Stream ended before final response was received.', 502);
  }

  return finalResponse;
}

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
