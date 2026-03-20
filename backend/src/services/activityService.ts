import { activityRepository } from '../repositories/activityRepository.js';
import { taskRepository } from '../repositories/taskRepository.js';
import {
  Activity,
  ActivityResponse,
  CreateActivityRequest,
  UpdateActivityRequest,
  ActivityListOptions,
  toActivityResponse,
} from '../models/Activity.js';
import { TaskStatus } from '../models/Task.js';
import { logger } from '../utils/logger.js';

/**
 * Custom error class for activity operations
 */
export class ActivityError extends Error {
  constructor(
    message: string,
    public code: string,
    public httpStatus: number = 500
  ) {
    super(message);
    this.name = 'ActivityError';
  }
}

/**
 * Activity Service
 * Business logic for activity operations
 */
export const activityService = {
  /**
   * Get all activities with pagination and filters
   */
  async getAll(options: ActivityListOptions): Promise<{
    data: ActivityResponse[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const { activities, total } = await activityRepository.findAll(options);
    const { page = 1, limit = 20 } = options;
    const totalPages = Math.ceil(total / limit);

    return {
      data: activities.map(toActivityResponse),
      meta: { page, limit, total, totalPages },
    };
  },

  /**
   * Get activity by ID
   */
  async getById(id: string, userId: string): Promise<ActivityResponse> {
    const activity = await activityRepository.findById(id);

    if (!activity) {
      throw new ActivityError('Activity not found', 'activity_not_found', 404);
    }

    // Check if user has access
    const hasAccess = await activityRepository.hasAccess(id, userId);
    if (!hasAccess) {
      throw new ActivityError('Access denied', 'access_denied', 403);
    }

    return toActivityResponse(activity);
  },

  /**
   * Create a new activity
   */
  async create(data: CreateActivityRequest, userId: string): Promise<ActivityResponse> {
    // Check if task exists and user has access
    const task = await taskRepository.findById(data.taskId);
    if (!task) {
      throw new ActivityError('Task not found', 'task_not_found', 404);
    }

    const hasAccess = await taskRepository.hasAccess(data.taskId, userId);
    if (!hasAccess) {
      throw new ActivityError('Access denied to task', 'access_denied', 403);
    }

    const activity = await activityRepository.create({
      ...data,
      createdBy: userId,
    });

    logger.info({ activityId: activity.id, taskId: data.taskId }, 'Activity created successfully');

    return toActivityResponse(activity);
  },

  /**
   * Update an activity
   */
  async update(
    id: string,
    data: UpdateActivityRequest,
    userId: string
  ): Promise<ActivityResponse> {
    // Check if activity exists and user has access
    const existingActivity = await activityRepository.findById(id);
    if (!existingActivity) {
      throw new ActivityError('Activity not found', 'activity_not_found', 404);
    }

    const hasAccess = await activityRepository.hasAccess(id, userId);
    if (!hasAccess) {
      throw new ActivityError('Access denied', 'access_denied', 403);
    }

    const activity = await activityRepository.update(id, data);

    if (!activity) {
      throw new ActivityError('Activity not found', 'activity_not_found', 404);
    }

    logger.info({ activityId: id }, 'Activity updated successfully');

    return toActivityResponse(activity);
  },

  /**
   * Delete an activity
   */
  async delete(id: string, userId: string): Promise<void> {
    const activity = await activityRepository.findById(id);
    if (!activity) {
      throw new ActivityError('Activity not found', 'activity_not_found', 404);
    }

    const hasAccess = await activityRepository.hasAccess(id, userId);
    if (!hasAccess) {
      throw new ActivityError('Access denied', 'access_denied', 403);
    }

    const deleted = await activityRepository.delete(id);
    if (!deleted) {
      throw new ActivityError('Failed to delete activity', 'delete_failed', 500);
    }

    logger.info({ activityId: id }, 'Activity deleted successfully');
  },

  /**
   * Update activity status
   */
  async updateStatus(
    id: string,
    status: TaskStatus,
    userId: string
  ): Promise<ActivityResponse> {
    const activity = await activityRepository.findById(id);
    if (!activity) {
      throw new ActivityError('Activity not found', 'activity_not_found', 404);
    }

    const hasAccess = await activityRepository.hasAccess(id, userId);
    if (!hasAccess) {
      throw new ActivityError('Access denied', 'access_denied', 403);
    }

    const updatedActivity = await activityRepository.update(id, { status });

    if (!updatedActivity) {
      throw new ActivityError('Activity not found', 'activity_not_found', 404);
    }

    logger.info({ activityId: id, status }, 'Activity status updated');

    return toActivityResponse(updatedActivity);
  },
};
