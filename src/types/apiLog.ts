export interface ApiLog {
  id: string;
  userId: string;
  conversationId: string | null;
  aiProviderConfigId: string | null;
  provider: string;
  model: string | null;
  method: string;
  endpoint: string;
  requestHeaders: Record<string, string> | null;
  requestBody: Record<string, unknown> | null;
  responseStatus: number | null;
  responseHeaders: Record<string, string> | null;
  responseBody: Record<string, unknown> | null;
  durationMs: number | null;
  isSuccess: boolean;
  errorMessage: string | null;
  createdAt: string;
}

export interface PaginatedApiLogs {
  items: ApiLog[];
  total: number;
  page: number;
  limit: number;
}

export interface ApiLogsQueryParams {
  provider?: string;
  isSuccess?: boolean;
  conversationId?: string;
  page?: number;
  limit?: number;
}

