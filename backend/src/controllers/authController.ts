import { Request, Response } from 'express';
import { authService } from '../services/authService.js';
import { AuthRequest } from '../middleware/auth.js';
import { RegisterRequest, LoginRequest, RefreshTokenRequest } from '../models/User.js';
import { logger } from '../utils/logger.js';

/**
 * Standard API response wrapper
 */
interface ApiResponse<T> {
  data?: T;
  error?: {
    code: string;
    message: string;
    httpStatus: number;
    fields?: Record<string, string[]>;
  };
}

/**
 * Handle errors and send appropriate response
 */
function handleError(res: Response, error: unknown, defaultMessage = 'An error occurred'): void {
  const err = error as Error & { code?: string; httpStatus?: number };
  
  logger.error({ error }, defaultMessage);

  const httpStatus = err.httpStatus || 500;
  const message = err.message || defaultMessage;

  // Map known error codes to HTTP status codes
  const errorCodeMap: Record<string, number> = {
    invalid_email: 400,
    weak_password: 400,
    email_exists: 409,
    invalid_credentials: 401,
    account_inactive: 403,
    invalid_refresh_token: 401,
    refresh_token_expired: 401,
    user_not_found: 404,
  };

  const statusCode = errorCodeMap[err.code || ''] || httpStatus;

  res.status(statusCode).json({
    error: {
      code: err.code || 'internal_error',
      message,
      httpStatus: statusCode,
    },
  } as ApiResponse<never>);
}

/**
 * Auth Controller
 * Handles HTTP requests for authentication
 */
export const authController = {
  /**
   * POST /api/v1/auth/register
   * Register a new user
   */
  async register(req: Request, res: Response): Promise<void> {
    try {
      const data = req.body as RegisterRequest;

      // Validate required fields
      if (!data.email || !data.password || !data.firstName || !data.lastName) {
        res.status(400).json({
          error: {
            code: 'validation_failed',
            message: 'Missing required fields: email, password, firstName, lastName',
            httpStatus: 400,
          },
        } as ApiResponse<never>);
        return;
      }

      const result = await authService.register(data);

      res.status(201).json({
        data: result,
      });
    } catch (error) {
      handleError(res, error, 'Registration failed');
    }
  },

  /**
   * POST /api/v1/auth/login
   * Login user
   */
  async login(req: Request, res: Response): Promise<void> {
    try {
      const data = req.body as LoginRequest;

      // Validate required fields
      if (!data.email || !data.password) {
        res.status(400).json({
          error: {
            code: 'validation_failed',
            message: 'Missing required fields: email, password',
            httpStatus: 400,
          },
        } as ApiResponse<never>);
        return;
      }

      const result = await authService.login(data);

      res.status(200).json({
        data: result,
      });
    } catch (error) {
      handleError(res, error, 'Login failed');
    }
  },

  /**
   * POST /api/v1/auth/refresh
   * Refresh access token
   */
  async refresh(req: Request, res: Response): Promise<void> {
    try {
      const data = req.body as RefreshTokenRequest;

      // Validate required fields
      if (!data.refreshToken) {
        res.status(400).json({
          error: {
            code: 'validation_failed',
            message: 'Missing required field: refreshToken',
            httpStatus: 400,
          },
        } as ApiResponse<never>);
        return;
      }

      const result = await authService.refreshToken(data.refreshToken);

      res.status(200).json({
        data: result,
      });
    } catch (error) {
      handleError(res, error, 'Token refresh failed');
    }
  },

  /**
   * POST /api/v1/auth/logout
   * Logout user
   */
  async logout(req: Request, res: Response): Promise<void> {
    try {
      const data = req.body as RefreshTokenRequest;

      // Validate required fields
      if (!data.refreshToken) {
        res.status(400).json({
          error: {
            code: 'validation_failed',
            message: 'Missing required field: refreshToken',
            httpStatus: 400,
          },
        } as ApiResponse<never>);
        return;
      }

      await authService.logout(data.refreshToken);

      res.status(204).send();
    } catch (error) {
      handleError(res, error, 'Logout failed');
    }
  },

  /**
   * GET /api/v1/auth/me
   * Get current user profile
   */
  async me(req: AuthRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          error: {
            code: 'unauthorized',
            message: 'Unauthorized',
            httpStatus: 401,
          },
        } as ApiResponse<never>);
        return;
      }

      const user = await authService.getProfile(req.user.userId);

      res.status(200).json({
        data: user,
      });
    } catch (error) {
      handleError(res, error, 'Failed to get user profile');
    }
  },
};
