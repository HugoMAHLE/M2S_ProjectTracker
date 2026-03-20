import { Response } from 'express';
import { projectService } from '../services/projectService.js';
import { AuthRequest } from '../middleware/auth.js';
import { CreateProjectRequest, UpdateProjectRequest, ProjectStatus } from '../models/Project.js';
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
    project_not_found: 404,
    workspace_not_found: 404,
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
 * Project Controller
 * Handles HTTP requests for projects
 */
export const projectController = {
  /**
   * GET /api/v1/projects
   * Get all projects with optional filters
   */
  async getAll(req: AuthRequest, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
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

      const options: {
        workspaceId?: string;
        status?: ProjectStatus;
        ownerId?: string;
        page: number;
        limit: number;
        sortBy?: 'name' | 'createdAt' | 'updatedAt' | 'startDate' | 'endDate';
        sortOrder?: 'asc' | 'desc';
      } = {
        page,
        limit,
      };

      if (req.query.workspaceId) {
        options.workspaceId = req.query.workspaceId as string;
      }

      if (req.query.status) {
        options.status = req.query.status as ProjectStatus;
      }

      if (req.query.ownerId) {
        options.ownerId = req.query.ownerId as string;
      }

      if (req.query.sortBy) {
        options.sortBy = req.query.sortBy as 'name' | 'createdAt' | 'updatedAt' | 'startDate' | 'endDate';
      }

      if (req.query.sortOrder) {
        options.sortOrder = req.query.sortOrder as 'asc' | 'desc';
      }

      const result = await projectService.getAll(options);

      res.status(200).json({ data: result.data, meta: result.meta });
    } catch (error) {
      handleError(res, error, 'Failed to get projects');
    }
  },

  /**
   * GET /api/v1/projects/:id
   * Get project by ID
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

      const project = await projectService.getById(id, userId);

      res.status(200).json({ data: project });
    } catch (error) {
      handleError(res, error, 'Failed to get project');
    }
  },

  /**
   * POST /api/v1/projects
   * Create a new project
   */
  async create(req: AuthRequest, res: Response): Promise<void> {
    try {
      const data = req.body as CreateProjectRequest;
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

      if (!data.workspaceId || !data.name) {
        res.status(400).json({
          error: {
            code: 'validation_failed',
            message: 'workspaceId and name are required',
            httpStatus: 400,
          },
        });
        return;
      }

      const project = await projectService.create(data, userId);

      res.status(201).json({ data: project });
    } catch (error) {
      handleError(res, error, 'Failed to create project');
    }
  },

  /**
   * PATCH /api/v1/projects/:id
   * Update a project
   */
  async update(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const data = req.body as UpdateProjectRequest;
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

      const project = await projectService.update(id, data, userId);

      res.status(200).json({ data: project });
    } catch (error) {
      handleError(res, error, 'Failed to update project');
    }
  },

  /**
   * DELETE /api/v1/projects/:id
   * Delete a project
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

      await projectService.delete(id, userId);

      res.status(204).send();
    } catch (error) {
      handleError(res, error, 'Failed to delete project');
    }
  },

  /**
   * GET /api/v1/projects/:id/progress
   * Get project progress summary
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

      const progress = await projectService.getProgress(id, userId);

      res.status(200).json({ data: progress });
    } catch (error) {
      handleError(res, error, 'Failed to get project progress');
    }
  },

  /**
   * GET /api/v1/projects/:id/gantt
   * Get project Gantt chart data (phases with tasks)
   */
  async getGanttData(req: AuthRequest, res: Response): Promise<void> {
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

      const ganttData = await projectService.getGanttData(id, userId);

      res.status(200).json({ data: ganttData });
    } catch (error) {
      handleError(res, error, 'Failed to get Gantt data');
    }
  },
};
