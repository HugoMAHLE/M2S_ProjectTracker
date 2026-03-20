import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../config/index.js';
import { userRepository, toUserResponse } from '../repositories/userRepository.js';
import { refreshTokenRepository } from '../repositories/refreshTokenRepository.js';
import { workspaceService } from './workspaceService.js';
import {
  User,
  UserResponse,
  RegisterRequest,
  LoginRequest,
  AuthResponse,
  JwtPayload,
  TokenPair,
} from '../models/User.js';
import { logger } from '../utils/logger.js';

// Password minimum requirements
const PASSWORD_MIN_LENGTH = 8;
const SALT_ROUNDS = 10;

// Token expiration times
const ACCESS_TOKEN_EXPIRY = 15 * 60 * 1000; // 15 minutes in ms
const REFRESH_TOKEN_EXPIRY = 7 * 24 * 60 * 60 * 1000; // 7 days in ms

/**
 * Validate password strength
 */
function validatePassword(password: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (password.length < PASSWORD_MIN_LENGTH) {
    errors.push(`Password must be at least ${PASSWORD_MIN_LENGTH} characters`);
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  if (!/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Validate email format
 */
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Hash password using bcrypt
 */
async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

/**
 * Compare password with hash
 */
async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Generate access token
 */
function generateAccessToken(payload: JwtPayload): string {
  return jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn as jwt.SignOptions['expiresIn'],
  });
}

/**
 * Generate refresh token
 */
function generateRefreshToken(payload: JwtPayload): string {
  return jwt.sign(payload, config.jwt.refreshSecret, {
    expiresIn: config.jwt.refreshExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

/**
 * Verify access token
 */
export function verifyAccessToken(token: string): JwtPayload {
  return jwt.verify(token, config.jwt.secret) as JwtPayload;
}

/**
 * Verify refresh token
 */
export function verifyRefreshToken(token: string): JwtPayload {
  return jwt.verify(token, config.jwt.refreshSecret) as JwtPayload;
}

/**
 * Calculate token expiry date
 */
function getTokenExpiry(milliseconds: number): Date {
  return new Date(Date.now() + milliseconds);
}

/**
 * Auth Service
 * Handles all authentication business logic
 */
export const authService = {
  /**
   * Register a new user
   */
  async register(data: RegisterRequest): Promise<AuthResponse> {
    // Validate email format
    if (!isValidEmail(data.email)) {
      const error = new Error('Invalid email format');
      (error as unknown as { code: string }).code = 'invalid_email';
      throw error;
    }

    // Validate password strength
    const passwordValidation = validatePassword(data.password);
    if (!passwordValidation.valid) {
      const error = new Error(passwordValidation.errors.join(', '));
      (error as unknown as { code: string }).code = 'weak_password';
      throw error;
    }

    // Check if email already exists
    const existingUser = await userRepository.findByEmail(data.email);
    if (existingUser) {
      const error = new Error('Email already registered');
      (error as unknown as { code: string }).code = 'email_exists';
      throw error;
    }

    // Hash password
    const passwordHash = await hashPassword(data.password);

    // Create user
    const user = await userRepository.create({
      email: data.email.toLowerCase(),
      passwordHash,
      firstName: data.firstName,
      lastName: data.lastName,
      role: data.role || 'member',
      areaId: null,
      isActive: true,
    });

    // Generate tokens
    const payload: JwtPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    const tokens = await this.generateTokensForUser(user);
    const userResponse = toUserResponse(user);

    // Create default workspace for new user
    try {
      await workspaceService.create(
        {
          name: `${user.firstName || user.email}'s Workspace`,
          description: 'Default workspace created for new user',
        },
        user.id
      );
    } catch (workspaceError) {
      // Log but don't fail registration if workspace creation fails
      logger.error({ error: workspaceError, userId: user.id }, 'Failed to create default workspace');
    }

    logger.info({ userId: user.id, email: user.email }, 'User registered successfully');

    return {
      user: userResponse,
      ...tokens,
    };
  },

  /**
   * Login user
   */
  async login(data: LoginRequest): Promise<AuthResponse> {
    // Find user by email
    const user = await userRepository.findByEmail(data.email.toLowerCase());
    if (!user) {
      const error = new Error('Invalid credentials');
      (error as unknown as { code: string }).code = 'invalid_credentials';
      throw error;
    }

    // Check if user is active
    if (!user.isActive) {
      const error = new Error('Account is deactivated');
      (error as unknown as { code: string }).code = 'account_inactive';
      throw error;
    }

    // Verify password
    const isValidPassword = await comparePassword(data.password, user.passwordHash);
    if (!isValidPassword) {
      const error = new Error('Invalid credentials');
      (error as unknown as { code: string }).code = 'invalid_credentials';
      throw error;
    }

    // Generate tokens
    const payload: JwtPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    const tokens = await this.generateTokensForUser(user);
    const userResponse = toUserResponse(user);

    logger.info({ userId: user.id, email: user.email }, 'User logged in successfully');

    return {
      user: userResponse,
      ...tokens,
    };
  },

  /**
   * Generate tokens for user (with refresh token rotation)
   */
  async generateTokensForUser(user: User): Promise<TokenPair> {
    const payload: JwtPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    // Generate new access token
    const accessToken = generateAccessToken(payload);

    // Generate new refresh token
    const refreshToken = generateRefreshToken(payload);

    // Store refresh token in database
    await refreshTokenRepository.create({
      userId: user.id,
      token: refreshToken,
      expiresAt: getTokenExpiry(REFRESH_TOKEN_EXPIRY),
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: ACCESS_TOKEN_EXPIRY,
    };
  },

  /**
   * Refresh access token
   */
  async refreshToken(refreshToken: string): Promise<TokenPair> {
    // Verify refresh token
    let payload: JwtPayload;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      const error = new Error('Invalid or expired refresh token');
      (error as unknown as { code: string }).code = 'invalid_refresh_token';
      throw error;
    }

    // Check if refresh token exists in database
    const storedToken = await refreshTokenRepository.findByToken(refreshToken);
    if (!storedToken) {
      const error = new Error('Refresh token not found');
      (error as unknown as { code: string }).code = 'invalid_refresh_token';
      throw error;
    }

    // Check if refresh token is expired
    if (new Date() > storedToken.expiresAt) {
      await refreshTokenRepository.deleteByToken(refreshToken);
      const error = new Error('Refresh token expired');
      (error as unknown as { code: string }).code = 'refresh_token_expired';
      throw error;
    }

    // Get user
    const user = await userRepository.findById(payload.userId);
    if (!user) {
      const error = new Error('User not found');
      (error as unknown as { code: string }).code = 'user_not_found';
      throw error;
    }

    // Check if user is active
    if (!user.isActive) {
      const error = new Error('Account is deactivated');
      (error as unknown as { code: string }).code = 'account_inactive';
      throw error;
    }

    // Delete old refresh token (rotation)
    await refreshTokenRepository.deleteByToken(refreshToken);

    // Generate new tokens
    const tokens = await this.generateTokensForUser(user);

    logger.info({ userId: user.id }, 'Token refreshed successfully');

    return tokens;
  },

  /**
   * Logout user (invalidate refresh token)
   */
  async logout(refreshToken: string): Promise<void> {
    // Delete refresh token from database
    await refreshTokenRepository.deleteByToken(refreshToken);

    logger.info({}, 'User logged out successfully');
  },

  /**
   * Get current user profile
   */
  async getProfile(userId: string): Promise<UserResponse> {
    const user = await userRepository.findById(userId);
    if (!user) {
      const error = new Error('User not found');
      (error as unknown as { code: string }).code = 'user_not_found';
      throw error;
    }

    return toUserResponse(user);
  },

  /**
   * Validate access token (for middleware)
   */
  validateToken(token: string): JwtPayload | null {
    try {
      return verifyAccessToken(token);
    } catch {
      return null;
    }
  },
};
