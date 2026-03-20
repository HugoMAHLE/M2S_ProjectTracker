/**
 * Workspace Types
 * Frontend type definitions for workspaces
 */

/**
 * Workspace Member Role
 */
export type WorkspaceMemberRole = 'owner' | 'admin' | 'member' | 'viewer';

/**
 * Workspace Response
 */
export interface Workspace {
  id: string;
  name: string;
  description: string | null;
  ownerId: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Workspace Member
 */
export interface WorkspaceMember {
  workspaceId: string;
  userId: string;
  role: WorkspaceMemberRole;
  joinedAt: string;
}

/**
 * Create Workspace Request
 */
export interface CreateWorkspaceRequest {
  name: string;
  description?: string;
}

/**
 * Update Workspace Request
 */
export interface UpdateWorkspaceRequest {
  name?: string;
  description?: string;
}

/**
 * Add Workspace Member Request
 */
export interface AddWorkspaceMemberRequest {
  userId: string;
  role?: WorkspaceMemberRole;
}

/**
 * Paginated Workspace Response
 */
export interface PaginatedWorkspaceResponse {
  data: Workspace[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
