/**
 * Project Status Types
 */
export type ProjectStatus = 'planning' | 'active' | 'on_hold' | 'completed' | 'archived';

/**
 * Project Entity Interface
 */
export interface Project {
  id: string;
  workspaceId: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  startDate: Date | null;
  endDate: Date | null;
  ownerId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Project Response DTO
 */
export interface ProjectResponse {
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
 * Project List Options
 */
export interface ProjectListOptions {
  workspaceId?: string;
  status?: ProjectStatus;
  ownerId?: string;
  page?: number;
  limit?: number;
  sortBy?: 'name' | 'createdAt' | 'updatedAt' | 'startDate' | 'endDate';
  sortOrder?: 'asc' | 'desc';
}

/**
 * Paginated Project Response
 */
export interface PaginatedProjectResponse {
  data: ProjectResponse[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  links: {
    self: string;
    next: string | null;
    prev: string | null;
  };
}

/**
 * Convert Project to ProjectResponse
 */
export function toProjectResponse(project: Project): ProjectResponse {
  return {
    id: project.id,
    workspaceId: project.workspaceId,
    name: project.name,
    description: project.description,
    status: project.status,
    startDate: project.startDate ? project.startDate.toISOString().split('T')[0] : null,
    endDate: project.endDate ? project.endDate.toISOString().split('T')[0] : null,
    ownerId: project.ownerId,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
  };
}
