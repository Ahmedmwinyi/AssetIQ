/* eslint-disable prefer-const */
import axios, { AxiosError } from 'axios';

export const API_BASE_URL = 'http://localhost:8080/api';

export const TOKEN_STORAGE_KEY = 'auth_token';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token (if any) to every request
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization = `Bearer ${token}`;
  }
  return config;
});

// Centralized response error handling
apiClient.interceptors.response.use(
  (res) => res,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      // Token expired or invalid – clear and let UI redirect to /login
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem('asset_user');
    }
    return Promise.reject(error);
  }
);

/**
 * Unwraps a single-entity response that may be wrapped in { data: ... }.
 * Handles both ApiResponse<T> and direct T returns.
 */
export function unwrapItem<T>(data: unknown): T {
  if (data && typeof data === 'object') {
    const d = data as Record<string, unknown>;
    // If it's an ApiResponse wrapper with data field
    if ('data' in d && d.data !== undefined) {
      return d.data as T;
    }
  }
  return data as T;
}

/**
 * Normalizes list/paginated responses into a flat array of items.
 * 
 * Backend returns ApiResponse<T[]> or ApiResponse<PaginatedResponse<T>>:
 * {
 *   status: "success",
 *   data: [items] OR { data: [items], page: 0, ... },
 *   message: "..."
 * }
 */
export function unwrapList<T>(data: unknown): T[] {
  if (!data || typeof data !== 'object') {
    return [];
  }

  const d = data as Record<string, unknown>;

  // First, unwrap the ApiResponse wrapper if present
  let innerData = d.data || d;

  // Now handle the inner data
  if (Array.isArray(innerData)) {
    // Simple array: data = [...]
    return innerData as T[];
  }

  if (innerData && typeof innerData === 'object') {
    const inner = innerData as Record<string, unknown>;
    
    // Paginated response: data = { data: [...], page: ..., limit: ... }
    if (Array.isArray(inner.data)) {
      return inner.data as T[];
    }
    
    // Spring Page object: content = [...]
    if (Array.isArray(inner.content)) {
      return inner.content as T[];
    }
    
    // Generic items field
    if (Array.isArray(inner.items)) {
      return inner.items as T[];
    }
  }

  return [];
}

/**
 * Extracts paginated metadata from a response.
 * Used with PaginatedResponse<T> structure.
 */
export function extractPaginationData(data: unknown): {
  page: number;
  limit: number;
  total: number;
  pages: number;
} | null {
  if (!data || typeof data !== 'object') {
    return null;
  }

  const d = data as Record<string, unknown>;
  const innerData = d.data || d;

  if (innerData && typeof innerData === 'object') {
    const inner = innerData as Record<string, unknown>;
    if ('page' in inner && 'limit' in inner && 'total' in inner) {
      return {
        page: (inner.page as number) ?? 0,
        limit: (inner.limit as number) ?? 20,
        total: (inner.total as number) ?? 0,
        pages: (inner.pages as number) ?? 0,
      };
    }
  }

  return null;
}