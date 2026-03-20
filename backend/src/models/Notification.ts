/**
 * Notification model types
 */

export type NotificationType = 
  | 'task_assigned' 
  | 'task_completed' 
  | 'comment' 
  | 'mention' 
  | 'reminder';

export type EntityType = 'task' | 'project' | 'comment';

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string | null;
  entityType: EntityType | null;
  entityId: string | null;
  isRead: boolean;
  createdAt: Date;
}

export interface NotificationPreferences {
  id: string;
  userId: string;
  emailEnabled: boolean;
  inAppEnabled: boolean;
  notifyOnTaskAssigned: boolean;
  notifyOnTaskCompleted: boolean;
  notifyOnComment: boolean;
  notifyOnMention: boolean;
  notifyOnDeadline: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateNotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  message?: string;
  entityType?: EntityType;
  entityId?: string;
}

export interface UpdatePreferencesInput {
  emailEnabled?: boolean;
  inAppEnabled?: boolean;
  notifyOnTaskAssigned?: boolean;
  notifyOnTaskCompleted?: boolean;
  notifyOnComment?: boolean;
  notifyOnMention?: boolean;
  notifyOnDeadline?: boolean;
}

export interface NotificationFilters {
  isRead?: boolean;
  type?: NotificationType;
  limit?: number;
  offset?: number;
}
