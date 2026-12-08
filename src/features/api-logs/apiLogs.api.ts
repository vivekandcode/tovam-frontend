import { apiRequest, buildQueryString } from '../../lib/api';
import type {
  ApiLog,
  ApiLogsQueryParams,
  PaginatedApiLogs,
} from '../../types/apiLog';

export const apiLogKeys = {
  all: ['api-logs'] as const,
  list: (params: ApiLogsQueryParams) => [...apiLogKeys.all, 'list', params] as const,
  detail: (id: string) => [...apiLogKeys.all, 'detail', id] as const,
};

export const getApiLogs = (params: ApiLogsQueryParams) =>
  apiRequest<PaginatedApiLogs>(
    `/api-logs${buildQueryString({
      provider: params.provider,
      isSuccess: params.isSuccess,
      conversationId: params.conversationId,
      page: params.page,
      limit: params.limit,
    })}`,
  );

export const getApiLog = (id: string) =>
  apiRequest<ApiLog>(`/api-logs/${id}`);

