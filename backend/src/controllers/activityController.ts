import { Response } from 'express';
import { activityService } from '../services/activityService.js';
import { AuthRequest } from '../middleware/auth.js';
import { CreateActivityRequest, UpdateActivityRequest } from '../models/Activity.js';
import { TaskStatus } from '../models/Task.js';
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
    activity_not_found: 404,
    task_not_found: 404,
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
 * Activity Controller
 * Handles HTTP requests for activities
 */
export const activityController = {
  /**
   * GET /api/v1/activities
   * Get all activities with optional filters
   */
  async getAll(req: AuthRequest, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      const options: {
        taskId?: string;
        status?: TaskStatus;
        assignedTo?: string;
        createdBy?: string;
        page: number;
        limit: number;
        sortBy?: 'title' | 'status' | 'createdAt' | 'updatedAt' | 'startedAt' | 'completedAt';
        sortOrder?: 'asc' | 'desc';
      } = {
        page,
        limit,
      };

      if (req.query.taskId) options.taskId = req.query.taskId as string;
      if (req.query.status) options.status = req.query.status as TaskStatus;
      if (req.query.assignedTo) options.assignedTo = req.query.assignedTo as string;
      if (req.query.createdBy) options.createdBy = req.query.createdBy as string;
      if (req.query.sortBy) options.sortBy = req.query.sortBy as any;
      if (req.query.sortOrder) options.sortOrder = req.query.sortOrder as any;

      const result = await activityService.getAll(options);

      res.status(200).json({ data: result.data, meta: result.meta });
    } catch (error) {
      handleError(res, error, 'Failed to get activities');
    }
  },

  /**
   * GET /api/v1/activities/:id
   * Get activity by ID
   */
  async getById(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const userId = req.user?.userId;

      if (!userId) {
        res.status(401).json({
          error: { code: 'unauthorized', message: 'User not authenticated', httpStatus: 401 },
        });
        return;
      }

      const activity = await activityService.getById(id, userId);

      res.status(200).json({ data: activity });
    } catch (error) {
      handleError(res, error, 'Failed to get activity');
    }
  },

  /**
   * POST /api/v1/activities
   * Create a new activity
   */
  async create(req: AuthRequest, res: Response): Promise<void> {
    try {
      const data = req.body as CreateActivityRequest;
      const userId = req.user?.userId;

      if (!userId) {
        res.status(401).json({
          error: { code: 'unauthorized', message: 'User not authenticated', httpStatus: 401 },
        });
        return;
      }

      if (!data.taskId || !data.title) {
        res.status(400).json({
          error: {
            code: 'validation_failed',
            message: 'taskId and title are required',
            httpStatus: 400,
          },
        });
        return;
      }

      const activity = await activityService.create(data, userId);

      res.status(201).json({ data: activity });
    } catch (error) {
      handleError(res, error, 'Failed to create activity');
    }
  },

  /**
   * PATCH /api/v1/activities/:id
   * Update an activity
   */
  async update(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const data = req.body as UpdateActivityRequest;
      const userId = req.user?.userId;

      if (!userId) {
        res.status(401).json({
          error: { code: 'unauthorized', message: 'User not authenticated', httpStatus: 401 },
        });
        return;
      }

      const activity = await activityService.update(id, data, userId);

      res.status(200).json({ data: activity });
    } catch (error) {
      handleError(res, error, 'Failed to update activity');
    }
  },

  /**
   * DELETE /api/v1/activities/:id
   * Delete an activity
   */
  async delete(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const userId = req.user?.userId;

      if (!userId) {
        res.status(401).json({
          error: { code: 'unauthorized', message: 'User not authenticated', httpStatus: 401 },
        });
        return;
      }

      await activityService.delete(id, userId);

      res.status(204).send();
    } catch (error) {
      handleError(res, error, 'Failed to delete activity');
    }
  },

  /**
   * PATCH /api/v1/activities/:id/status
   * Update activity status
   */
  async updateStatus(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const userId = req.user?.userId;

      if (!userId) {
        res.status(401).json({
          error: { code: 'unauthorized', message: 'User not authenticated', httpStatus: 401 },
        });
        return;
      }

      if (!status) {
        res.status(400).json({
          error: { code: 'validation_failed', message: 'status is required', httpStatus: 400 },
        });
        return;
      }

      const activity = await activityService.updateStatus(id, status as TaskStatus, userId);

      res.status(200).json({ data: activity });
    } catch (error) {
      handleError(res, error, 'Failed to update activity status');
    }
  },
};
