import { Router } from 'express';
import { areaController } from '../controllers/areaController.js';
import { verifyToken } from '../middleware/auth.js';

const router = Router();

// All routes require authentication
router.use(verifyToken);

/**
 * Area Routes
 * Base path: /api/v1/areas
 */

/**
 * GET /api/v1/areas
 * Get all areas
 */
router.get('/', areaController.getAll);

/**
 * GET /api/v1/areas/:id
 * Get area by ID
 */
router.get('/:id', areaController.getById);

/**
 * POST /api/v1/areas
 * Create a new area
 */
router.post('/', areaController.create);

/**
 * PATCH /api/v1/areas/:id
 * Update an area
 */
router.patch('/:id', areaController.update);

/**
 * DELETE /api/v1/areas/:id
 * Delete an area
 */
router.delete('/:id', areaController.delete);

export default router;
