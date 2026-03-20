import { Router } from 'express';
import { dashboardController } from '../controllers/dashboardController.js';
import { verifyToken } from '../middleware/auth.js';

const router = Router();

// All routes require authentication
router.use(verifyToken);

/**
 * Dashboard Routes
 * Base path: /api/v1/dashboard
 */

/**
 * GET /api/v1/dashboard
 * Get user dashboard data
 */
router.get('/', dashboardController.getUserDashboard);

/**
 * GET /api/v1/projects/:id/analytics
 * Get project analytics
 */
router.get('/projects/:id/analytics', dashboardController.getProjectAnalytics);

/**
 * GET /api/v1/workspaces/:id/overview
 * Get workspace overview
 */
router.get('/workspaces/:id/overview', dashboardController.getWorkspaceOverview);

/**
 * GET /api/v1/projects/:id/export
 * Export project data
 */
router.get('/projects/:id/export', dashboardController.exportProject);

export default router;
