import { useMutation } from '@tanstack/react-query';
import { apiClient } from './client';
import {
  LoginPayload,
  LoginResponse,
  RecoverPasswordPayload,
  RecoverPasswordResponse,
  RegisterPayload,
  RegisterResponse,
  RoleCode,
  User,
} from '../types/auth.types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isRoleCode(value: unknown): value is RoleCode {
  return value === 'ADM' || value === 'TRN' || value === 'CLI';
}

export function normalizeUser(raw: unknown): User {
  const container =
    isRecord(raw) && isRecord(raw.user)
      ? raw.user
      : isRecord(raw) && isRecord(raw.data)
        ? raw.data
        : raw;

  if (!isRecord(container)) {
    throw new Error('Respuesta de usuario inválida del servidor.');
  }

  let roleCode: RoleCode = 'CLI';
  if (isRoleCode(container.role_code)) {
    roleCode = container.role_code;
  } else if (isRecord(container.role) && isRoleCode(container.role.code)) {
    roleCode = container.role.code;
  }

  const base = container as unknown as User;
  const avatarId =
    typeof container.avatar_id === 'string' && container.avatar_id.trim().length > 0
      ? container.avatar_id
      : null;

  return {
    ...base,
    role_code: roleCode,
    avatar_id: avatarId,
  };
}

export async function loginApi(payload: LoginPayload): Promise<LoginResponse> {
  const { data } = await apiClient.post<unknown>('/api/auth/login', payload);
  const root = isRecord(data) && isRecord(data.data) ? data.data : data;

  if (!isRecord(root)) {
    throw new Error('Respuesta inválida al iniciar sesión.');
  }

  const token =
    (typeof root.token === 'string' && root.token) ||
    (typeof root.access_token === 'string' && root.access_token) ||
    null;

  if (!token) {
    throw new Error('El servidor no devolvió un token de sesión.');
  }

  const user = isRecord(root.user) ? normalizeUser(root.user) : undefined;
  return { token, user };
}

export async function registerApi(payload: RegisterPayload): Promise<RegisterResponse> {
  const { data } = await apiClient.post<unknown>('/api/auth/register', payload);
  const root = isRecord(data) && isRecord(data.data) ? data.data : data;

  if (!isRecord(root)) {
    return {};
  }

  const token =
    (typeof root.token === 'string' && root.token) ||
    (typeof root.access_token === 'string' && root.access_token) ||
    undefined;

  const user = isRecord(root.user) ? normalizeUser(root.user) : undefined;
  const message = typeof root.message === 'string' ? root.message : undefined;

  return { message, token, user };
}

export async function recoverPasswordApi(
  payload: RecoverPasswordPayload,
): Promise<RecoverPasswordResponse> {
  const { data } = await apiClient.post<unknown>('/api/auth/recover-password', payload);
  if (isRecord(data) && typeof data.message === 'string') {
    return { message: data.message };
  }
  return {};
}

export interface ChangePasswordPayload {
  current_password: string;
  new_password: string;
}

export interface ChangePasswordResponse {
  message?: string;
}

export async function changePasswordApi(
  payload: ChangePasswordPayload,
): Promise<ChangePasswordResponse> {
  const { data } = await apiClient.patch<unknown>('/api/auth/change-password', payload);
  if (isRecord(data) && typeof data.message === 'string') {
    return { message: data.message };
  }
  return {};
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (payload: ChangePasswordPayload) => changePasswordApi(payload),
  });
}
