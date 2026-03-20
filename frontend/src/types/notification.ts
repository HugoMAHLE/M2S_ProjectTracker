/**
 * Notification types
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
  type: NotificationType;
  title: string;
  message: string | null;
  entityType: EntityType | null;
  entityId: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationPreferences {
  emailEnabled: boolean;
  inAppEnabled: boolean;
  notifyOnTaskAssigned: boolean;
  notifyOnTaskCompleted: boolean;
  notifyOnComment: boolean;
  notifyOnMention: boolean;
  notifyOnDeadline: boolean;
}

export interface NotificationFilters {
  isRead?: boolean;
  type?: NotificationType;
  page?: number;
  limit?: number;
}

export interface NotificationsResponse {
  data: Notification[];
  meta: {
    page: number;
    limit: number;
    total: number;
  };
}

export interface UnreadCountResponse {
  count: number;
}
