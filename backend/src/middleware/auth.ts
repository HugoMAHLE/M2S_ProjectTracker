import { Request, Response, NextFunction, RequestHandler } from 'express';
import { authService } from '../services/authService.js';
import { UserRole, JwtPayload } from '../models/User.js';
import { logger } from '../utils/logger.js';

/**
 * Extend Express Request to include user
 */
export interface AuthRequest extends Request {
  user?: JwtPayload;
}

/**
 * Extract token from Authorization header
 */
function extractToken(authHeader: string | undefined): string | null {
  if (!authHeader) {
    return null;
  }

  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return null;
  }

  return parts[1];
}

/**
 * Verify JWT token middleware
 */
export const verifyToken: RequestHandler = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = extractToken(req.headers.authorization);

    if (!token) {
      res.status(401).json({
        error: {
          code: 'no_token',
          message: 'Authorization token is required',
          httpStatus: 401,
        },
      });
      return;
    }

    const payload = authService.validateToken(token);

    if (!payload) {
      res.status(401).json({
        error: {
          code: 'invalid_token',
          message: 'Invalid or expired token',
          httpStatus: 401,
        },
      });
      return;
    }

    req.user = payload;
    next();
  } catch (error) {
    logger.error({ error }, 'Error verifying token');
    res.status(401).json({
      error: {
        code: 'unauthorized',
        message: 'Unauthorized',
        httpStatus: 401,
      },
    });
  }
};

/**
 * Role hierarchy for authorization
 */
const roleHierarchy: Record<UserRole, number> = {
  viewer: 1,
  member: 2,
  manager: 3,
  admin: 4,
};

/**
 * Require specific roles middleware factory
 * @param allowedRoles - Array of roles that are allowed to access the route
 */
export const requireRole = (...allowedRoles: UserRole[]): RequestHandler => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        res.status(401).json({
          error: {
            code: 'no_token',
            message: 'Authorization token is required',
            httpStatus: 401,
          },
        });
        return;
      }

      const userRole = req.user.role;

      // Check if user's role is in the allowed roles
      if (!allowedRoles.includes(userRole)) {
        res.status(403).json({
          error: {
            code: 'forbidden',
            message: 'Insufficient permissions',
            httpStatus: 403,
          },
        });
        return;
      }

      next();
    } catch (error) {
      logger.error({ error }, 'Error checking role permissions');
      res.status(500).json({
        error: {
          code: 'internal_error',
          message: 'Internal server error',
          httpStatus: 500,
        },
      });
    }
  };
};

/**
 * Require minimum role level (for hierarchical permissions)
 * @param minRole - Minimum role required
 */
export const requireMinRole = (minRole: UserRole): RequestHandler => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        res.status(401).json({
          error: {
            code: 'no_token',
            message: 'Authorization token is required',
            httpStatus: 401,
          },
        });
        return;
      }

      const userRoleLevel = roleHierarchy[req.user.role];
      const requiredRoleLevel = roleHierarchy[minRole];

      if (userRoleLevel < requiredRoleLevel) {
        res.status(403).json({
          error: {
            code: 'forbidden',
            message: 'Insufficient permissions',
            httpStatus: 403,
          },
        });
        return;
      }

      next();
    } catch (error) {
      logger.error({ error }, 'Error checking minimum role');
      res.status(500).json({
        error: {
          code: 'internal_error',
          message: 'Internal server error',
          httpStatus: 500,
        },
      });
    }
  };
};

/**
 * Convenience middlewares for common role requirements
 */
export const requireAdmin = requireRole('admin');
export const requireManager = requireRole('admin', 'manager');
export const requireMember = requireRole('admin', 'manager', 'member');
export const requireViewer = requireRole('admin', 'manager', 'member', 'viewer');
