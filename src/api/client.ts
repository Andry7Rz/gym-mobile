import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import * as SecureStore from 'expo-secure-store';

export const TOKEN_KEY = 'auth_token';

export const apiClient = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

/** Handlers que registrará el auth store en la Fase 2. */
type UnauthorizedHandler = () => void;
type RateLimitHandler = (retryAfterSeconds: number | null) => void;

let onUnauthorized: UnauthorizedHandler | null = null;
let onRateLimited: RateLimitHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  onUnauthorized = handler;
}

export function setRateLimitHandler(handler: RateLimitHandler | null): void {
  onRateLimited = handler;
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

    if (status === 401) {
      // Sesión expirada o token inválido: limpiar token y notificar.
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      onUnauthorized?.();
    } else if (status === 429) {
      const header = error.response?.headers?.['retry-after'];
      const seconds = header !== undefined ? Number(header) : NaN;
      onRateLimited?.(Number.isFinite(seconds) ? seconds : null);
    }

    return Promise.reject(error);
  },
);
