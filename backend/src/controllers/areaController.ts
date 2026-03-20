import { Response } from 'express';
import { areaService } from '../services/areaService.js';
import { AuthRequest } from '../middleware/auth.js';
import { CreateAreaRequest, UpdateAreaRequest } from '../models/Area.js';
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
    area_not_found: 404,
    area_exists: 409,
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
  } as ApiResponse<never>);
}

/**
 * Area Controller
 * Handles HTTP requests for areas
 */
export const areaController = {
  /**
   * GET /api/v1/areas
   * Get all areas with pagination
   */
  async getAll(req: AuthRequest, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      const result = await areaService.getAll(page, limit);

      res.status(200).json({ data: result.data, meta: result.meta } as ApiResponse<never>);
    } catch (error) {
      handleError(res, error, 'Failed to get areas');
    }
  },

  /**
   * GET /api/v1/areas/:id
   * Get area by ID
   */
  async getById(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const area = await areaService.getById(id);

      res.status(200).json({ data: area } as ApiResponse<never>);
    } catch (error) {
      handleError(res, error, 'Failed to get area');
    }
  },

  /**
   * POST /api/v1/areas
   * Create a new area
   */
  async create(req: AuthRequest, res: Response): Promise<void> {
    try {
      const data = req.body as CreateAreaRequest;

      if (!data.name) {
        res.status(400).json({
          error: {
            code: 'validation_failed',
            message: 'Name is required',
            httpStatus: 400,
          },
        } as ApiResponse<never>);
        return;
      }

      const area = await areaService.create(data);

      res.status(201).json({ data: area } as ApiResponse<never>);
    } catch (error) {
      handleError(res, error, 'Failed to create area');
    }
  },

  /**
   * PATCH /api/v1/areas/:id
   * Update an area
   */
  async update(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const data = req.body as UpdateAreaRequest;

      const area = await areaService.update(id, data);

      res.status(200).json({ data: area } as ApiResponse<never>);
    } catch (error) {
      handleError(res, error, 'Failed to update area');
    }
  },

  /**
   * DELETE /api/v1/areas/:id
   * Delete an area
   */
  async delete(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      await areaService.delete(id);

      res.status(204).send();
    } catch (error) {
      handleError(res, error, 'Failed to delete area');
    }
  },
};
