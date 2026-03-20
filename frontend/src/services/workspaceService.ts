import api from './api';
import type {
  Workspace,
  WorkspaceMember,
  CreateWorkspaceRequest,
  UpdateWorkspaceRequest,
  AddWorkspaceMemberRequest,
  PaginatedWorkspaceResponse,
} from '../types/workspace';

const WORKSPACES_ENDPOINT = '/workspaces';

/**
 * Workspace Service
 * API calls for workspaces
 */
export const workspaceService = {
  /**
   * Get all workspaces for the current user
   */
  async getAll(page = 1, limit = 20): Promise<PaginatedWorkspaceResponse> {
    const response = await api.get<PaginatedWorkspaceResponse>(WORKSPACES_ENDPOINT, {
      params: { page, limit },
    });
    return response.data;
  },

  /**
   * Get workspace by ID
   */
  async getById(id: string): Promise<Workspace> {
    const response = await api.get<{ data: Workspace }>(`${WORKSPACES_ENDPOINT}/${id}`);
    return response.data.data;
  },

  /**
   * Create a new workspace
   */
  async create(data: CreateWorkspaceRequest): Promise<Workspace> {
    const response = await api.post<{ data: Workspace }>(WORKSPACES_ENDPOINT, data);
    return response.data.data;
  },

  /**
   * Update a workspace
   */
  async update(id: string, data: UpdateWorkspaceRequest): Promise<Workspace> {
    const response = await api.patch<{ data: Workspace }>(`${WORKSPACES_ENDPOINT}/${id}`, data);
    return response.data.data;
  },

  /**
   * Delete a workspace
   */
  async delete(id: string): Promise<void> {
    await api.delete(`${WORKSPACES_ENDPOINT}/${id}`);
  },

  // Workspace Members

  /**
   * Get workspace members
   */
  async getMembers(workspaceId: string): Promise<WorkspaceMember[]> {
    const response = await api.get<{ data: WorkspaceMember[] }>(
      `${WORKSPACES_ENDPOINT}/${workspaceId}/members`
    );
    return response.data.data;
  },

  /**
   * Add member to workspace
   */
  async addMember(
    workspaceId: string,
    data: AddWorkspaceMemberRequest
  ): Promise<WorkspaceMember> {
    const response = await api.post<{ data: WorkspaceMember }>(
      `${WORKSPACES_ENDPOINT}/${workspaceId}/members`,
      data
    );
    return response.data.data;
  },

  /**
   * Update member role
   */
  async updateMemberRole(
    workspaceId: string,
    userId: string,
    role: string
  ): Promise<WorkspaceMember> {
    const response = await api.patch<{ data: WorkspaceMember }>(
      `${WORKSPACES_ENDPOINT}/${workspaceId}/members/${userId}`,
      { role }
    );
    return response.data.data;
  },

  /**
   * Remove member from workspace
   */
  async removeMember(workspaceId: string, userId: string): Promise<void> {
    await api.delete(`${WORKSPACES_ENDPOINT}/${workspaceId}/members/${userId}`);
  },
};
