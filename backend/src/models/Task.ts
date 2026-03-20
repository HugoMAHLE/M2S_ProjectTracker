/**
 * Task Status Types
 */
export type TaskStatus = 'todo' | 'in_progress' | 'in_review' | 'done' | 'blocked';

/**
 * Task Priority Types
 */
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

/**
 * Task Entity Interface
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
  startDate: Date | null;
  dueDate: Date | null;
  order: number;
  createdBy: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Task Response DTO
 */
export interface TaskResponse {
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
 * Task List Options
 */
export interface TaskListOptions {
  phaseId?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignedTo?: string;
  createdBy?: string;
  page?: number;
  limit?: number;
  sortBy?: 'title' | 'status' | 'priority' | 'order' | 'createdAt' | 'updatedAt' | 'dueDate';
  sortOrder?: 'asc' | 'desc';
}

/**
 * Paginated Task Response
 */
export interface PaginatedTaskResponse {
  data: TaskResponse[];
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
 * Convert Task to TaskResponse
 */
export function toTaskResponse(task: Task): TaskResponse {
  return {
    id: task.id,
    phaseId: task.phaseId,
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    assignedTo: task.assignedTo,
    estimatedHours: task.estimatedHours,
    actualHours: task.actualHours,
    startDate: task.startDate ? task.startDate.toISOString().split('T')[0] : null,
    dueDate: task.dueDate ? task.dueDate.toISOString().split('T')[0] : null,
    order: task.order,
    createdBy: task.createdBy,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}
