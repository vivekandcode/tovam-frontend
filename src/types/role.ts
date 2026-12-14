export interface PermissionDefinition {
  key: string;
  label: string;
  description: string;
}

export interface PermissionModuleGroup {
  module: string;
  label: string;
  permissions: PermissionDefinition[];
}

export interface RoleItem {
  id: string;
  name: string;
  description: string | null;
  isRoot: boolean;
  isSystem: boolean;
  permissions: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateRoleInput {
  name: string;
  description?: string;
  permissions: string[];
}

export interface UpdateRoleInput {
  name?: string;
  description?: string;
  permissions?: string[];
}

export interface AdminUserItem {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  roleId: string | null;
  role: {
    id: string;
    name: string;
    isRoot: boolean;
  } | null;
  createdAt: string;
}

export interface AdminCreateUserInput {
  name: string;
  email: string;
  password: string;
  roleId: string;
  isActive?: boolean;
}

export interface AdminUpdateUserInput {
  name?: string;
  email?: string;
  password?: string;
  roleId?: string;
  isActive?: boolean;
}

