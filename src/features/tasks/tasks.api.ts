import { apiRequest } from '../../lib/api';
import type { CreateTaskInput, Task, UpdateTaskInput } from '../../types/task';

export const taskKeys = {
  all: ['tasks'] as const,
  lists: () => [...taskKeys.all, 'list'] as const,
  detail: (id: string) => [...taskKeys.all, 'detail', id] as const,
};

export const getTasks = () => apiRequest<Task[]>('/tasks');

export const getTask = (id: string) => apiRequest<Task>(`/tasks/${id}`);

export const createTask = (input: CreateTaskInput) =>
  apiRequest<Task>('/tasks', {
    method: 'POST',
    body: JSON.stringify(input),
  });

export const updateTask = (id: string, input: UpdateTaskInput) =>
  apiRequest<Task>(`/tasks/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });

export const deleteTask = (id: string) =>
  apiRequest<void>(`/tasks/${id}`, { method: 'DELETE' });
