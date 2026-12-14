import { apiRequest } from '../../lib/api';
import type {
  AdminCreateUserInput,
  AdminUpdateUserInput,
  AdminUserItem,
  CreateRoleInput,
  PermissionModuleGroup,
  RoleItem,
  UpdateRoleInput,
} from '../../types/role';

export const roleKeys = {
  all: ['roles'] as const,
  permissions: () => [...roleKeys.all, 'permissions'] as const,
  lists: () => [...roleKeys.all, 'list'] as const,
  detail: (id: string) => [...roleKeys.all, 'detail', id] as const,
  users: () => [...roleKeys.all, 'users'] as const,
};

export const getPermissionCatalog = () =>
  apiRequest<PermissionModuleGroup[]>('/roles/permissions');

export const getRoles = () => apiRequest<RoleItem[]>('/roles');

export const getRole = (id: string) => apiRequest<RoleItem>(`/roles/${id}`);

export const createRole = (input: CreateRoleInput) =>
  apiRequest<RoleItem>('/roles', {
    method: 'POST',
    body: JSON.stringify(input),
  });

export const updateRole = (id: string, input: UpdateRoleInput) =>
  apiRequest<RoleItem>(`/roles/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });

export const deleteRole = (id: string) =>
  apiRequest<void>(`/roles/${id}`, { method: 'DELETE' });

export const getAdminUsers = () =>
  apiRequest<AdminUserItem[]>('/roles/users');

export const createAdminUser = (input: AdminCreateUserInput) =>
  apiRequest<AdminUserItem>('/roles/users', {
    method: 'POST',
    body: JSON.stringify(input),
  });

export const updateAdminUser = (userId: string, input: AdminUpdateUserInput) =>
  apiRequest<AdminUserItem>(`/roles/users/${userId}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });

export const assignUserRole = (userId: string, roleId: string) =>
  apiRequest<AdminUserItem>(`/roles/users/${userId}/role`, {
    method: 'PATCH',
    body: JSON.stringify({ roleId }),
  });

