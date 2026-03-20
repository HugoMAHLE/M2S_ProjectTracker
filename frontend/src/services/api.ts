import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { AuthResponse, ApiError } from '../types/auth';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001') + '/api/v1';

// Storage keys
const ACCESS_TOKEN_KEY = 'accessToken';
const REFRESH_TOKEN_KEY = 'refreshToken';
const USER_KEY = 'user';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

/**
 * Token Management
 */
export const tokenService = {
  /**
   * Get access token from storage
   */
  getAccessToken(): string | null {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  },

  /**
   * Get refresh token from storage
   */
  getRefreshToken(): string | null {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  },

  /**
   * Store tokens
   */
  setTokens(accessToken: string, refreshToken: string): void {
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  },

  /**
   * Clear tokens
   */
  clearTokens(): void {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  },

  /**
   * Get stored user
   */
  getUser(): AuthResponse['user'] | null {
    const userJson = localStorage.getItem(USER_KEY);
    if (!userJson) return null;
    try {
      return JSON.parse(userJson);
    } catch {
      return null;
    }
  },

  /**
   * Store user
   */
  setUser(user: AuthResponse['user']): void {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },

  /**
   * Clear user
   */
  clearUser(): void {
    localStorage.removeItem(USER_KEY);
  },
};

// Flag to prevent multiple refresh requests
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (error: Error) => void;
}> = [];

const processQueue = (error: Error | null, token: string | null = null): void => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token!);
    }
  });
  failedQueue = [];
};

// Request interceptor to add auth token
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = tokenService.getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ error?: ApiError }>) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // If error is 401 and not already retrying
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        // Wait for the current refresh to complete
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = tokenService.getRefreshToken();
      if (!refreshToken) {
        tokenService.clearTokens();
        tokenService.clearUser();
        window.location.href = '/login';
        return Promise.reject(error);
      }

      try {
        // Use plain axios for refresh to avoid interceptor loop
        // Configure it with the same base URL and credentials
        const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
          refreshToken,
        }, {
          withCredentials: true,
        });

        const { accessToken, refreshToken: newRefreshToken } = response.data.data;
        
        // Store tokens first
        tokenService.setTokens(accessToken, newRefreshToken);
        
        // Process queue with the new token
        processQueue(null, accessToken);

        // Clear the Authorization header and let the request interceptor add it fresh
        delete originalRequest.headers.Authorization;
        
        // Retry the request - the request interceptor will add the token from localStorage
        const retryResponse = await api(originalRequest);
        return retryResponse;
      } catch (refreshError) {
        processQueue(refreshError as Error, null);
        tokenService.clearTokens();
        tokenService.clearUser();
        window.location.href = '/login';
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

/**
 * Auth API
 */
export const authApi = {
  /**
   * Register a new user
   */
  async register(data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    role?: string;
  }): Promise<AuthResponse> {
    const response = await api.post<{ data: AuthResponse }>('/auth/register', data);
    const authResponse = response.data.data;
    tokenService.setTokens(authResponse.accessToken, authResponse.refreshToken);
    tokenService.setUser(authResponse.user);
    return authResponse;
  },

  /**
   * Login user
   */
  async login(email: string, password: string): Promise<AuthResponse> {
    const response = await api.post<{ data: AuthResponse }>('/auth/login', {
      email,
      password,
    });
    const authResponse = response.data.data;
    tokenService.setTokens(authResponse.accessToken, authResponse.refreshToken);
    tokenService.setUser(authResponse.user);
    return authResponse;
  },

  /**
   * Logout user
   */
  async logout(): Promise<void> {
    const refreshToken = tokenService.getRefreshToken();
    if (refreshToken) {
      try {
        await api.post('/auth/logout', { refreshToken });
      } catch {
        // Ignore logout errors
      }
    }
    tokenService.clearTokens();
    tokenService.clearUser();
  },

  /**
   * Get current user profile
   */
  async getProfile(): Promise<AuthResponse['user']> {
    const response = await api.get<{ data: AuthResponse['user'] }>('/auth/me');
    return response.data.data;
  },
};

export default api;
