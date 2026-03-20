import { Request, Response } from 'express';
import { notificationService } from '../services/notificationService.js';
import { logger } from '../utils/logger.js';
import { AuthRequest } from '../middleware/auth.js';

/**
 * Get user notifications
 */
export async function getNotifications(
  req: AuthRequest,
  res: Response
): Promise<void> {
  try {
    const userId = req.user!.userId;
    const { page = '1', limit = '20', isRead } = req.query;

    const filters: { limit: number; offset: number; isRead?: boolean } = {
      limit: parseInt(limit as string, 10),
      offset: (parseInt(page as string, 10) - 1) * parseInt(limit as string, 10),
    };

    if (isRead !== undefined) {
      filters.isRead = isRead === 'true';
    }

    const result = await notificationService.getUserNotifications(userId, filters);

    res.status(200).json({
      data: result.notifications.map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        message: n.message,
        entityType: n.entityType,
        entityId: n.entityId,
        isRead: n.isRead,
        createdAt: n.createdAt.toISOString(),
      })),
      meta: {
        page: parseInt(page as string, 10),
        limit: parseInt(limit as string, 10),
        total: result.total,
      },
    });
  } catch (error) {
    logger.error({ error }, 'Error getting notifications');
    res.status(500).json({
      error: {
        code: 'internal_error',
        message: 'Failed to fetch notifications',
        httpStatus: 500,
      },
    });
  }
}

/**
 * Get unread notification count
 */
export async function getUnreadCount(
  req: AuthRequest,
  res: Response
): Promise<void> {
  try {
    const userId = req.user!.userId;
    const count = await notificationService.getUnreadCount(userId);

    res.status(200).json({ count });
  } catch (error) {
    logger.error({ error }, 'Error getting unread count');
    res.status(500).json({
      error: {
        code: 'internal_error',
        message: 'Failed to fetch unread count',
        httpStatus: 500,
      },
    });
  }
}

/**
 * Mark a notification as read
 */
export async function markAsRead(
  req: AuthRequest,
  res: Response
): Promise<void> {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;

    const notification = await notificationService.markAsRead(id, userId);

    if (!notification) {
      res.status(404).json({
        error: {
          code: 'not_found',
          message: 'Notification not found',
          httpStatus: 404,
        },
      });
      return;
    }

    res.status(200).json({
      id: notification.id,
      isRead: notification.isRead,
    });
  } catch (error) {
    logger.error({ error }, 'Error marking notification as read');
    res.status(500).json({
      error: {
        code: 'internal_error',
        message: 'Failed to mark notification as read',
        httpStatus: 500,
      },
    });
  }
}

/**
 * Mark all notifications as read
 */
export async function markAllAsRead(
  req: AuthRequest,
  res: Response
): Promise<void> {
  try {
    const userId = req.user!.userId;
    const count = await notificationService.markAllAsRead(userId);

    res.status(200).json({ markedAsRead: count });
  } catch (error) {
    logger.error({ error }, 'Error marking all notifications as read');
    res.status(500).json({
      error: {
        code: 'internal_error',
        message: 'Failed to mark all notifications as read',
        httpStatus: 500,
      },
    });
  }
}

/**
 * Delete a notification
 */
export async function deleteNotification(
  req: AuthRequest,
  res: Response
): Promise<void> {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;

    const deleted = await notificationService.deleteNotification(id, userId);

    if (!deleted) {
      res.status(404).json({
        error: {
          code: 'not_found',
          message: 'Notification not found',
          httpStatus: 404,
        },
      });
      return;
    }

    res.status(204).send();
  } catch (error) {
    logger.error({ error }, 'Error deleting notification');
    res.status(500).json({
      error: {
        code: 'internal_error',
        message: 'Failed to delete notification',
        httpStatus: 500,
      },
    });
  }
}

/**
 * Get notification preferences
 */
export async function getPreferences(
  req: AuthRequest,
  res: Response
): Promise<void> {
  try {
    const userId = req.user!.userId;
    const preferences = await notificationService.getPreferences(userId);

    if (!preferences) {
      // Return default preferences
      res.status(200).json({
        emailEnabled: true,
        inAppEnabled: true,
        notifyOnTaskAssigned: true,
        notifyOnTaskCompleted: true,
        notifyOnComment: true,
        notifyOnMention: true,
        notifyOnDeadline: true,
      });
      return;
    }

    res.status(200).json({
      emailEnabled: preferences.emailEnabled,
      inAppEnabled: preferences.inAppEnabled,
      notifyOnTaskAssigned: preferences.notifyOnTaskAssigned,
      notifyOnTaskCompleted: preferences.notifyOnTaskCompleted,
      notifyOnComment: preferences.notifyOnComment,
      notifyOnMention: preferences.notifyOnMention,
      notifyOnDeadline: preferences.notifyOnDeadline,
    });
  } catch (error) {
    logger.error({ error }, 'Error getting notification preferences');
    res.status(500).json({
      error: {
        code: 'internal_error',
        message: 'Failed to fetch notification preferences',
        httpStatus: 500,
      },
    });
  }
}

/**
 * Update notification preferences
 */
export async function updatePreferences(
  req: AuthRequest,
  res: Response
): Promise<void> {
  try {
    const userId = req.user!.userId;
    const {
      emailEnabled,
      inAppEnabled,
      notifyOnTaskAssigned,
      notifyOnTaskCompleted,
      notifyOnComment,
      notifyOnMention,
      notifyOnDeadline,
    } = req.body;

    const preferences = await notificationService.updatePreferences(userId, {
      emailEnabled,
      inAppEnabled,
      notifyOnTaskAssigned,
      notifyOnTaskCompleted,
      notifyOnComment,
      notifyOnMention,
      notifyOnDeadline,
    });

    res.status(200).json({
      emailEnabled: preferences.emailEnabled,
      inAppEnabled: preferences.inAppEnabled,
      notifyOnTaskAssigned: preferences.notifyOnTaskAssigned,
      notifyOnTaskCompleted: preferences.notifyOnTaskCompleted,
      notifyOnComment: preferences.notifyOnComment,
      notifyOnMention: preferences.notifyOnMention,
      notifyOnDeadline: preferences.notifyOnDeadline,
    });
  } catch (error) {
    logger.error({ error }, 'Error updating notification preferences');
    res.status(500).json({
      error: {
        code: 'internal_error',
        message: 'Failed to update notification preferences',
        httpStatus: 500,
      },
    });
  }
}
