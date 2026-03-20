/**
 * User Role Types
 * Defines the available roles in the system
 */
export type UserRole = 'admin' | 'manager' | 'member' | 'viewer';

/**
 * User Entity Interface
 * Represents a user in the system
 */
export interface User {
  id: string;
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  areaId: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * User Response DTO (without password)
 * Used for API responses
 */
export interface UserResponse {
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
 * User Registration Request
 */
export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role?: UserRole;
}

/**
 * User Login Request
 */
export interface LoginRequest {
  email: string;
  password: string;
}

/**
 * Authentication Response
 */
export interface AuthResponse {
  user: UserResponse;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

/**
 * Refresh Token Request
 */
export interface RefreshTokenRequest {
  refreshToken: string;
}

/**
 * Refresh Token Entity
 */
export interface RefreshToken {
  id: string;
  userId: string;
  token: string;
  expiresAt: Date;
  createdAt: Date;
}

/**
 * JWT Payload
 */
export interface JwtPayload {
  userId: string;
  email: string;
  role: UserRole;
}

/**
 * Token Pair
 */
export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}
