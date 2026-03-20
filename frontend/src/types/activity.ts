/**
 * Activity Log Types
 */
export type EntityType = 'task' | 'phase' | 'project' | 'workspace';
export type ActivityAction = 
  | 'created' 
  | 'updated' 
  | 'deleted' 
  | 'commented' 
  | 'assigned' 
  | 'status_changed';

export interface ActivityLog {
  id: string;
  entityType: EntityType;
  entityId: string;
  userId: string | null;
  action: ActivityAction;
  oldValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
  createdAt: string;
  user?: {
    id: string;
    userName: string;
    displayName: string | null;
    avatarUrl: string | null;
  };
}

export interface ActivityLogQueryParams {
  entityType?: EntityType;
  entityId?: string;
  userId?: string;
  limit?: number;
  offset?: number;
}
