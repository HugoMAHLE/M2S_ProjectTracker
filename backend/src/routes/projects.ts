import { Router } from 'express';
import { projectController } from '../controllers/projectController.js';
import { dashboardController } from '../controllers/dashboardController.js';
import { verifyToken } from '../middleware/auth.js';

const router = Router();

// All routes require authentication
router.use(verifyToken);

/**
 * Project Routes
 * Base path: /api/v1/projects
 */

/**
 * GET /api/v1/projects
 * Get all projects with optional filters
 */
router.get('/', projectController.getAll);

/**
 * GET /api/v1/projects/:id
 * Get project by ID
 */
router.get('/:id', projectController.getById);

/**
 * POST /api/v1/projects
 * Create a new project
 */
router.post('/', projectController.create);

/**
 * PATCH /api/v1/projects/:id
 * Update a project
 */
router.patch('/:id', projectController.update);

/**
 * DELETE /api/v1/projects/:id
 * Delete a project
 */
router.delete('/:id', projectController.delete);

/**
 * GET /api/v1/projects/:id/progress
 * Get project progress summary
 */
router.get('/:id/progress', projectController.getProgress);

/**
 * GET /api/v1/projects/:id/gantt
 * Get project Gantt chart data
 */
router.get('/:id/gantt', projectController.getGanttData);

/**
 * GET /api/v1/projects/:id/analytics
 * Get project analytics
 */
router.get('/:id/analytics', dashboardController.getProjectAnalytics);

/**
 * GET /api/v1/projects/:id/export
 * Export project data as CSV
 */
router.get('/:id/export', dashboardController.exportProject);

export default router;
