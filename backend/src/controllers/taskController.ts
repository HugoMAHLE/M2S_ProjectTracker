import { Response } from 'express';
import { taskService } from '../services/taskService.js';
import { AuthRequest } from '../middleware/auth.js';
import { CreateTaskRequest, UpdateTaskRequest, TaskStatus, TaskPriority } from '../models/Task.js';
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
    task_not_found: 404,
    phase_not_found: 404,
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
 * Task Controller
 * Handles HTTP requests for tasks
 */
export const taskController = {
  /**
   * GET /api/v1/tasks
   * Get all tasks with optional filters
   */
  async getAll(req: AuthRequest, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      const options: {
        phaseId?: string;
        status?: TaskStatus;
        priority?: TaskPriority;
        assignedTo?: string;
        createdBy?: string;
        page: number;
        limit: number;
        sortBy?: 'title' | 'status' | 'priority' | 'order' | 'createdAt' | 'updatedAt' | 'dueDate';
        sortOrder?: 'asc' | 'desc';
      } = {
        page,
        limit,
      };

      if (req.query.phaseId) options.phaseId = req.query.phaseId as string;
      if (req.query.status) options.status = req.query.status as TaskStatus;
      if (req.query.priority) options.priority = req.query.priority as TaskPriority;
      if (req.query.assignedTo) options.assignedTo = req.query.assignedTo as string;
      if (req.query.createdBy) options.createdBy = req.query.createdBy as string;
      if (req.query.sortBy) options.sortBy = req.query.sortBy as any;
      if (req.query.sortOrder) options.sortOrder = req.query.sortOrder as any;

      const result = await taskService.getAll(options);

      res.status(200).json({ data: result.data, meta: result.meta });
    } catch (error) {
      handleError(res, error, 'Failed to get tasks');
    }
  },

  /**
   * GET /api/v1/tasks/:id
   * Get task by ID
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

      const task = await taskService.getById(id, userId);

      res.status(200).json({ data: task });
    } catch (error) {
      handleError(res, error, 'Failed to get task');
    }
  },

  /**
   * POST /api/v1/tasks
   * Create a new task
   */
  async create(req: AuthRequest, res: Response): Promise<void> {
    try {
      const data = req.body as CreateTaskRequest;
      const userId = req.user?.userId;

      if (!userId) {
        res.status(401).json({
          error: { code: 'unauthorized', message: 'User not authenticated', httpStatus: 401 },
        });
        return;
      }

      // Validate required fields
      const missingFields: string[] = [];
      if (!data.phaseId) {
        missingFields.push('phaseId');
      }
      if (!data.title) {
        missingFields.push('title');
      }

      if (missingFields.length > 0) {
        res.status(400).json({
          error: {
            code: 'validation_failed',
            message: `Missing required field(s): ${missingFields.join(', ')}`,
            httpStatus: 400,
            fields: {
              [missingFields[0]]: ['is required'],
            },
          },
        });
        return;
      }

      const task = await taskService.create(data, userId);

      res.status(201).json({ data: task });
    } catch (error) {
      handleError(res, error, 'Failed to create task');
    }
  },

  /**
   * PATCH /api/v1/tasks/:id
   * Update a task
   */
  async update(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const data = req.body as UpdateTaskRequest;
      const userId = req.user?.userId;

      if (!userId) {
        res.status(401).json({
          error: { code: 'unauthorized', message: 'User not authenticated', httpStatus: 401 },
        });
        return;
      }

      const task = await taskService.update(id, data, userId);

      res.status(200).json({ data: task });
    } catch (error) {
      handleError(res, error, 'Failed to update task');
    }
  },

  /**
   * DELETE /api/v1/tasks/:id
   * Delete a task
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

      await taskService.delete(id, userId);

      res.status(204).send();
    } catch (error) {
      handleError(res, error, 'Failed to delete task');
    }
  },

  /**
   * PATCH /api/v1/tasks/:id/status
   * Update task status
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

      const task = await taskService.updateStatus(id, status as TaskStatus, userId);

      res.status(200).json({ data: task });
    } catch (error) {
      handleError(res, error, 'Failed to update task status');
    }
  },
};
