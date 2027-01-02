import { AxiosError, InternalAxiosRequestConfig, create, isAxiosError } from 'axios';
import * as SecureStore from 'expo-secure-store';

export const TOKEN_KEY = 'auth_token';

export const apiClient = create({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

type UnauthorizedHandler = () => void | Promise<void>;
type RateLimitHandler = (retryAfterSeconds: number | null) => void;

let onUnauthorized: UnauthorizedHandler | null = null;
let onRateLimited: RateLimitHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  onUnauthorized = handler;
}

export function setRateLimitHandler(handler: RateLimitHandler | null): void {
  onRateLimited = handler;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function formatZodDetalles(detalles: unknown): string | null {
  if (typeof detalles === 'string' && detalles.trim().length > 0) {
    return detalles.trim();
  }

  if (Array.isArray(detalles)) {
    const messages = detalles
      .map((item) => {
        if (typeof item === 'string') return item;
        if (isRecord(item)) {
          const msg =
            (typeof item.mensaje === 'string' && item.mensaje) ||
            (typeof item.message === 'string' && item.message) ||
            (typeof item.error === 'string' && item.error) ||
            null;
          const field =
            (typeof item.campo === 'string' && item.campo) ||
            (typeof item.field === 'string' && item.field) ||
            (Array.isArray(item.path) ? item.path.join('.') : null);

          if (msg && field) return `${field}: ${msg}`;
          if (msg) return msg;
        }
        return null;
      })
      .filter((m): m is string => Boolean(m));

    if (messages.length > 0) {
      return messages.join('\n');
    }
  }

  if (isRecord(detalles)) {
    const values = Object.entries(detalles)
      .flatMap(([key, val]) => {
        if (typeof val === 'string') return [`${key}: ${val}`];
        if (Array.isArray(val)) {
          return val
            .filter((v): v is string => typeof v === 'string')
            .map((v) => `${key}: ${v}`);
        }
        return [];
      })
      .filter(Boolean);

    if (values.length > 0) {
      return values.join('\n');
    }
  }

  return null;
}

function extractRetryAfterSeconds(error: AxiosError): number | null {
  const data = error.response?.data;
  if (isRecord(data) && typeof data.retryAfterSeconds === 'number' && Number.isFinite(data.retryAfterSeconds)) {
    return Math.max(1, Math.ceil(data.retryAfterSeconds));
  }

  const header = error.response?.headers?.['retry-after'];
  const parsed = header !== undefined ? Number(header) : NaN;
  if (Number.isFinite(parsed) && parsed > 0) {
    return Math.ceil(parsed);
  }

  return null;
}

export function extractApiErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const status = error.response?.status;
    const data: unknown = error.response?.data;

    if (status === 429) {
      const retrySeconds = extractRetryAfterSeconds(error);
      if (retrySeconds !== null) {
        return `Demasiados intentos. Intenta nuevamente en ${retrySeconds} segundos.`;
      }
      if (isRecord(data) && typeof data.error === 'string' && data.error.trim().length > 0) {
        return data.error;
      }
      return 'Demasiados intentos. Espera un momento antes de volver a intentar.';
    }

    if (status && status >= 500) {
      if (error.config?.url?.includes('recover-password')) {
        return 'El servicio de correo no está disponible en este momento. Intenta nuevamente más tarde.';
      }
      return 'Error interno del servidor. Intenta nuevamente más tarde.';
    }

    if (isRecord(data)) {
      const detallesMsg = formatZodDetalles(data.detalles);
      if (detallesMsg) {
        return detallesMsg;
      }

      if (typeof data.error === 'string' && data.error.trim().length > 0) {
        return data.error;
      }

      if (typeof data.message === 'string' && data.message.trim().length > 0) {
        return data.message;
      }
    }

    if (!error.response) {
      return 'No se pudo conectar con el servidor. Verifica tu conexión a internet.';
    }

    if (status === 401) {
      return 'Tu sesión ha expirado o las credenciales son incorrectas.';
    }
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  return 'Ocurrió un error inesperado. Intenta nuevamente.';
}

apiClient.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const status = error.response?.status;

    if (__DEV__ && (!error.response || (status !== undefined && status >= 500))) {
      console.warn('[API Unexpected Error]', {
        url: `${error.config?.baseURL ?? ''}${error.config?.url ?? ''}`,
        code: error.code,
        status,
        message: error.message,
      });
    }

    if (status === 401) {
      const requestUrl = error.config?.url ?? '';
      const isCredentialCheck =
        requestUrl.includes('/auth/login') ||
        requestUrl.includes('/auth/change-password');

      if (!isCredentialCheck) {
        await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => undefined);
        await onUnauthorized?.();
      }
    } else if (status === 429) {
      const retrySeconds = extractRetryAfterSeconds(error);
      onRateLimited?.(retrySeconds);
    }

    return Promise.reject(error);
  },
);
