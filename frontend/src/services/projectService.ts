import api from './api';
import type {
  Project,
  CreateProjectRequest,
  UpdateProjectRequest,
  PaginatedProjectResponse,
  ProjectStatus,
} from '../types/project';

const PROJECTS_ENDPOINT = '/projects';

/**
 * Gantt chart data types
 */
export interface GanttTask {
  id: string;
  title: string;
  status: string;
  priority: string;
  startDate: string | null;
  dueDate: string | null;
  estimatedHours: number | null;
  actualHours: number | null;
  progress: number;
}

export interface GanttPhase {
  id: string;
  name: string;
  order: number;
  startDate: string | null;
  endDate: string | null;
  progress: number;
  tasks: GanttTask[];
}

export interface GanttData {
  project: Project;
  phases: GanttPhase[];
}

export interface ProjectProgress {
  projectId: string;
  totalTasks: number;
  completedTasks: number;
  progressPercentage: number;
  totalEstimatedHours: number;
  totalActualHours: number;
  tasksByStatus: {
    todo: number;
    in_progress: number;
    in_review: number;
    done: number;
    blocked: number;
  };
  timelineProgress: {
    startDate: string | null;
    endDate: string | null;
    elapsedPercentage: number;
  };
}

/**
 * Project Service
 * API calls for projects
 */
export const projectService = {
  /**
   * Get all projects with optional filters
   */
  async getAll(
    options: {
      workspaceId?: string;
      status?: ProjectStatus;
      ownerId?: string;
      page?: number;
      limit?: number;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    } = {}
  ): Promise<PaginatedProjectResponse> {
    const response = await api.get<PaginatedProjectResponse>(PROJECTS_ENDPOINT, {
      params: options,
    });
    return response.data;
  },

  /**
   * Get project by ID
   */
  async getById(id: string): Promise<Project> {
    const response = await api.get<{ data: Project }>(`${PROJECTS_ENDPOINT}/${id}`);
    return response.data.data;
  },

  /**
   * Create a new project
   */
  async create(data: CreateProjectRequest): Promise<Project> {
    const response = await api.post<{ data: Project }>(PROJECTS_ENDPOINT, data);
    return response.data.data;
  },

  /**
   * Update a project
   */
  async update(id: string, data: UpdateProjectRequest): Promise<Project> {
    const response = await api.patch<{ data: Project }>(`${PROJECTS_ENDPOINT}/${id}`, data);
    return response.data.data;
  },

  /**
   * Delete a project
   */
  async delete(id: string): Promise<void> {
    await api.delete(`${PROJECTS_ENDPOINT}/${id}`);
  },

  /**
   * Get project progress summary
   */
  async getProgress(id: string): Promise<ProjectProgress> {
    const response = await api.get<{ data: ProjectProgress }>(`${PROJECTS_ENDPOINT}/${id}/progress`);
    return response.data.data;
  },

  /**
   * Get project Gantt chart data
   */
  async getGanttData(id: string): Promise<GanttData> {
    const response = await api.get<{ data: GanttData }>(`${PROJECTS_ENDPOINT}/${id}/gantt`);
    return response.data.data;
  },
};
