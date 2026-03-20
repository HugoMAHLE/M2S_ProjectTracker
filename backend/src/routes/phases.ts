import { Router } from 'express';
import { phaseController } from '../controllers/phaseController.js';
import { verifyToken } from '../middleware/auth.js';

const router = Router();

// All routes require authentication
router.use(verifyToken);

/**
 * Phase Routes
 * Base path: /api/v1/phases
 */

/**
 * GET /api/v1/phases
 * Get all phases with optional filters
 */
router.get('/', phaseController.getAll);

/**
 * GET /api/v1/phases/:id
 * Get phase by ID
 */
router.get('/:id', phaseController.getById);

/**
 * POST /api/v1/phases
 * Create a new phase
 */
router.post('/', phaseController.create);

/**
 * PATCH /api/v1/phases/:id
 * Update a phase
 */
router.patch('/:id', phaseController.update);

/**
 * DELETE /api/v1/phases/:id
 * Delete a phase
 */
router.delete('/:id', phaseController.delete);

/**
 * GET /api/v1/phases/:id/progress
 * Get phase progress summary
 */
router.get('/:id/progress', phaseController.getProgress);

export default router;
