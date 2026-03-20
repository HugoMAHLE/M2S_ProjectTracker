/**
 * Project Types
 * Frontend type definitions for projects
 */

/**
 * Project Status
 */
export type ProjectStatus = 'planning' | 'active' | 'on_hold' | 'completed' | 'archived';

/**
 * Project Response
 */
export interface Project {
  id: string;
  workspaceId: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  startDate: string | null;
  endDate: string | null;
  ownerId: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Create Project Request
 */
export interface CreateProjectRequest {
  workspaceId: string;
  name: string;
  description?: string;
  status?: ProjectStatus;
  startDate?: string;
  endDate?: string;
}

/**
 * Update Project Request
 */
export interface UpdateProjectRequest {
  name?: string;
  description?: string;
  status?: ProjectStatus;
  startDate?: string;
  endDate?: string;
}

/**
 * Paginated Project Response
 */
export interface PaginatedProjectResponse {
  data: Project[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
