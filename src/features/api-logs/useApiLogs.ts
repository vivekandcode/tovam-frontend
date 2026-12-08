import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { ApiLogsQueryParams } from '../../types/apiLog';
import { apiLogKeys, getApiLog, getApiLogs } from './apiLogs.api';

export function useApiLogs(params: ApiLogsQueryParams) {
  return useQuery({
    queryKey: apiLogKeys.list(params),
    queryFn: () => getApiLogs(params),
    placeholderData: keepPreviousData,
  });
}

export function useApiLog(id: string | null) {
  return useQuery({
    queryKey: apiLogKeys.detail(id ?? ''),
    queryFn: () => getApiLog(id!),
    enabled: Boolean(id),
  });
}

