/**
 * Activity Log Entity Types
 */
export type EntityType = 'task' | 'phase' | 'project' | 'workspace';
export type ActivityAction = 
  | 'created' 
  | 'updated' 
  | 'deleted' 
  | 'commented' 
  | 'assigned' 
  | 'status_changed';

/**
 * Activity Log Entity Interface
 */
export interface ActivityLog {
  id: string;
  entityType: EntityType;
  entityId: string;
  userId: string | null;
  action: ActivityAction;
  oldValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
  createdAt: Date;
}

/**
 * Activity Log Response DTO
 */
export interface ActivityLogResponse {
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

/**
 * Create Activity Log Request
 */
export interface CreateActivityLogRequest {
  entityType: EntityType;
  entityId: string;
  action: ActivityAction;
  oldValue?: Record<string, unknown>;
  newValue?: Record<string, unknown>;
}

/**
 * Query Params for Activity Logs
 */
export interface ActivityLogQueryParams {
  entityType?: EntityType;
  entityId?: string;
  userId?: string;
  limit?: number;
  offset?: number;
}
