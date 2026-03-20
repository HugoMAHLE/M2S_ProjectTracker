import api from './api';
import type {
  Task,
  CreateTaskRequest,
  UpdateTaskRequest,
  PaginatedTaskResponse,
  TaskStatus,
  TaskPriority,
} from '../types/task';
import { phaseService } from './phaseService';

const TASKS_ENDPOINT = '/tasks';

/**
 * Task Service
 * API calls for tasks
 */
export const taskService = {
  /**
   * Get all tasks with optional filters
   */
  async getAll(
    options: {
      phaseId?: string;
      status?: TaskStatus;
      priority?: TaskPriority;
      assignedTo?: string;
      createdBy?: string;
      page?: number;
      limit?: number;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    } = {}
  ): Promise<PaginatedTaskResponse> {
    const response = await api.get<PaginatedTaskResponse>(TASKS_ENDPOINT, {
      params: options,
    });
    return response.data;
  },

  /**
   * Get task by ID
   */
  async getById(id: string): Promise<Task> {
    const response = await api.get<{ data: Task }>(`${TASKS_ENDPOINT}/${id}`);
    return response.data.data;
  },

  /**
   * Create a new task
   */
  async create(data: CreateTaskRequest): Promise<Task> {
    const response = await api.post<{ data: Task }>(TASKS_ENDPOINT, data);
    return response.data.data;
  },

  /**
   * Update a task
   */
  async update(id: string, data: UpdateTaskRequest): Promise<Task> {
    const response = await api.patch<{ data: Task }>(`${TASKS_ENDPOINT}/${id}`, data);
    return response.data.data;
  },

  /**
   * Delete a task
   */
  async delete(id: string): Promise<void> {
    await api.delete(`${TASKS_ENDPOINT}/${id}`);
  },

  /**
   * Update task status
   */
  async updateStatus(id: string, status: TaskStatus): Promise<Task> {
    const response = await api.patch<{ data: Task }>(`${TASKS_ENDPOINT}/${id}/status`, {
      status,
    });
    return response.data.data;
  },

  /**
   * Get all tasks for a project (by fetching phases first)
   */
  async getTasksByProject(projectId: string): Promise<Task[]> {
    // Get all phases for the project
    const phasesResponse = await phaseService.getAll({ projectId, limit: 100 });
    const phases = phasesResponse.data;

    if (phases.length === 0) {
      return [];
    }

    // Get all tasks for all phases
    const phaseIds = phases.map((p) => p.id);
    const allTasks: Task[] = [];

    // Fetch tasks in batches (to avoid URL length issues)
    const batchSize = 10;
    for (let i = 0; i < phaseIds.length; i += batchSize) {
      const batch = phaseIds.slice(i, i + batchSize);
      const tasksResponse = await api.get<{ data: Task[] }>(TASKS_ENDPOINT, {
        params: { phaseId: batch.join(','), limit: 100 },
      });
      allTasks.push(...tasksResponse.data.data);
    }

    return allTasks;
  },
};
