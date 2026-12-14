export type ConversationStatus = 'ACTIVE' | 'ARCHIVED';

export type MessageRole = 'SYSTEM' | 'USER' | 'ASSISTANT' | 'TOOL';

export interface Conversation {
  id: string;
  userId: string;
  taskId: string | null;
  title: string;
  status: ConversationStatus;
  aiProviderConfigId: string | null;
  aiModelId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationSummary {
  id: string;
  conversationId: string;
  summary: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  role: MessageRole;
  content: string | null;
  provider: string | null;
  model: string | null;
  tokenCount: number | null;
  createdAt: string;
}

export interface ConversationDetail {
  conversation: Conversation;
  summary: ConversationSummary | null;
  messages: ChatMessage[];
}

export interface UpdateConversationInput {
  title?: string;
  status?: ConversationStatus;
  aiProviderConfigId?: string;
  aiModelId?: string;
}

export interface AiChatInput {
  message: string;
  conversationId?: string;
  aiModelId?: string;
  aiProviderConfigId?: string;
}

export interface AiChatResponse {
  conversationId: string;
  aiProviderConfigId: string;
  aiModelId?: string;
  provider: string;
  model: string;
  reply: string;
  executedTools: string[];
}

