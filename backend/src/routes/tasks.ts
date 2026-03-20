import { Router } from 'express';
import { taskController } from '../controllers/taskController.js';
import { verifyToken } from '../middleware/auth.js';

const router = Router();

// All routes require authentication
router.use(verifyToken);

/**
 * Task Routes
 * Base path: /api/v1/tasks
 */

/**
 * GET /api/v1/tasks
 * Get all tasks with optional filters
 */
router.get('/', taskController.getAll);

/**
 * GET /api/v1/tasks/:id
 * Get task by ID
 */
router.get('/:id', taskController.getById);

/**
 * POST /api/v1/tasks
 * Create a new task
 */
router.post('/', taskController.create);

/**
 * PATCH /api/v1/tasks/:id
 * Update a task
 */
router.patch('/:id', taskController.update);

/**
 * DELETE /api/v1/tasks/:id
 * Delete a task
 */
router.delete('/:id', taskController.delete);

/**
 * PATCH /api/v1/tasks/:id/status
 * Update task status
 */
router.patch('/:id/status', taskController.updateStatus);

export default router;
