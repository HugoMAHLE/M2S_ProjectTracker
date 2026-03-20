/**
 * Activity Entity Interface
 */
export interface Activity {
  id: string;
  taskId: string;
  title: string;
  description: string | null;
  status: 'todo' | 'in_progress' | 'in_review' | 'done' | 'blocked';
  assignedTo: string | null;
  estimatedMinutes: number | null;
  actualMinutes: number | null;
  startedAt: Date | null;
  completedAt: Date | null;
  createdBy: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Activity Response DTO
 */
export interface ActivityResponse {
  id: string;
  taskId: string;
  title: string;
  description: string | null;
  status: 'todo' | 'in_progress' | 'in_review' | 'done' | 'blocked';
  assignedTo: string | null;
  estimatedMinutes: number | null;
  actualMinutes: number | null;
  startedAt: string | null;
  completedAt: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Create Activity Request
 */
export interface CreateActivityRequest {
  taskId: string;
  title: string;
  description?: string;
  status?: 'todo' | 'in_progress' | 'in_review' | 'done' | 'blocked';
  assignedTo?: string;
  estimatedMinutes?: number;
  startedAt?: string;
}

/**
 * Update Activity Request
 */
export interface UpdateActivityRequest {
  title?: string;
  description?: string;
  status?: 'todo' | 'in_progress' | 'in_review' | 'done' | 'blocked';
  assignedTo?: string | null;
  estimatedMinutes?: number;
  actualMinutes?: number;
  startedAt?: string;
  completedAt?: string;
}

/**
 * Activity List Options
 */
export interface ActivityListOptions {
  taskId?: string;
  status?: 'todo' | 'in_progress' | 'in_review' | 'done' | 'blocked';
  assignedTo?: string;
  createdBy?: string;
  page?: number;
  limit?: number;
  sortBy?: 'title' | 'status' | 'order' | 'createdAt' | 'updatedAt' | 'startedAt' | 'completedAt';
  sortOrder?: 'asc' | 'desc';
}

/**
 * Paginated Activity Response
 */
export interface PaginatedActivityResponse {
  data: ActivityResponse[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  links: {
    self: string;
    next: string | null;
    prev: string | null;
  };
}

/**
 * Convert Activity to ActivityResponse
 */
export function toActivityResponse(activity: Activity): ActivityResponse {
  return {
    id: activity.id,
    taskId: activity.taskId,
    title: activity.title,
    description: activity.description,
    status: activity.status,
    assignedTo: activity.assignedTo,
    estimatedMinutes: activity.estimatedMinutes,
    actualMinutes: activity.actualMinutes,
    startedAt: activity.startedAt ? activity.startedAt.toISOString() : null,
    completedAt: activity.completedAt ? activity.completedAt.toISOString() : null,
    createdBy: activity.createdBy,
    createdAt: activity.createdAt.toISOString(),
    updatedAt: activity.updatedAt.toISOString(),
  };
}
