import { projectRepository } from '../repositories/projectRepository.js';
import { phaseRepository } from '../repositories/phaseRepository.js';
import { taskRepository } from '../repositories/taskRepository.js';
import { workspaceRepository } from '../repositories/workspaceRepository.js';
import {
  Project,
  ProjectResponse,
  CreateProjectRequest,
  UpdateProjectRequest,
  ProjectListOptions,
  toProjectResponse,
} from '../models/Project.js';
import { logger } from '../utils/logger.js';

/**
 * Custom error class for project operations
 */
export class ProjectError extends Error {
  constructor(
    message: string,
    public code: string,
    public httpStatus: number = 500
  ) {
    super(message);
    this.name = 'ProjectError';
  }
}

/**
 * Project Service
 * Business logic for project operations
 */
export const projectService = {
  /**
   * Get all projects with pagination and filters
   */
  async getAll(options: ProjectListOptions): Promise<{
    data: ProjectResponse[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const { projects, total } = await projectRepository.findAll(options);
    const { page = 1, limit = 20 } = options;
    const totalPages = Math.ceil(total / limit);

    return {
      data: projects.map(toProjectResponse),
      meta: { page, limit, total, totalPages },
    };
  },

  /**
   * Get project by ID
   */
  async getById(id: string, userId: string): Promise<ProjectResponse> {
    const project = await projectRepository.findById(id);

    if (!project) {
      throw new ProjectError('Project not found', 'project_not_found', 404);
    }

    // Check if user has access to the workspace
    const hasAccess = await projectRepository.hasAccess(id, userId);
    if (!hasAccess) {
      throw new ProjectError('Access denied', 'access_denied', 403);
    }

    return toProjectResponse(project);
  },

  /**
   * Create a new project
   */
  async create(data: CreateProjectRequest, userId: string): Promise<ProjectResponse> {
    // Check if workspace exists and user has access
    const workspace = await workspaceRepository.findById(data.workspaceId);
    if (!workspace) {
      throw new ProjectError('Workspace not found', 'workspace_not_found', 404);
    }

    const isMember = await workspaceRepository.isMember(data.workspaceId, userId);
    if (!isMember) {
      throw new ProjectError('Access denied to workspace', 'access_denied', 403);
    }

    const project = await projectRepository.create({
      ...data,
      ownerId: userId,
    });

    logger.info({ projectId: project.id, workspaceId: data.workspaceId }, 'Project created successfully');

    return toProjectResponse(project);
  },

  /**
   * Update a project
   */
  async update(id: string, data: UpdateProjectRequest, userId: string): Promise<ProjectResponse> {
    // Check if project exists and user has access
    const existingProject = await projectRepository.findById(id);
    if (!existingProject) {
      throw new ProjectError('Project not found', 'project_not_found', 404);
    }

    const hasAccess = await projectRepository.hasAccess(id, userId);
    if (!hasAccess) {
      throw new ProjectError('Access denied', 'access_denied', 403);
    }

    const project = await projectRepository.update(id, data);

    if (!project) {
      throw new ProjectError('Project not found', 'project_not_found', 404);
    }

    logger.info({ projectId: id }, 'Project updated successfully');

    return toProjectResponse(project);
  },

  /**
   * Delete a project
   */
  async delete(id: string, userId: string): Promise<void> {
    const project = await projectRepository.findById(id);
    if (!project) {
      throw new ProjectError('Project not found', 'project_not_found', 404);
    }

    const hasAccess = await projectRepository.hasAccess(id, userId);
    if (!hasAccess) {
      throw new ProjectError('Access denied', 'access_denied', 403);
    }

    const deleted = await projectRepository.delete(id);
    if (!deleted) {
      throw new ProjectError('Failed to delete project', 'delete_failed', 500);
    }

    logger.info({ projectId: id }, 'Project deleted successfully');
  },

  /**
   * Get project progress summary
   * Returns progress metrics for a project including task completion and time tracking
   */
  async getProgress(id: string, userId: string): Promise<{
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
  }> {
    const project = await projectRepository.findById(id);
    if (!project) {
      throw new ProjectError('Project not found', 'project_not_found', 404);
    }

    const hasAccess = await projectRepository.hasAccess(id, userId);
    if (!hasAccess) {
      throw new ProjectError('Access denied', 'access_denied', 403);
    }

    // Get all phases for the project
    const { phases } = await phaseRepository.findAll({ projectId: id, limit: 100 });

    // Get all tasks for all phases
    let totalTasks = 0;
    let completedTasks = 0;
    let totalEstimatedHours = 0;
    let totalActualHours = 0;
    const tasksByStatus = {
      todo: 0,
      in_progress: 0,
      in_review: 0,
      done: 0,
      blocked: 0,
    };

    for (const phase of phases) {
      const { tasks } = await taskRepository.findAll({ phaseId: phase.id, limit: 200 });
      totalTasks += tasks.length;

      for (const task of tasks) {
        // Count by status
        if (task.status in tasksByStatus) {
          tasksByStatus[task.status]++;
        }

        // Count completed tasks
        if (task.status === 'done') {
          completedTasks++;
        }

        // Sum hours
        if (task.estimatedHours) {
          totalEstimatedHours += task.estimatedHours;
        }
        if (task.actualHours) {
          totalActualHours += task.actualHours;
        }
      }
    }

    const progressPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    // Calculate timeline progress
    let elapsedPercentage = 0;
    if (project.startDate && project.endDate) {
      const start = new Date(project.startDate).getTime();
      const end = new Date(project.endDate).getTime();
      const now = Date.now();

      if (now >= end) {
        elapsedPercentage = 100;
      } else if (now >= start) {
        elapsedPercentage = Math.round(((now - start) / (end - start)) * 100);
      }
    }

    return {
      projectId: id,
      totalTasks,
      completedTasks,
      progressPercentage,
      totalEstimatedHours,
      totalActualHours,
      tasksByStatus,
      timelineProgress: {
        startDate: project.startDate ? project.startDate.toISOString().split('T')[0] : null,
        endDate: project.endDate ? project.endDate.toISOString().split('T')[0] : null,
        elapsedPercentage,
      },
    };
  },

  /**
   * Get project with phases and tasks for Gantt chart
   */
  async getGanttData(id: string, userId: string): Promise<{
    project: ProjectResponse;
    phases: Array<{
      id: string;
      name: string;
      order: number;
      startDate: string | null;
      endDate: string | null;
      progress: number;
      tasks: Array<{
        id: string;
        title: string;
        status: string;
        priority: string;
        startDate: string | null;
        dueDate: string | null;
        estimatedHours: number | null;
        actualHours: number | null;
        progress: number;
      }>;
    }>;
  }> {
    const project = await projectRepository.findById(id);
    if (!project) {
      throw new ProjectError('Project not found', 'project_not_found', 404);
    }

    const hasAccess = await projectRepository.hasAccess(id, userId);
    if (!hasAccess) {
      throw new ProjectError('Access denied', 'access_denied', 403);
    }

    // Get all phases for the project
    const { phases } = await phaseRepository.findAll({ projectId: id, limit: 100 });

    // Get tasks for each phase with progress
    const phasesWithTasks = await Promise.all(
      phases.map(async (phase) => {
        const { tasks } = await taskRepository.findAll({ phaseId: phase.id, limit: 200 });
        const totalTasks = tasks.length;
        const completedTasks = tasks.filter(t => t.status === 'done').length;
        const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

        return {
          id: phase.id,
          name: phase.name,
          order: phase.order,
          startDate: phase.startDate ? phase.startDate.toISOString().split('T')[0] : null,
          endDate: phase.endDate ? phase.endDate.toISOString().split('T')[0] : null,
          progress,
          tasks: tasks.map(task => ({
            id: task.id,
            title: task.title,
            status: task.status,
            priority: task.priority,
            startDate: task.startDate ? task.startDate.toISOString().split('T')[0] : null,
            dueDate: task.dueDate ? task.dueDate.toISOString().split('T')[0] : null,
            estimatedHours: task.estimatedHours,
            actualHours: task.actualHours,
            progress: task.status === 'done' ? 100 : task.status === 'todo' ? 0 : 50,
          })),
        };
      })
    );

    return {
      project: toProjectResponse(project),
      phases: phasesWithTasks,
    };
  },
};
