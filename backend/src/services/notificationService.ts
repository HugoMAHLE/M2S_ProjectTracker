import { Server as SocketIOServer } from 'socket.io';
import { notificationRepository } from '../repositories/notificationRepository.js';
import { userRepository } from '../repositories/userRepository.js';
import { emailService } from './emailService.js';
import {
  Notification,
  NotificationPreferences,
  CreateNotificationInput,
  UpdatePreferencesInput,
  NotificationFilters,
} from '../models/Notification.js';
import { logger } from '../utils/logger.js';

// Socket.io instance (will be set from index.ts)
let io: SocketIOServer | null = null;

/**
 * Set the Socket.io instance
 */
export function setSocketIO(socketIO: SocketIOServer): void {
  io = socketIO;
}

/**
 * Get the Socket.io instance
 */
export function getSocketIO(): SocketIOServer | null {
  return io;
}

/**
 * Notification Service
 * Handles notification business logic
 */
export const notificationService = {
  /**
   * Create an in-app notification and optionally send an email
   */
  async createNotification(input: CreateNotificationInput): Promise<Notification> {
    try {
      // Create the notification in the database
      const notification = await notificationRepository.create(input);

      // Emit real-time notification via Socket.io
      if (io) {
        io.to(`user:${input.userId}`).emit('notification:new', {
          id: notification.id,
          type: notification.type,
          title: notification.title,
          message: notification.message,
          entityType: notification.entityType,
          entityId: notification.entityId,
          createdAt: notification.createdAt.toISOString(),
        });
        logger.debug({ userId: input.userId, notificationId: notification.id }, 'Emitted real-time notification');
      }

      // Send email notification if enabled
      await this.sendEmailNotification(input);

      return notification;
    } catch (error) {
      logger.error({ input, error }, 'Error creating notification');
      throw error;
    }
  },

  /**
   * Send email notification based on user preferences
   */
  async sendEmailNotification(input: CreateNotificationInput): Promise<void> {
    try {
      // Get user preferences
      const preferences = await notificationRepository.getPreferences(input.userId);
      
      // If email is disabled globally, skip
      if (preferences && !preferences.emailEnabled) {
        return;
      }

      // Get user
      const user = await userRepository.findById(input.userId);
      if (!user) {
        return;
      }

      // Check if this notification type should trigger an email
      const shouldEmail = this.shouldSendEmail(input.type, preferences);
      if (!shouldEmail) {
        return;
      }

      // Send appropriate email based on notification type
      switch (input.type) {
        case 'task_assigned':
          await emailService.sendTaskAssignedEmail(user.email, user.firstName, input);
          break;
        case 'task_completed':
          await emailService.sendTaskCompletedEmail(user.email, user.firstName, input);
          break;
        case 'comment':
          await emailService.sendCommentNotificationEmail(user.email, user.firstName, input);
          break;
        case 'mention':
          await emailService.sendMentionNotificationEmail(user.email, user.firstName, input);
          break;
        case 'reminder':
          await emailService.sendDeadlineReminderEmail(user.email, user.firstName, input);
          break;
      }
    } catch (error) {
      // Don't fail the notification if email fails - just log it
      logger.error({ input, error }, 'Error sending email notification');
    }
  },

  /**
   * Check if email should be sent based on preferences
   */
  shouldSendEmail(type: string, preferences: NotificationPreferences | null): boolean {
    if (!preferences) {
      return true; // Default to sending
    }

    switch (type) {
      case 'task_assigned':
        return preferences.notifyOnTaskAssigned;
      case 'task_completed':
        return preferences.notifyOnTaskCompleted;
      case 'comment':
        return preferences.notifyOnComment;
      case 'mention':
        return preferences.notifyOnMention;
      case 'reminder':
        return preferences.notifyOnDeadline;
      default:
        return true;
    }
  },

  /**
   * Get notifications for a user
   */
  async getUserNotifications(
    userId: string,
    filters?: NotificationFilters
  ): Promise<{ notifications: Notification[]; total: number }> {
    try {
      return await notificationRepository.getByUserId(userId, filters);
    } catch (error) {
      logger.error({ userId, filters, error }, 'Error getting user notifications');
      throw error;
    }
  },

  /**
   * Get unread notification count
   */
  async getUnreadCount(userId: string): Promise<number> {
    try {
      return await notificationRepository.getUnreadCount(userId);
    } catch (error) {
      logger.error({ userId, error }, 'Error getting unread count');
      throw error;
    }
  },

  /**
   * Mark a notification as read
   */
  async markAsRead(notificationId: string, userId: string): Promise<Notification | null> {
    try {
      return await notificationRepository.markAsRead(notificationId, userId);
    } catch (error) {
      logger.error({ notificationId, userId, error }, 'Error marking notification as read');
      throw error;
    }
  },

  /**
   * Mark all notifications as read
   */
  async markAllAsRead(userId: string): Promise<number> {
    try {
      return await notificationRepository.markAllAsRead(userId);
    } catch (error) {
      logger.error({ userId, error }, 'Error marking all notifications as read');
      throw error;
    }
  },

  /**
   * Delete a notification
   */
  async deleteNotification(notificationId: string, userId: string): Promise<boolean> {
    try {
      return await notificationRepository.delete(notificationId, userId);
    } catch (error) {
      logger.error({ notificationId, userId, error }, 'Error deleting notification');
      throw error;
    }
  },

  /**
   * Get notification preferences
   */
  async getPreferences(userId: string): Promise<NotificationPreferences | null> {
    try {
      return await notificationRepository.getPreferences(userId);
    } catch (error) {
      logger.error({ userId, error }, 'Error getting notification preferences');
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
      return await notificationRepository.updatePreferences(userId, input);
    } catch (error) {
      logger.error({ userId, input, error }, 'Error updating notification preferences');
      throw error;
    }
  },

  /**
   * Notify on task assignment
   */
  async notifyTaskAssigned(
    assignedUserId: string,
    taskId: string,
    taskTitle: string,
    assignedByUserName: string
  ): Promise<Notification> {
    return this.createNotification({
      userId: assignedUserId,
      type: 'task_assigned',
      title: 'New Task Assigned',
      message: `${assignedByUserName} assigned you to task: ${taskTitle}`,
      entityType: 'task',
      entityId: taskId,
    });
  },

  /**
   * Notify on task completion
   */
  async notifyTaskCompleted(
    userId: string,
    taskId: string,
    taskTitle: string,
    completedByUserName: string
  ): Promise<Notification> {
    return this.createNotification({
      userId,
      type: 'task_completed',
      title: 'Task Completed',
      message: `${completedByUserName} completed task: ${taskTitle}`,
      entityType: 'task',
      entityId: taskId,
    });
  },

  /**
   * Notify on new comment
   */
  async notifyNewComment(
    userId: string,
    taskId: string,
    taskTitle: string,
    commentedByUserName: string
  ): Promise<Notification> {
    return this.createNotification({
      userId,
      type: 'comment',
      title: 'New Comment',
      message: `${commentedByUserName} commented on task: ${taskTitle}`,
      entityType: 'task',
      entityId: taskId,
    });
  },

  /**
   * Notify on mention
   */
  async notifyMention(
    mentionedUserId: string,
    taskId: string,
    taskTitle: string,
    mentionedByUserName: string
  ): Promise<Notification> {
    return this.createNotification({
      userId: mentionedUserId,
      type: 'mention',
      title: 'You were mentioned',
      message: `${mentionedByUserName} mentioned you in task: ${taskTitle}`,
      entityType: 'task',
      entityId: taskId,
    });
  },

  /**
   * Notify on deadline reminder
   */
  async notifyDeadlineReminder(
    userId: string,
    taskId: string,
    taskTitle: string,
    dueDate: Date
  ): Promise<Notification> {
    return this.createNotification({
      userId,
      type: 'reminder',
      title: 'Task Deadline Reminder',
      message: `Task "${taskTitle}" is due on ${dueDate.toLocaleDateString()}`,
      entityType: 'task',
      entityId: taskId,
    });
  },
};
