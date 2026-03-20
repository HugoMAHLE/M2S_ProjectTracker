import { Response } from 'express';
import { phaseService } from '../services/phaseService.js';
import { AuthRequest } from '../middleware/auth.js';
import { CreatePhaseRequest, UpdatePhaseRequest } from '../models/Phase.js';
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
function handleError(
  res: Response,
  error: unknown,
  defaultMessage = 'An error occurred'
): void {
  const err = error as Error & { code?: string; httpStatus?: number };

  logger.error({ error: err }, defaultMessage);

  const httpStatus = err.httpStatus || 500;
  const message = err.message || defaultMessage;

  const errorCodeMap: Record<string, number> = {
    phase_not_found: 404,
    project_not_found: 404,
    access_denied: 403,
    validation_failed: 400,
    delete_failed: 500,
  };

  const statusCode = errorCodeMap[err.code || ''] || httpStatus;

  res.status(statusCode).json({
    error: {
      code: err.code || 'internal_error',
      message,
      httpStatus: statusCode,
    },
  });
}

/**
 * Phase Controller
 * Handles HTTP requests for phases
 */
export const phaseController = {
  /**
   * GET /api/v1/phases
   * Get all phases with optional filters
   */
  async getAll(req: AuthRequest, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      const options: {
        projectId?: string;
        page: number;
        limit: number;
        sortBy?: 'name' | 'order' | 'createdAt' | 'updatedAt' | 'startDate' | 'endDate';
        sortOrder?: 'asc' | 'desc';
      } = {
        page,
        limit,
      };

      if (req.query.projectId) {
        options.projectId = req.query.projectId as string;
      }

      if (req.query.sortBy) {
        options.sortBy = req.query.sortBy as 'name' | 'order' | 'createdAt' | 'updatedAt' | 'startDate' | 'endDate';
      }

      if (req.query.sortOrder) {
        options.sortOrder = req.query.sortOrder as 'asc' | 'desc';
      }

      const result = await phaseService.getAll(options);

      res.status(200).json({ data: result.data, meta: result.meta });
    } catch (error) {
      handleError(res, error, 'Failed to get phases');
    }
  },

  /**
   * GET /api/v1/phases/:id
   * Get phase by ID
   */
  async getById(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const userId = req.user?.userId;

      if (!userId) {
        res.status(401).json({
          error: {
            code: 'unauthorized',
            message: 'User not authenticated',
            httpStatus: 401,
          },
        });
        return;
      }

      const phase = await phaseService.getById(id, userId);

      res.status(200).json({ data: phase });
    } catch (error) {
      handleError(res, error, 'Failed to get phase');
    }
  },

  /**
   * POST /api/v1/phases
   * Create a new phase
   */
  async create(req: AuthRequest, res: Response): Promise<void> {
    try {
      const data = req.body as CreatePhaseRequest;
      const userId = req.user?.userId;

      if (!userId) {
        res.status(401).json({
          error: {
            code: 'unauthorized',
            message: 'User not authenticated',
            httpStatus: 401,
          },
        });
        return;
      }

      if (!data.projectId || !data.name) {
        res.status(400).json({
          error: {
            code: 'validation_failed',
            message: 'projectId and name are required',
            httpStatus: 400,
          },
        });
        return;
      }

      const phase = await phaseService.create(data, userId);

      res.status(201).json({ data: phase });
    } catch (error) {
      handleError(res, error, 'Failed to create phase');
    }
  },

  /**
   * PATCH /api/v1/phases/:id
   * Update a phase
   */
  async update(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const data = req.body as UpdatePhaseRequest;
      const userId = req.user?.userId;

      if (!userId) {
        res.status(401).json({
          error: {
            code: 'unauthorized',
            message: 'User not authenticated',
            httpStatus: 401,
          },
        });
        return;
      }

      const phase = await phaseService.update(id, data, userId);

      res.status(200).json({ data: phase });
    } catch (error) {
      handleError(res, error, 'Failed to update phase');
    }
  },

  /**
   * DELETE /api/v1/phases/:id
   * Delete a phase
   */
  async delete(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const userId = req.user?.userId;

      if (!userId) {
        res.status(401).json({
          error: {
            code: 'unauthorized',
            message: 'User not authenticated',
            httpStatus: 401,
          },
        });
        return;
      }

      await phaseService.delete(id, userId);

      res.status(204).send();
    } catch (error) {
      handleError(res, error, 'Failed to delete phase');
    }
  },

  /**
   * GET /api/v1/phases/:id/progress
   * Get phase progress summary
   */
  async getProgress(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const userId = req.user?.userId;

      if (!userId) {
        res.status(401).json({
          error: {
            code: 'unauthorized',
            message: 'User not authenticated',
            httpStatus: 401,
          },
        });
        return;
      }

      const progress = await phaseService.getProgress(id, userId);

      res.status(200).json({ data: progress });
    } catch (error) {
      handleError(res, error, 'Failed to get phase progress');
    }
  },
};
