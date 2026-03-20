/**
 * User Role Types
 */
export type UserRole = 'admin' | 'manager' | 'member' | 'viewer';

/**
 * User Response DTO
 */
export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  areaId: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Authentication Response
 */
export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

/**
 * Login Request
 */
export interface LoginRequest {
  email: string;
  password: string;
}

/**
 * Register Request
 */
export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role?: UserRole;
}

/**
 * Refresh Token Request
 */
export interface RefreshTokenRequest {
  refreshToken: string;
}

/**
 * API Error Response
 */
export interface ApiError {
  code: string;
  message: string;
  httpStatus: number;
  fields?: Record<string, string[]>;
}
