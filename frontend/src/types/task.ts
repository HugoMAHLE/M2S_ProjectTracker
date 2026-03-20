/**
 * Task Types
 * Frontend type definitions for tasks
 */

/**
 * Task Status
 */
export type TaskStatus = 'todo' | 'in_progress' | 'in_review' | 'done' | 'blocked';

/**
 * Task Priority
 */
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

/**
 * Task Response
 */
export interface Task {
  id: string;
  phaseId: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assignedTo: string | null;
  estimatedHours: number | null;
  actualHours: number | null;
  startDate: string | null;
  dueDate: string | null;
  order: number;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Create Task Request
 */
export interface CreateTaskRequest {
  phaseId: string;
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignedTo?: string;
  estimatedHours?: number;
  startDate?: string;
  dueDate?: string;
  order?: number;
}

/**
 * Update Task Request
 */
export interface UpdateTaskRequest {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  phaseId?: string;
  assignedTo?: string | null;
  estimatedHours?: number;
  actualHours?: number;
  startDate?: string;
  dueDate?: string;
  order?: number;
}

/**
 * Paginated Task Response
 */
export interface PaginatedTaskResponse {
  data: Task[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
