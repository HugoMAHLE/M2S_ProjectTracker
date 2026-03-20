import { Response } from 'express';
import { workspaceService } from '../services/workspaceService.js';
import { AuthRequest } from '../middleware/auth.js';
import {
  CreateWorkspaceRequest,
  UpdateWorkspaceRequest,
  AddWorkspaceMemberRequest,
} from '../models/Workspace.js';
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
    workspace_not_found: 404,
    workspace_exists: 409,
    insufficient_permissions: 403,
    user_already_member: 409,
    member_not_found: 404,
    cannot_remove_owner: 400,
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
 * Workspace Controller
 * Handles HTTP requests for workspaces
 */
export const workspaceController = {
  /**
   * GET /api/v1/workspaces
   * Get all workspaces for the current user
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
        } as ApiResponse<never>);
        return;
      }

      const result = await workspaceService.getByUserId(userId, page, limit);

      res.status(200).json({ data: result.data, meta: result.meta } as ApiResponse<never>);
    } catch (error) {
      handleError(res, error, 'Failed to get workspaces');
    }
  },

  /**
   * GET /api/v1/workspaces/:id
   * Get workspace by ID
   */
  async getById(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const workspace = await workspaceService.getById(id);

      res.status(200).json({ data: workspace } as ApiResponse<never>);
    } catch (error) {
      handleError(res, error, 'Failed to get workspace');
    }
  },

  /**
   * POST /api/v1/workspaces
   * Create a new workspace
   */
  async create(req: AuthRequest, res: Response): Promise<void> {
    try {
      const data = req.body as CreateWorkspaceRequest;
      const userId = req.user?.userId;

      if (!userId) {
        res.status(401).json({
          error: {
            code: 'unauthorized',
            message: 'User not authenticated',
            httpStatus: 401,
          },
        } as ApiResponse<never>);
        return;
      }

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

      const workspace = await workspaceService.create(data, userId);

      res.status(201).json({ data: workspace } as ApiResponse<never>);
    } catch (error) {
      handleError(res, error, 'Failed to create workspace');
    }
  },

  /**
   * PATCH /api/v1/workspaces/:id
   * Update a workspace
   */
  async update(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const data = req.body as UpdateWorkspaceRequest;

      const workspace = await workspaceService.update(id, data);

      res.status(200).json({ data: workspace } as ApiResponse<never>);
    } catch (error) {
      handleError(res, error, 'Failed to update workspace');
    }
  },

  /**
   * DELETE /api/v1/workspaces/:id
   * Delete a workspace
   */
  async delete(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      await workspaceService.delete(id);

      res.status(204).send();
    } catch (error) {
      handleError(res, error, 'Failed to delete workspace');
    }
  },

  // Workspace Members

  /**
   * GET /api/v1/workspaces/:id/members
   * Get workspace members
   */
  async getMembers(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const members = await workspaceService.getMembers(id);

      res.status(200).json({ data: members } as ApiResponse<never>);
    } catch (error) {
      handleError(res, error, 'Failed to get workspace members');
    }
  },

  /**
   * POST /api/v1/workspaces/:id/members
   * Add member to workspace
   */
  async addMember(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const data = req.body as AddWorkspaceMemberRequest;
      const userId = req.user?.userId;

      if (!userId) {
        res.status(401).json({
          error: {
            code: 'unauthorized',
            message: 'User not authenticated',
            httpStatus: 401,
          },
        } as ApiResponse<never>);
        return;
      }

      if (!data.userId) {
        res.status(400).json({
          error: {
            code: 'validation_failed',
            message: 'userId is required',
            httpStatus: 400,
          },
        } as ApiResponse<never>);
        return;
      }

      const member = await workspaceService.addMember(id, data, userId);

      res.status(201).json({ data: member } as ApiResponse<never>);
    } catch (error) {
      handleError(res, error, 'Failed to add workspace member');
    }
  },

  /**
   * PATCH /api/v1/workspaces/:id/members/:userId
   * Update member role
   */
  async updateMemberRole(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id, userId } = req.params;
      const { role } = req.body;
      const currentUserId = req.user?.userId;

      if (!currentUserId) {
        res.status(401).json({
          error: {
            code: 'unauthorized',
            message: 'User not authenticated',
            httpStatus: 401,
          },
        } as ApiResponse<never>);
        return;
      }

      if (!role) {
        res.status(400).json({
          error: {
            code: 'validation_failed',
            message: 'Role is required',
            httpStatus: 400,
          },
        } as ApiResponse<never>);
        return;
      }

      const member = await workspaceService.updateMemberRole(
        id,
        userId,
        role as 'owner' | 'admin' | 'member' | 'viewer',
        currentUserId
      );

      res.status(200).json({ data: member } as ApiResponse<never>);
    } catch (error) {
      handleError(res, error, 'Failed to update member role');
    }
  },

  /**
   * DELETE /api/v1/workspaces/:id/members/:userId
   * Remove member from workspace
   */
  async removeMember(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { id, userId } = req.params;
      const currentUserId = req.user?.userId;

      if (!currentUserId) {
        res.status(401).json({
          error: {
            code: 'unauthorized',
            message: 'User not authenticated',
            httpStatus: 401,
          },
        } as ApiResponse<never>);
        return;
      }

      await workspaceService.removeMember(id, userId, currentUserId);

      res.status(204).send();
    } catch (error) {
      handleError(res, error, 'Failed to remove workspace member');
    }
  },
};
