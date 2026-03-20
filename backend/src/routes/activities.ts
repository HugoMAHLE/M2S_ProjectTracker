import { Router } from 'express';
import { activityLogController } from '../controllers/activityLogController.js';
import { verifyToken } from '../middleware/auth.js';

const router = Router();

// All routes require authentication
router.use(verifyToken);

/**
 * Activity Log Routes
 * Base path: /api/v1/activities
 */

/**
 * GET /api/v1/activities
 * Get all activity logs with optional filters
 * Query params: entityType, entityId, userId, limit, offset
 */
router.get('/', activityLogController.getByEntity);

export default router;
