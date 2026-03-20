import { database } from '../config/database.js';
import { ActivityLog, ActivityLogQueryParams, EntityType, ActivityAction } from '../models/ActivityLog.js';
import { logger } from '../utils/logger.js';

/**
 * Database row type for ActivityLog
 */
interface ActivityLogRow {
  id: string;
  entity_type: EntityType;
  entity_id: string;
  user_id: string | null;
  action: ActivityAction;
  old_value: Record<string, unknown> | null;
  new_value: Record<string, unknown> | null;
  created_at: Date;
}

/**
 * Database row type for ActivityLog with User info
 */
interface ActivityLogWithUserRow extends ActivityLogRow {
  user_name: string | null;
  display_name: string | null;
  avatar_url: string | null;
}

/**
 * Convert database row to ActivityLog object
 */
function mapRowToActivityLog(row: ActivityLogRow): ActivityLog {
  return {
    id: row.id,
    entityType: row.entity_type,
    entityId: row.entity_id,
    userId: row.user_id,
    action: row.action,
    oldValue: row.old_value,
    newValue: row.new_value,
    createdAt: row.created_at,
  };
}

/**
 * Convert database row to ActivityLog with User object
 */
function mapRowToActivityLogWithUser(row: ActivityLogWithUserRow): ActivityLog & { userName?: string; displayName?: string; avatarUrl?: string } {
  return {
    id: row.id,
    entityType: row.entity_type,
    entityId: row.entity_id,
    userId: row.user_id,
    action: row.action,
    oldValue: row.old_value,
    newValue: row.new_value,
    createdAt: row.created_at,
    userName: row.user_name ?? undefined,
    displayName: row.display_name ?? undefined,
    avatarUrl: row.avatar_url ?? undefined,
  };
}

/**
 * ActivityLog Repository
 * Handles all database operations for activity logs
 */
export const activityLogRepository = {
  /**
   * Find activity logs with filters and pagination
   */
  async findAll(params: ActivityLogQueryParams = {}): Promise<{ logs: ActivityLog[]; total: number }> {
    try {
      const { entityType, entityId, userId, limit = 50, offset = 0 } = params;

      let whereConditions: string[] = [];
      let queryParams: (string | number)[] = [];
      let paramIndex = 1;

      if (entityType) {
        whereConditions.push(`entity_type = $${paramIndex++}`);
        queryParams.push(entityType);
      }

      if (entityId) {
        whereConditions.push(`entity_id = $${paramIndex++}`);
        queryParams.push(entityId);
      }

      if (userId) {
        whereConditions.push(`user_id = $${paramIndex++}`);
        queryParams.push(userId);
      }

      const whereClause = whereConditions.length > 0 
        ? `WHERE ${whereConditions.join(' AND ')}` 
        : '';

      // Get total count
      const countResult = await database.query<{ count: string }>(
        `SELECT COUNT(*) FROM activity_logs ${whereClause}`,
        queryParams
      );
      const total = parseInt(countResult.rows[0].count, 10);

      // Get paginated results
      queryParams.push(limit, offset);
      const result = await database.query<ActivityLogRow>(
        `SELECT * FROM activity_logs 
         ${whereClause}
         ORDER BY created_at DESC
         LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
        queryParams
      );

      return {
        logs: result.rows.map(mapRowToActivityLog),
        total,
      };
    } catch (error) {
      logger.error('Error finding activity logs', { params, error });
      throw error;
    }
  },

  /**
   * Find activity logs for a specific entity with user info
   */
  async findByEntity(entityType: EntityType, entityId: string, limit = 20): Promise<(ActivityLog & { userName?: string; displayName?: string; avatarUrl?: string })[]> {
    try {
      const result = await database.query<ActivityLogWithUserRow>(
        `SELECT al.*, u.user_name, u.display_name, u.avatar_url
         FROM activity_logs al
         LEFT JOIN users u ON al.user_id = u.id
         WHERE al.entity_type = $1 AND al.entity_id = $2
         ORDER BY al.created_at DESC
         LIMIT $3`,
        [entityType, entityId, limit]
      );
      return result.rows.map(mapRowToActivityLogWithUser);
    } catch (error) {
      logger.error('Error finding activity logs by entity', { entityType, entityId, error });
      throw error;
    }
  },

  /**
   * Create a new activity log
   */
  async create(
    entityType: EntityType,
    entityId: string,
    userId: string | null,
    action: ActivityAction,
    oldValue?: Record<string, unknown>,
    newValue?: Record<string, unknown>
  ): Promise<ActivityLog> {
    try {
      const result = await database.query<ActivityLogRow>(
        `INSERT INTO activity_logs (entity_type, entity_id, user_id, action, old_value, new_value)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [entityType, entityId, userId, action, oldValue ?? null, newValue ?? null]
      );
      return mapRowToActivityLog(result.rows[0]);
    } catch (error) {
      logger.error('Error creating activity log', { entityType, entityId, userId, action, error });
      throw error;
    }
  },

  /**
   * Delete activity logs for a specific entity
   */
  async deleteByEntity(entityType: EntityType, entityId: string): Promise<number> {
    try {
      const result = await database.query(
        'DELETE FROM activity_logs WHERE entity_type = $1 AND entity_id = $2',
        [entityType, entityId]
      );
      return result.rowCount ?? 0;
    } catch (error) {
      logger.error('Error deleting activity logs', { entityType, entityId, error });
      throw error;
    }
  },
};
