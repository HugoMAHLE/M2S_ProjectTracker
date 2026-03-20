/**
 * Workspace Member Role Types
 */
export type WorkspaceMemberRole = 'owner' | 'admin' | 'member' | 'viewer';

/**
 * Workspace Entity Interface
 */
export interface Workspace {
  id: string;
  name: string;
  description: string | null;
  ownerId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Workspace Member Entity Interface
 */
export interface WorkspaceMember {
  workspaceId: string;
  userId: string;
  role: WorkspaceMemberRole;
  joinedAt: Date;
}

/**
 * Workspace Response DTO
 */
export interface WorkspaceResponse {
  id: string;
  name: string;
  description: string | null;
  ownerId: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Workspace Member Response DTO
 */
export interface WorkspaceMemberResponse {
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
 * Update Workspace Member Request
 */
export interface UpdateWorkspaceMemberRequest {
  role: WorkspaceMemberRole;
}

/**
 * Convert Workspace to WorkspaceResponse
 */
export function toWorkspaceResponse(workspace: Workspace): WorkspaceResponse {
  return {
    id: workspace.id,
    name: workspace.name,
    description: workspace.description,
    ownerId: workspace.ownerId,
    createdAt: workspace.createdAt.toISOString(),
    updatedAt: workspace.updatedAt.toISOString(),
  };
}

/**
 * Convert WorkspaceMember to WorkspaceMemberResponse
 */
export function toWorkspaceMemberResponse(member: WorkspaceMember): WorkspaceMemberResponse {
  return {
    workspaceId: member.workspaceId,
    userId: member.userId,
    role: member.role,
    joinedAt: member.joinedAt.toISOString(),
  };
}
