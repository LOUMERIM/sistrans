// ---------------------------------------------------------------------
//  Cliente HTTP central (axios). Injeta o JWT em toda requisição e trata
//  401 de forma global. Espelha o interceptor do front Angular.
// ---------------------------------------------------------------------
import axios, { AxiosError } from 'axios';
import { env } from '../config/env';
import { getToken, clearToken } from '../auth/token';

export const api = axios.create({
  baseURL: env.apiBase,
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
});

// Anexa o Bearer token (se houver) a cada requisição.
api.interceptors.request.use(async (config) => {
  const token = await getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Callback opcional para reagir a sessão expirada (setado pelo AuthContext).
let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn;
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    if (error.response?.status === 401) {
      await clearToken();
      onUnauthorized?.();
    }
    return Promise.reject(error);
  },
);
