import { Request, Response, NextFunction } from 'express';
import { activityLogService, ActivityLogError } from '../services/activityLogService.js';
import { AuthRequest } from '../middleware/auth.js';
import { EntityType } from '../models/ActivityLog.js';
import { logger } from '../utils/logger.js';

/**
 * ActivityLog Controller
 * Handles HTTP requests for activity logs
 */
export const activityLogController = {
  /**
   * Get all activity logs with filters
   * GET /api/v1/activities
   */
  async getAll(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { entityType, entityId, userId, limit, offset } = req.query;

      const params = {
        entityType: entityType as EntityType | undefined,
        entityId: entityId as string | undefined,
        userId: userId as string | undefined,
        limit: limit ? parseInt(limit as string, 10) : 50,
        offset: offset ? parseInt(offset as string, 10) : 0,
      };

      const result = await activityLogService.getAll(params);
      
      res.status(200).json(result);
    } catch (error) {
      if (error instanceof ActivityLogError) {
        res.status(error.httpStatus).json({
          error: {
            code: error.code,
            message: error.message,
            httpStatus: error.httpStatus,
          },
        });
        return;
      }
      logger.error('Error in getAll activities', { error, query: req.query });
      next(error);
    }
  },

  /**
   * Get activity logs for a specific entity
   * GET /api/v1/activities?entityType=task&entityId=xxx
   */
  async getByEntity(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { entityType, entityId } = req.query;

      if (!entityType || !entityId) {
        res.status(400).json({
          error: {
            code: 'BAD_REQUEST',
            message: 'entityType and entityId are required',
            httpStatus: 400,
          },
        });
        return;
      }

      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
      const logs = await activityLogService.getByEntity(
        entityType as EntityType,
        entityId as string,
        limit
      );
      
      res.status(200).json({
        data: logs,
      });
    } catch (error) {
      if (error instanceof ActivityLogError) {
        res.status(error.httpStatus).json({
          error: {
            code: error.code,
            message: error.message,
            httpStatus: error.httpStatus,
          },
        });
        return;
      }
      logger.error('Error in getByEntity activities', { error, query: req.query });
      next(error);
    }
  },
};
