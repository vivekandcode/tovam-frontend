import type { AuthUser } from '../types/auth';

export const PERMISSIONS = {
  TASKS_READ: 'tasks:read',
  TASKS_CREATE: 'tasks:create',
  TASKS_UPDATE: 'tasks:update',
  TASKS_DELETE: 'tasks:delete',

  ASSISTANT_CHAT: 'assistant:chat',
  ASSISTANT_MANAGE_CONVERSATIONS: 'assistant:manage_conversations',

  LLMS_READ: 'llms:read',
  LLMS_CREATE: 'llms:create',
  LLMS_UPDATE: 'llms:update',
  LLMS_DELETE: 'llms:delete',

  API_LOGS_READ: 'api_logs:read',

  NOTIFICATIONS_READ: 'notifications:read',
  NOTIFICATIONS_MANAGE: 'notifications:manage',

  ROLES_READ: 'roles:read',
  ROLES_CREATE: 'roles:create',
  ROLES_UPDATE: 'roles:update',
  ROLES_DELETE: 'roles:delete',

  USERS_READ: 'users:read',
  USERS_CREATE: 'users:create',
  USERS_UPDATE: 'users:update',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export function hasPermission(
  user: AuthUser | null | undefined,
  permission: Permission,
): boolean {
  if (!user) return false;
  if (user.role?.isRoot) return true;
  return Boolean(user.permissions?.includes(permission));
}

export function hasAnyPermission(
  user: AuthUser | null | undefined,
  permissions: Permission[],
): boolean {
  if (!user) return false;
  if (user.role?.isRoot) return true;
  return permissions.some((perm) => user.permissions?.includes(perm));
}

