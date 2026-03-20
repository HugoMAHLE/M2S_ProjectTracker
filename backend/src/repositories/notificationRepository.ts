import { database } from '../config/database.js';
import {
  Notification,
  NotificationPreferences,
  CreateNotificationInput,
  UpdatePreferencesInput,
  NotificationFilters,
} from '../models/Notification.js';
import { logger } from '../utils/logger.js';

/**
 * Database row type for Notification
 */
interface NotificationRow {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string | null;
  entity_type: string | null;
  entity_id: string | null;
  is_read: boolean;
  created_at: Date;
}

/**
 * Database row type for NotificationPreferences
 */
interface NotificationPreferencesRow {
  id: string;
  user_id: string;
  email_enabled: boolean;
  in_app_enabled: boolean;
  notify_on_task_assigned: boolean;
  notify_on_task_completed: boolean;
  notify_on_comment: boolean;
  notify_on_mention: boolean;
  notify_on_deadline: boolean;
  created_at: Date;
  updated_at: Date;
}

/**
 * Convert database row to Notification object
 */
function mapRowToNotification(row: NotificationRow): Notification {
  return {
    id: row.id,
    userId: row.user_id,
    type: row.type as Notification['type'],
    title: row.title,
    message: row.message,
    entityType: row.entity_type as Notification['entityType'],
    entityId: row.entity_id,
    isRead: row.is_read,
    createdAt: row.created_at,
  };
}

/**
 * Convert database row to NotificationPreferences object
 */
function mapRowToPreferences(row: NotificationPreferencesRow): NotificationPreferences {
  return {
    id: row.id,
    userId: row.user_id,
    emailEnabled: row.email_enabled,
    inAppEnabled: row.in_app_enabled,
    notifyOnTaskAssigned: row.notify_on_task_assigned,
    notifyOnTaskCompleted: row.notify_on_task_completed,
    notifyOnComment: row.notify_on_comment,
    notifyOnMention: row.notify_on_mention,
    notifyOnDeadline: row.notify_on_deadline,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Notification Repository
 * Handles all database operations for notifications
 */
export const notificationRepository = {
  /**
   * Create a new notification
   */
  async create(input: CreateNotificationInput): Promise<Notification> {
    try {
      const result = await database.query<NotificationRow>(
        `INSERT INTO notifications (user_id, type, title, message, entity_type, entity_id)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [
          input.userId,
          input.type,
          input.title,
          input.message || null,
          input.entityType || null,
          input.entityId || null,
        ]
      );
      return mapRowToNotification(result.rows[0]);
    } catch (error) {
      logger.error({ input, error }, 'Error creating notification');
      throw error;
    }
  },

  /**
   * Get notifications for a user
   */
  async getByUserId(
    userId: string,
    filters?: NotificationFilters
  ): Promise<{ notifications: Notification[]; total: number }> {
    try {
      const conditions: string[] = ['user_id = $1'];
      const params: (string | number | boolean)[] = [userId];
      let paramIndex = 2;

      if (filters?.isRead !== undefined) {
        conditions.push(`is_read = $${paramIndex}`);
        params.push(filters.isRead);
        paramIndex++;
      }

      if (filters?.type) {
        conditions.push(`type = $${paramIndex}`);
        params.push(filters.type);
        paramIndex++;
      }

      const whereClause = conditions.join(' AND ');

      // Get total count
      const countResult = await database.query<{ total: string }>(
        `SELECT COUNT(*) as total FROM notifications WHERE ${whereClause}`,
        params
      );
      const total = parseInt(countResult.rows[0].total, 10);

      // Get paginated results
      const limit = filters?.limit || 20;
      const offset = filters?.offset || 0;

      const result = await database.query<NotificationRow>(
        `SELECT * FROM notifications WHERE ${whereClause}
         ORDER BY created_at DESC
         LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
        [...params, limit, offset]
      );

      return {
        notifications: result.rows.map(mapRowToNotification),
        total,
      };
    } catch (error) {
      logger.error({ userId, filters, error }, 'Error getting user notifications');
      throw error;
    }
  },

  /**
   * Get unread notification count for a user
   */
  async getUnreadCount(userId: string): Promise<number> {
    try {
      const result = await database.query<{ count: string }>(
        'SELECT COUNT(*) as count FROM notifications WHERE user_id = $1 AND is_read = false',
        [userId]
      );
      return parseInt(result.rows[0].count, 10);
    } catch (error) {
      logger.error({ userId, error }, 'Error getting unread notification count');
      throw error;
    }
  },

  /**
   * Mark a notification as read
   */
  async markAsRead(notificationId: string, userId: string): Promise<Notification | null> {
    try {
      const result = await database.query<NotificationRow>(
        `UPDATE notifications SET is_read = true
         WHERE id = $1 AND user_id = $2
         RETURNING *`,
        [notificationId, userId]
      );
      if (result.rows.length === 0) {
        return null;
      }
      return mapRowToNotification(result.rows[0]);
    } catch (error) {
      logger.error({ notificationId, userId, error }, 'Error marking notification as read');
      throw error;
    }
  },

  /**
   * Mark all notifications as read for a user
   */
  async markAllAsRead(userId: string): Promise<number> {
    try {
      const result = await database.query(
        `UPDATE notifications SET is_read = true
         WHERE user_id = $1 AND is_read = false
         RETURNING id`,
        [userId]
      );
      return result.rows.length;
    } catch (error) {
      logger.error({ userId, error }, 'Error marking all notifications as read');
      throw error;
    }
  },

  /**
   * Delete a notification
   */
  async delete(notificationId: string, userId: string): Promise<boolean> {
    try {
      const result = await database.query(
        'DELETE FROM notifications WHERE id = $1 AND user_id = $2 RETURNING id',
        [notificationId, userId]
      );
      return result.rows.length > 0;
    } catch (error) {
      logger.error({ notificationId, userId, error }, 'Error deleting notification');
      throw error;
    }
  },

  /**
   * Get notification preferences for a user
   */
  async getPreferences(userId: string): Promise<NotificationPreferences | null> {
    try {
      const result = await database.query<NotificationPreferencesRow>(
        'SELECT * FROM notification_preferences WHERE user_id = $1',
        [userId]
      );
      if (result.rows.length === 0) {
        return null;
      }
      return mapRowToPreferences(result.rows[0]);
    } catch (error) {
      logger.error({ userId, error }, 'Error getting notification preferences');
      throw error;
    }
  },

  /**
   * Create default notification preferences for a user
   */
  async createDefaultPreferences(userId: string): Promise<NotificationPreferences> {
    try {
      const result = await database.query<NotificationPreferencesRow>(
        `INSERT INTO notification_preferences (user_id)
         VALUES ($1)
         RETURNING *`,
        [userId]
      );
      return mapRowToPreferences(result.rows[0]);
    } catch (error) {
      logger.error({ userId, error }, 'Error creating default notification preferences');
      throw error;
    }
  },

  /**
   * Update notification preferences
   */
  async updatePreferences(
    userId: string,
    input: UpdatePreferencesInput
  ): Promise<NotificationPreferences> {
    try {
      // First check if preferences exist
      let preferences = await this.getPreferences(userId);
      if (!preferences) {
        preferences = await this.createDefaultPreferences(userId);
      }

      // Build update query dynamically
      const updates: string[] = ['updated_at = NOW()'];
      const params: (string | boolean)[] = [];
      let paramIndex = 1;

      if (input.emailEnabled !== undefined) {
        updates.push(`email_enabled = $${paramIndex++}`);
        params.push(input.emailEnabled);
      }
      if (input.inAppEnabled !== undefined) {
        updates.push(`in_app_enabled = $${paramIndex++}`);
        params.push(input.inAppEnabled);
      }
      if (input.notifyOnTaskAssigned !== undefined) {
        updates.push(`notify_on_task_assigned = $${paramIndex++}`);
        params.push(input.notifyOnTaskAssigned);
      }
      if (input.notifyOnTaskCompleted !== undefined) {
        updates.push(`notify_on_task_completed = $${paramIndex++}`);
        params.push(input.notifyOnTaskCompleted);
      }
      if (input.notifyOnComment !== undefined) {
        updates.push(`notify_on_comment = $${paramIndex++}`);
        params.push(input.notifyOnComment);
      }
      if (input.notifyOnMention !== undefined) {
        updates.push(`notify_on_mention = $${paramIndex++}`);
        params.push(input.notifyOnMention);
      }
      if (input.notifyOnDeadline !== undefined) {
        updates.push(`notify_on_deadline = $${paramIndex++}`);
        params.push(input.notifyOnDeadline);
      }

      params.push(userId);

      const result = await database.query<NotificationPreferencesRow>(
        `UPDATE notification_preferences 
         SET ${updates.join(', ')}
         WHERE user_id = $${paramIndex}
         RETURNING *`,
        params
      );

      return mapRowToPreferences(result.rows[0]);
    } catch (error) {
      logger.error({ userId, input, error }, 'Error updating notification preferences');
      throw error;
    }
  },
};

