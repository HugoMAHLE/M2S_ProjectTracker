import { taskRepository } from '../repositories/taskRepository.js';
import { phaseRepository } from '../repositories/phaseRepository.js';
import { userRepository } from '../repositories/userRepository.js';
import { notificationService } from './notificationService.js';
import {
  Task,
  TaskResponse,
  CreateTaskRequest,
  UpdateTaskRequest,
  TaskListOptions,
  toTaskResponse,
} from '../models/Task.js';
import { logger } from '../utils/logger.js';

/**
 * Custom error class for task operations
 */
export class TaskError extends Error {
  constructor(
    message: string,
    public code: string,
    public httpStatus: number = 500
  ) {
    super(message);
    this.name = 'TaskError';
  }
}

/**
 * Task Service
 * Business logic for task operations
 */
export const taskService = {
  /**
   * Get all tasks with pagination and filters
   */
  async getAll(options: TaskListOptions): Promise<{
    data: TaskResponse[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const { tasks, total } = await taskRepository.findAll(options);
    const { page = 1, limit = 20 } = options;
    const totalPages = Math.ceil(total / limit);

    return {
      data: tasks.map(toTaskResponse),
      meta: { page, limit, total, totalPages },
    };
  },

  /**
   * Get task by ID
   */
  async getById(id: string, userId: string): Promise<TaskResponse> {
    const task = await taskRepository.findById(id);

    if (!task) {
      throw new TaskError('Task not found', 'task_not_found', 404);
    }

    // Check if user has access
    const hasAccess = await taskRepository.hasAccess(id, userId);
    if (!hasAccess) {
      throw new TaskError('Access denied', 'access_denied', 403);
    }

    return toTaskResponse(task);
  },

  /**
   * Create a new task
   */
  async create(data: CreateTaskRequest, userId: string): Promise<TaskResponse> {
    // Check if phase exists and user has access
    const phase = await phaseRepository.findById(data.phaseId);
    if (!phase) {
      throw new TaskError('Phase not found', 'phase_not_found', 404);
    }

    const hasAccess = await phaseRepository.hasAccess(data.phaseId, userId);
    if (!hasAccess) {
      throw new TaskError('Access denied to phase', 'access_denied', 403);
    }

    const task = await taskRepository.create({
      ...data,
      createdBy: userId,
    });

    logger.info({ taskId: task.id, phaseId: data.phaseId }, 'Task created successfully');

    return toTaskResponse(task);
  },

  /**
   * Update a task
   */
  async update(id: string, data: UpdateTaskRequest, userId: string): Promise<TaskResponse> {
    // Check if task exists and user has access
    const existingTask = await taskRepository.findById(id);
    if (!existingTask) {
      throw new TaskError('Task not found', 'task_not_found', 404);
    }

    const hasAccess = await taskRepository.hasAccess(id, userId);
    if (!hasAccess) {
      throw new TaskError('Access denied', 'access_denied', 403);
    }

    // Check if task was changed

    const task = await taskRepository.update(id, data);

    if (!task) {
      throw new TaskError('Task not found', 'task_not_found', 404);
    }

    // Check if task was assigned to someone new
    if (data.assignedTo && data.assignedTo !== existingTask?.assignedTo) {
      // Get user info for notification
      const assignedUser = await userRepository.findById(data.assignedTo);
      const assignedByUser = await userRepository.findById(userId);
      
      if (assignedUser && assignedByUser) {
        const userName = `${assignedByUser.firstName} ${assignedByUser.lastName}`;
        await notificationService.notifyTaskAssigned(
          data.assignedTo,
          id,
          task.title,
          userName
        );
      }
    }

    // Check if task was completed
    if (data.status === 'done' && existingTask?.status !== 'done' && task.assignedTo) {
      const completedByUser = await userRepository.findById(userId);
      if (completedByUser) {
        const userName = `${completedByUser.firstName} ${completedByUser.lastName}`;
        await notificationService.notifyTaskCompleted(
          task.assignedTo,
          id,
          task.title,
          userName
        );
      }
    }

    logger.info({ taskId: id }, 'Task updated successfully');

    return toTaskResponse(task);
  },

  /**
   * Delete a task
   */
  async delete(id: string, userId: string): Promise<void> {
    const task = await taskRepository.findById(id);
    if (!task) {
      throw new TaskError('Task not found', 'task_not_found', 404);
    }

    const hasAccess = await taskRepository.hasAccess(id, userId);
    if (!hasAccess) {
      throw new TaskError('Access denied', 'access_denied', 403);
    }

    const deleted = await taskRepository.delete(id);
    if (!deleted) {
      throw new TaskError('Failed to delete task', 'delete_failed', 500);
    }

    logger.info({ taskId: id }, 'Task deleted successfully');
  },

  /**
   * Update task status
   */
  async updateStatus(
    id: string,
    status: 'todo' | 'in_progress' | 'in_review' | 'done' | 'blocked',
    userId: string
  ): Promise<TaskResponse> {
    const task = await taskRepository.findById(id);
    if (!task) {
      throw new TaskError('Task not found', 'task_not_found', 404);
    }

    const hasAccess = await taskRepository.hasAccess(id, userId);
    if (!hasAccess) {
      throw new TaskError('Access denied', 'access_denied', 403);
    }

    // Get existing task to check for status change
    const existingTask = await taskRepository.findById(id);

    const updatedTask = await taskRepository.update(id, { status });

    if (!updatedTask) {
      throw new TaskError('Task not found', 'task_not_found', 404);
    }

    // Check if task was completed
    if (status === 'done' && existingTask?.status !== 'done' && updatedTask.assignedTo) {
      const completedByUser = await userRepository.findById(userId);
      if (completedByUser) {
        const userName = `${completedByUser.firstName} ${completedByUser.lastName}`;
        await notificationService.notifyTaskCompleted(
          updatedTask.assignedTo,
          id,
          updatedTask.title,
          userName
        );
      }
    }

    logger.info({ taskId: id, status }, 'Task status updated');

    return toTaskResponse(updatedTask);
  },
};
