import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { dashboardService } from '../services/dashboardService.js';
import { logger } from '../utils/logger.js';

/**
 * Dashboard Controller
 * Handles HTTP requests for dashboard and analytics
 */
export const dashboardController = {
  /**
   * GET /api/v1/dashboard
   * Get user dashboard data
   */
  async getUserDashboard(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.userId;
      const dashboardData = await dashboardService.getUserDashboard(userId);

      res.status(200).json({
        data: dashboardData,
      });
    } catch (error) {
      logger.error({ error, userId: req.user?.userId }, 'Error fetching user dashboard');
      next(error);
    }
  },

  /**
   * GET /api/v1/projects/:id/analytics
   * Get project analytics
   */
  async getProjectAnalytics(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id: projectId } = req.params;
      const userId = req.user!.userId;

      const analytics = await dashboardService.getProjectAnalytics(projectId, userId);

      res.status(200).json({
        data: analytics,
      });
    } catch (error) {
      logger.error({ error, projectId: req.params.id, userId: req.user?.userId }, 'Error fetching project analytics');
      next(error);
    }
  },

  /**
   * GET /api/v1/workspaces/:id/overview
   * Get workspace overview
   */
  async getWorkspaceOverview(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id: workspaceId } = req.params;
      const userId = req.user!.userId;

      const overview = await dashboardService.getWorkspaceOverview(workspaceId, userId);

      res.status(200).json({
        data: overview,
      });
    } catch (error) {
      logger.error({ error, workspaceId: req.params.id, userId: req.user?.userId }, 'Error fetching workspace overview');
      next(error);
    }
  },

  /**
   * GET /api/v1/projects/:id/export
   * Export project data as CSV
   */
  async exportProject(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id: projectId } = req.params;
      const userId = req.user!.userId;
      const format = req.query.format as string || 'csv';

      if (format === 'csv') {
        const csv = await dashboardService.exportProjectAsCsv(projectId, userId);

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="project-${projectId}.csv"`);
        res.status(200).send(csv);
      } else {
        res.status(400).json({
          error: {
            code: 'invalid_format',
            message: 'Unsupported export format',
            httpStatus: 400,
          },
        });
      }
    } catch (error) {
      logger.error({ error, projectId: req.params.id, userId: req.user?.userId }, 'Error exporting project');
      next(error);
    }
  },
};
