import { workspaceRepository } from '../repositories/workspaceRepository.js';
import {
  Workspace,
  WorkspaceResponse,
  WorkspaceMember,
  WorkspaceMemberResponse,
  CreateWorkspaceRequest,
  UpdateWorkspaceRequest,
  AddWorkspaceMemberRequest,
  toWorkspaceResponse,
  toWorkspaceMemberResponse,
} from '../models/Workspace.js';
import { logger } from '../utils/logger.js';

/**
 * Custom error class for workspace operations
 */
export class WorkspaceError extends Error {
  constructor(
    message: string,
    public code: string,
    public httpStatus: number = 500
  ) {
    super(message);
    this.name = 'WorkspaceError';
  }
}

/**
 * Workspace Service
 * Business logic for workspace operations
 */
export const workspaceService = {
  /**
   * Get all workspaces with pagination
   */
  async getAll(page = 1, limit = 20): Promise<{
    data: WorkspaceResponse[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const { workspaces, total } = await workspaceRepository.findAll(page, limit);
    const totalPages = Math.ceil(total / limit);

    return {
      data: workspaces.map(toWorkspaceResponse),
      meta: { page, limit, total, totalPages },
    };
  },

  /**
   * Get workspaces for a specific user
   */
  async getByUserId(
    userId: string,
    page = 1,
    limit = 20
  ): Promise<{
    data: WorkspaceResponse[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const { workspaces, total } = await workspaceRepository.findByUserId(userId, page, limit);
    const totalPages = Math.ceil(total / limit);

    return {
      data: workspaces.map(toWorkspaceResponse),
      meta: { page, limit, total, totalPages },
    };
  },

  /**
   * Get workspace by ID
   */
  async getById(id: string): Promise<WorkspaceResponse> {
    const workspace = await workspaceRepository.findById(id);

    if (!workspace) {
      throw new WorkspaceError('Workspace not found', 'workspace_not_found', 404);
    }

    return toWorkspaceResponse(workspace);
  },

  /**
   * Create a new workspace
   */
  async create(data: CreateWorkspaceRequest, ownerId: string): Promise<WorkspaceResponse> {
    // Check if workspace with same name exists
    const existingWorkspace = await workspaceRepository.findByName(data.name);
    if (existingWorkspace) {
      throw new WorkspaceError('Workspace with this name already exists', 'workspace_exists', 409);
    }

    const workspace = await workspaceRepository.create({
      name: data.name,
      description: data.description,
      ownerId,
    });

    logger.info({ workspaceId: workspace.id, ownerId }, 'Workspace created successfully');

    return toWorkspaceResponse(workspace);
  },

  /**
   * Update a workspace
   */
  async update(id: string, data: UpdateWorkspaceRequest): Promise<WorkspaceResponse> {
    // Check if workspace exists
    const existingWorkspace = await workspaceRepository.findById(id);
    if (!existingWorkspace) {
      throw new WorkspaceError('Workspace not found', 'workspace_not_found', 404);
    }

    // Check if new name conflicts with another workspace
    if (data.name && data.name !== existingWorkspace.name) {
      const duplicateWorkspace = await workspaceRepository.findByName(data.name);
      if (duplicateWorkspace) {
        throw new WorkspaceError('Workspace with this name already exists', 'workspace_exists', 409);
      }
    }

    const workspace = await workspaceRepository.update(id, data);

    if (!workspace) {
      throw new WorkspaceError('Workspace not found', 'workspace_not_found', 404);
    }

    logger.info({ workspaceId: id }, 'Workspace updated successfully');

    return toWorkspaceResponse(workspace);
  },

  /**
   * Delete a workspace
   */
  async delete(id: string): Promise<void> {
    const existingWorkspace = await workspaceRepository.findById(id);
    if (!existingWorkspace) {
      throw new WorkspaceError('Workspace not found', 'workspace_not_found', 404);
    }

    const deleted = await workspaceRepository.delete(id);
    if (!deleted) {
      throw new WorkspaceError('Failed to delete workspace', 'delete_failed', 500);
    }

    logger.info({ workspaceId: id }, 'Workspace deleted successfully');
  },

  // Workspace Members

  /**
   * Get workspace members
   */
  async getMembers(workspaceId: string): Promise<WorkspaceMemberResponse[]> {
    const workspace = await workspaceRepository.findById(workspaceId);
    if (!workspace) {
      throw new WorkspaceError('Workspace not found', 'workspace_not_found', 404);
    }

    const members = await workspaceRepository.getMembers(workspaceId);
    return members.map(toWorkspaceMemberResponse);
  },

  /**
   * Add member to workspace
   */
  async addMember(
    workspaceId: string,
    data: AddWorkspaceMemberRequest,
    currentUserId: string
  ): Promise<WorkspaceMemberResponse> {
    const workspace = await workspaceRepository.findById(workspaceId);
    if (!workspace) {
      throw new WorkspaceError('Workspace not found', 'workspace_not_found', 404);
    }

    // Check if current user has permission (owner or admin)
    const currentUserRole = await workspaceRepository.getMemberRole(workspaceId, currentUserId);
    if (!currentUserRole || !['owner', 'admin'].includes(currentUserRole)) {
      throw new WorkspaceError('Insufficient permissions', 'insufficient_permissions', 403);
    }

    // Check if user is already a member
    const isMember = await workspaceRepository.isMember(workspaceId, data.userId);
    if (isMember) {
      throw new WorkspaceError('User is already a member', 'user_already_member', 409);
    }

    const member = await workspaceRepository.addMember(
      workspaceId,
      data.userId,
      data.role || 'member'
    );

    logger.info({ workspaceId, userId: data.userId }, 'Member added to workspace');

    return toWorkspaceMemberResponse(member);
  },

  /**
   * Update member role
   */
  async updateMemberRole(
    workspaceId: string,
    userId: string,
    role: 'owner' | 'admin' | 'member' | 'viewer',
    currentUserId: string
  ): Promise<WorkspaceMemberResponse> {
    const workspace = await workspaceRepository.findById(workspaceId);
    if (!workspace) {
      throw new WorkspaceError('Workspace not found', 'workspace_not_found', 404);
    }

    // Check if current user has permission (only owner can change roles)
    const currentUserRole = await workspaceRepository.getMemberRole(workspaceId, currentUserId);
    if (currentUserRole !== 'owner') {
      throw new WorkspaceError('Only owner can change member roles', 'insufficient_permissions', 403);
    }

    const member = await workspaceRepository.updateMemberRole(workspaceId, userId, role);

    if (!member) {
      throw new WorkspaceError('Member not found', 'member_not_found', 404);
    }

    logger.info({ workspaceId, userId, role }, 'Member role updated');

    return toWorkspaceMemberResponse(member);
  },

  /**
   * Remove member from workspace
   */
  async removeMember(workspaceId: string, userId: string, currentUserId: string): Promise<void> {
    const workspace = await workspaceRepository.findById(workspaceId);
    if (!workspace) {
      throw new WorkspaceError('Workspace not found', 'workspace_not_found', 404);
    }

    // Check if current user has permission
    const currentUserRole = await workspaceRepository.getMemberRole(workspaceId, currentUserId);
    if (!currentUserRole || !['owner', 'admin'].includes(currentUserRole)) {
      throw new WorkspaceError('Insufficient permissions', 'insufficient_permissions', 403);
    }

    // Cannot remove the owner
    const targetUserRole = await workspaceRepository.getMemberRole(workspaceId, userId);
    if (targetUserRole === 'owner') {
      throw new WorkspaceError('Cannot remove the workspace owner', 'cannot_remove_owner', 400);
    }

    const removed = await workspaceRepository.removeMember(workspaceId, userId);
    if (!removed) {
      throw new WorkspaceError('Member not found', 'member_not_found', 404);
    }

    logger.info({ workspaceId, userId }, 'Member removed from workspace');
  },
};
