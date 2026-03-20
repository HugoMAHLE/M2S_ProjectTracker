import { phaseRepository } from '../repositories/phaseRepository.js';
import { projectRepository } from '../repositories/projectRepository.js';
import { taskRepository } from '../repositories/taskRepository.js';
import {
  Phase,
  PhaseResponse,
  CreatePhaseRequest,
  UpdatePhaseRequest,
  PhaseListOptions,
  toPhaseResponse,
} from '../models/Phase.js';
import { logger } from '../utils/logger.js';

/**
 * Custom error class for phase operations
 */
export class PhaseError extends Error {
  constructor(
    message: string,
    public code: string,
    public httpStatus: number = 500
  ) {
    super(message);
    this.name = 'PhaseError';
  }
}

/**
 * Phase Service
 * Business logic for phase operations
 */
export const phaseService = {
  /**
   * Get all phases with pagination and filters
   */
  async getAll(options: PhaseListOptions): Promise<{
    data: PhaseResponse[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const { phases, total } = await phaseRepository.findAll(options);
    const { page = 1, limit = 20 } = options;
    const totalPages = Math.ceil(total / limit);

    return {
      data: phases.map(toPhaseResponse),
      meta: { page, limit, total, totalPages },
    };
  },

  /**
   * Get phase by ID
   */
  async getById(id: string, userId: string): Promise<PhaseResponse> {
    const phase = await phaseRepository.findById(id);

    if (!phase) {
      throw new PhaseError('Phase not found', 'phase_not_found', 404);
    }

    // Check if user has access
    const hasAccess = await phaseRepository.hasAccess(id, userId);
    if (!hasAccess) {
      throw new PhaseError('Access denied', 'access_denied', 403);
    }

    return toPhaseResponse(phase);
  },

  /**
   * Create a new phase
   */
  async create(data: CreatePhaseRequest, userId: string): Promise<PhaseResponse> {
    // Check if project exists and user has access
    const project = await projectRepository.findById(data.projectId);
    if (!project) {
      throw new PhaseError('Project not found', 'project_not_found', 404);
    }

    const hasAccess = await projectRepository.hasAccess(data.projectId, userId);
    if (!hasAccess) {
      throw new PhaseError('Access denied to project', 'access_denied', 403);
    }

    const phase = await phaseRepository.create(data);

    logger.info({ phaseId: phase.id, projectId: data.projectId }, 'Phase created successfully');

    return toPhaseResponse(phase);
  },

  /**
   * Update a phase
   */
  async update(id: string, data: UpdatePhaseRequest, userId: string): Promise<PhaseResponse> {
    // Check if phase exists and user has access
    const existingPhase = await phaseRepository.findById(id);
    if (!existingPhase) {
      throw new PhaseError('Phase not found', 'phase_not_found', 404);
    }

    const hasAccess = await phaseRepository.hasAccess(id, userId);
    if (!hasAccess) {
      throw new PhaseError('Access denied', 'access_denied', 403);
    }

    const phase = await phaseRepository.update(id, data);

    if (!phase) {
      throw new PhaseError('Phase not found', 'phase_not_found', 404);
    }

    logger.info({ phaseId: id }, 'Phase updated successfully');

    return toPhaseResponse(phase);
  },

  /**
   * Delete a phase
   */
  async delete(id: string, userId: string): Promise<void> {
    const phase = await phaseRepository.findById(id);
    if (!phase) {
      throw new PhaseError('Phase not found', 'phase_not_found', 404);
    }

    const hasAccess = await phaseRepository.hasAccess(id, userId);
    if (!hasAccess) {
      throw new PhaseError('Access denied', 'access_denied', 403);
    }

    const deleted = await phaseRepository.delete(id);
    if (!deleted) {
      throw new PhaseError('Failed to delete phase', 'delete_failed', 500);
    }

    logger.info({ phaseId: id }, 'Phase deleted successfully');
  },

  /**
   * Get phase progress summary
   * Returns progress metrics for a phase including task completion and time tracking
   */
  async getProgress(id: string, userId: string): Promise<{
    phaseId: string;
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
    const phase = await phaseRepository.findById(id);
    if (!phase) {
      throw new PhaseError('Phase not found', 'phase_not_found', 404);
    }

    const hasAccess = await phaseRepository.hasAccess(id, userId);
    if (!hasAccess) {
      throw new PhaseError('Access denied', 'access_denied', 403);
    }

    // Get all tasks for the phase
    const { tasks } = await taskRepository.findAll({ phaseId: id, limit: 200 });

    let totalTasks = tasks.length;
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

    const progressPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    // Calculate timeline progress
    let elapsedPercentage = 0;
    if (phase.startDate && phase.endDate) {
      const start = new Date(phase.startDate).getTime();
      const end = new Date(phase.endDate).getTime();
      const now = Date.now();

      if (now >= end) {
        elapsedPercentage = 100;
      } else if (now >= start) {
        elapsedPercentage = Math.round(((now - start) / (end - start)) * 100);
      }
    }

    return {
      phaseId: id,
      projectId: phase.projectId,
      totalTasks,
      completedTasks,
      progressPercentage,
      totalEstimatedHours,
      totalActualHours,
      tasksByStatus,
      timelineProgress: {
        startDate: phase.startDate ? phase.startDate.toISOString().split('T')[0] : null,
        endDate: phase.endDate ? phase.endDate.toISOString().split('T')[0] : null,
        elapsedPercentage,
      },
    };
  },
};
