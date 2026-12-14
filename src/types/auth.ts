export interface AuthRoleSummary {
  id: string;
  name: string;
  isRoot: boolean;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  isActive?: boolean;
  roleId?: string | null;
  role?: AuthRoleSummary | null;
  permissions?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  user: AuthUser;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface ForgotPasswordInput {
  email: string;
}

export interface ResetPasswordInput {
  token: string;
  newPassword: string;
}

export interface MessageResponse {
  message: string;
}

