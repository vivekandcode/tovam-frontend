import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AdminCreateUserInput,
  AdminUpdateUserInput,
  CreateRoleInput,
  UpdateRoleInput,
} from '../../types/role';
import {
  assignUserRole,
  createAdminUser,
  createRole,
  deleteRole,
  getAdminUsers,
  getPermissionCatalog,
  getRoles,
  roleKeys,
  updateAdminUser,
  updateRole,
} from './roles.api';

export function usePermissionCatalog(enabled = true) {
  return useQuery({
    queryKey: roleKeys.permissions(),
    queryFn: getPermissionCatalog,
    enabled,
    staleTime: 10 * 60_000,
  });
}

export function useRoles(enabled = true) {
  return useQuery({
    queryKey: roleKeys.lists(),
    queryFn: getRoles,
    enabled,
  });
}

export function useCreateRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateRoleInput) => createRole(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: roleKeys.all }),
  });
}

export function useUpdateRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateRoleInput }) =>
      updateRole(id, input),
    onSuccess: (_data, variables) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: roleKeys.all }),
        queryClient.invalidateQueries({ queryKey: roleKeys.detail(variables.id) }),
      ]),
  });
}

export function useDeleteRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteRole(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: roleKeys.all }),
  });
}

export function useAdminUsers(enabled = true) {
  return useQuery({
    queryKey: roleKeys.users(),
    queryFn: getAdminUsers,
    enabled,
  });
}

export function useCreateAdminUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: AdminCreateUserInput) => createAdminUser(input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: roleKeys.users() }),
  });
}

export function useUpdateAdminUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      userId,
      input,
    }: {
      userId: string;
      input: AdminUpdateUserInput;
    }) => updateAdminUser(userId, input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: roleKeys.users() }),
  });
}

export function useAssignUserRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, roleId }: { userId: string; roleId: string }) =>
      assignUserRole(userId, roleId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: roleKeys.users() }),
  });
}

