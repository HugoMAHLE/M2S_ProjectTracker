import { Router } from 'express';
import { commentController } from '../controllers/commentController.js';
import { verifyToken } from '../middleware/auth.js';

const router = Router();

// All routes require authentication
router.use(verifyToken);

/**
 * Comment Routes
 * These are mounted under tasks, so base path is handled by parent router
 */

/**
 * GET /api/v1/tasks/:taskId/comments
 * Get all comments for a task
 */
router.get('/tasks/:taskId/comments', commentController.getByTaskId);

/**
 * POST /api/v1/tasks/:taskId/comments
 * Add a comment to a task
 */
router.post('/tasks/:taskId/comments', commentController.create);

/**
 * PATCH /api/v1/comments/:id
 * Update a comment
 */
router.patch('/comments/:id', commentController.update);

/**
 * DELETE /api/v1/comments/:id
 * Delete a comment
 */
router.delete('/comments/:id', commentController.delete);

export default router;
