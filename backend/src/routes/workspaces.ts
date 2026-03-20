import { Router } from 'express';
import { workspaceController } from '../controllers/workspaceController.js';
import { verifyToken } from '../middleware/auth.js';

const router = Router();

// All routes require authentication
router.use(verifyToken);

/**
 * Workspace Routes
 * Base path: /api/v1/workspaces
 */

/**
 * GET /api/v1/workspaces
 * Get all workspaces for the current user
 */
router.get('/', workspaceController.getAll);

/**
 * GET /api/v1/workspaces/:id
 * Get workspace by ID
 */
router.get('/:id', workspaceController.getById);

/**
 * POST /api/v1/workspaces
 * Create a new workspace
 */
router.post('/', workspaceController.create);

/**
 * PATCH /api/v1/workspaces/:id
 * Update a workspace
 */
router.patch('/:id', workspaceController.update);

/**
 * DELETE /api/v1/workspaces/:id
 * Delete a workspace
 */
router.delete('/:id', workspaceController.delete);

/**
 * GET /api/v1/workspaces/:id/members
 * Get workspace members
 */
router.get('/:id/members', workspaceController.getMembers);

/**
 * POST /api/v1/workspaces/:id/members
 * Add member to workspace
 */
router.post('/:id/members', workspaceController.addMember);

/**
 * PATCH /api/v1/workspaces/:id/members/:userId
 * Update member role
 */
router.patch('/:id/members/:userId', workspaceController.updateMemberRole);

/**
 * DELETE /api/v1/workspaces/:id/members/:userId
 * Remove member from workspace
 */
router.delete('/:id/members/:userId', workspaceController.removeMember);

export default router;
