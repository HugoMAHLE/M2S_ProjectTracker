import { Request, Response, NextFunction } from 'express';
import { commentService, CommentError } from '../services/commentService.js';
import { AuthRequest } from '../middleware/auth.js';
import { logger } from '../utils/logger.js';

/**
 * Comment Controller
 * Handles HTTP requests for comments
 */
export const commentController = {
  /**
   * Get all comments for a task
   * GET /api/v1/tasks/:taskId/comments
   */
  async getByTaskId(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { taskId } = req.params;
      const comments = await commentService.getByTaskId(taskId);
      
      res.status(200).json({
        data: comments,
      });
    } catch (error) {
      if (error instanceof CommentError) {
        res.status(error.httpStatus).json({
          error: {
            code: error.code,
            message: error.message,
            httpStatus: error.httpStatus,
          },
        });
        return;
      }
      logger.error('Error in getByTaskId', { error, params: req.params });
      next(error);
    }
  },

  /**
   * Create a new comment
   * POST /api/v1/tasks/:taskId/comments
   */
  async create(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { taskId } = req.params;
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({
          error: {
            code: 'UNAUTHORIZED',
            message: 'User not authenticated',
            httpStatus: 401,
          },
        });
        return;
      }

      const comment = await commentService.create(taskId, userId, req.body);
      
      res.status(201).json({
        data: comment,
      });
    } catch (error) {
      if (error instanceof CommentError) {
        res.status(error.httpStatus).json({
          error: {
            code: error.code,
            message: error.message,
            httpStatus: error.httpStatus,
          },
        });
        return;
      }
      logger.error('Error in create', { error, body: req.body, params: req.params });
      next(error);
    }
  },

  /**
   * Update a comment
   * PATCH /api/v1/comments/:id
   */
  async update(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({
          error: {
            code: 'UNAUTHORIZED',
            message: 'User not authenticated',
            httpStatus: 401,
          },
        });
        return;
      }

      const comment = await commentService.update(id, userId, req.body);
      
      res.status(200).json({
        data: comment,
      });
    } catch (error) {
      if (error instanceof CommentError) {
        res.status(error.httpStatus).json({
          error: {
            code: error.code,
            message: error.message,
            httpStatus: error.httpStatus,
          },
        });
        return;
      }
      logger.error('Error in update', { error, body: req.body, params: req.params });
      next(error);
    }
  },

  /**
   * Delete a comment
   * DELETE /api/v1/comments/:id
   */
  async delete(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const userId = req.user?.userId;
      if (!userId) {
        res.status(401).json({
          error: {
            code: 'UNAUTHORIZED',
            message: 'User not authenticated',
            httpStatus: 401,
          },
        });
        return;
      }

      await commentService.delete(id, userId);
      
      res.status(204).send();
    } catch (error) {
      if (error instanceof CommentError) {
        res.status(error.httpStatus).json({
          error: {
            code: error.code,
            message: error.message,
            httpStatus: error.httpStatus,
          },
        });
        return;
      }
      logger.error('Error in delete', { error, params: req.params });
      next(error);
    }
  },
};
