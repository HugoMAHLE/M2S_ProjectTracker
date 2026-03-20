import { activityLogRepository } from '../repositories/activityLogRepository.js';
import { ActivityLog, ActivityLogResponse, ActivityLogQueryParams, EntityType, ActivityAction } from '../models/ActivityLog.js';
import { logger } from '../utils/logger.js';

/**
 * Custom error class for activity log operations
 */
export class ActivityLogError extends Error {
  constructor(
    message: string,
    public code: string,
    public httpStatus: number = 500
  ) {
    super(message);
    this.name = 'ActivityLogError';
  }
}

/**
 * ActivityLog Service
 * Business logic for activity log operations
 */
export const activityLogService = {
  /**
   * Get all activity logs with pagination and filters
   */
  async getAll(params: ActivityLogQueryParams): Promise<{
    data: ActivityLogResponse[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const { logs, total } = await activityLogRepository.findAll(params);
    const { limit = 50, offset = 0 } = params;
    const page = Math.floor(offset / limit) + 1;
    const totalPages = Math.ceil(total / limit);

    return {
      data: logs.map(toActivityLogResponse),
      meta: { page, limit, total, totalPages },
    };
  },

  /**
   * Get activity logs for a specific entity
   */
  async getByEntity(entityType: EntityType, entityId: string, limit = 20): Promise<ActivityLogResponse[]> {
    const logs = await activityLogRepository.findByEntity(entityType, entityId, limit);
    return logs.map((log) => ({
      id: log.id,
      entityType: log.entityType,
      entityId: log.entityId,
      userId: log.userId,
      action: log.action,
      oldValue: log.oldValue,
      newValue: log.newValue,
      createdAt: log.createdAt.toISOString(),
      user: log.userId && log.userName
        ? {
            id: log.userId,
            userName: log.userName,
            displayName: log.displayName ?? null,
            avatarUrl: log.avatarUrl ?? null,
          }
        : undefined,
    }));
  },

  /**
   * Log an activity
   */
  async log(
    entityType: EntityType,
    entityId: string,
    userId: string | null,
    action: ActivityAction,
    oldValue?: Record<string, unknown>,
    newValue?: Record<string, unknown>
  ): Promise<ActivityLogResponse> {
    const log = await activityLogRepository.create(entityType, entityId, userId, action, oldValue, newValue);
    logger.info('Activity logged', { logId: log.id, entityType, entityId, action });
    return toActivityLogResponse(log);
  },
};

/**
 * Convert ActivityLog to ActivityLogResponse
 */
function toActivityLogResponse(log: ActivityLog): ActivityLogResponse {
  return {
    id: log.id,
    entityType: log.entityType,
    entityId: log.entityId,
    userId: log.userId,
    action: log.action,
    oldValue: log.oldValue,
    newValue: log.newValue,
    createdAt: log.createdAt.toISOString(),
  };
}
