import { database } from '../config/database.js';
import { Task, TaskStatus, TaskPriority, TaskListOptions } from '../models/Task.js';
import { logger } from '../utils/logger.js';

/**
 * Database row type for Task
 */
interface TaskRow {
  id: string;
  phase_id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assigned_to: string | null;
  estimated_hours: number | null;
  actual_hours: number | null;
  start_date: Date | null;
  due_date: Date | null;
  order: number;
  created_by: string | null;
  created_at: Date;
  updated_at: Date;
}

/**
 * Convert database row to Task object
 */
function mapRowToTask(row: TaskRow): Task {
  return {
    id: row.id,
    phaseId: row.phase_id,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    assignedTo: row.assigned_to,
    estimatedHours: row.estimated_hours,
    actualHours: row.actual_hours,
    startDate: row.start_date,
    dueDate: row.due_date,
    order: row.order,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Task Repository
 * Handles all database operations for tasks
 */
export const taskRepository = {
  /**
   * Find all tasks with pagination and filters
   */
  async findAll(options: TaskListOptions = {}): Promise<{ tasks: Task[]; total: number }> {
    try {
      const {
        phaseId,
        status,
        priority,
        assignedTo,
        createdBy,
        page = 1,
        limit = 20,
        sortBy = 'order',
        sortOrder = 'asc',
      } = options;
      const offset = (page - 1) * limit;

      const conditions: string[] = [];
      const values: (string | number)[] = [];
      let paramIndex = 1;

      if (phaseId) {
        conditions.push(`phase_id = $${paramIndex++}`);
        values.push(phaseId);
      }

      if (status) {
        conditions.push(`status = $${paramIndex++}`);
        values.push(status);
      }

      if (priority) {
        conditions.push(`priority = $${paramIndex++}`);
        values.push(priority);
      }

      if (assignedTo) {
        conditions.push(`assigned_to = $${paramIndex++}`);
        values.push(assignedTo);
      }

      if (createdBy) {
        conditions.push(`created_by = $${paramIndex++}`);
        values.push(createdBy);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      // Map camelCase sortBy to snake_case column names
      const columnMapping: Record<string, string> = {
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        dueDate: 'due_date',
        startDate: 'start_date',
        order: '"order"', // Reserved keyword, needs quoting
      };
      const allowedColumns = ['title', 'status', 'priority', '"order"', 'created_at', 'updated_at', 'due_date', 'start_date'];
      const orderColumn = allowedColumns.includes(sortBy) 
        ? (columnMapping[sortBy] || sortBy) 
        : '"order"';
      const orderDirection = sortOrder.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

      const [countResult, dataResult] = await Promise.all([
        database.query<{ count: string }>(`SELECT COUNT(*) as count FROM tasks ${whereClause}`, values),
        database.query<TaskRow>(
          `SELECT * FROM tasks ${whereClause} ORDER BY ${orderColumn} ${orderDirection} LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
          [...values, limit, offset]
        ),
      ]);

      const total = parseInt(countResult.rows[0].count, 10);
      const tasks = dataResult.rows.map(mapRowToTask);

      return { tasks, total };
    } catch (error) {
      logger.error({ options, error }, 'Error finding all tasks');
      throw error;
    }
  },

  /**
   * Find task by ID
   */
  async findById(id: string): Promise<Task | null> {
    try {
      const result = await database.query<TaskRow>('SELECT * FROM tasks WHERE id = $1', [id]);

      if (result.rows.length === 0) {
        return null;
      }

      return mapRowToTask(result.rows[0]);
    } catch (error) {
      logger.error({ id, error }, 'Error finding task by ID');
      throw error;
    }
  },

  /**
   * Find tasks by phase ID
   */
  async findByPhaseId(
    phaseId: string,
    page = 1,
    limit = 20
  ): Promise<{ tasks: Task[]; total: number }> {
    return this.findAll({ phaseId, page, limit });
  },

  /**
   * Create a new task
   */
  async create(data: {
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
    createdBy?: string;
  }): Promise<Task> {
    try {
      // If no order provided, get the next order number
      let order = data.order;
      if (order === undefined) {
        const maxOrderResult = await database.query<{ max_order: number | null }>(
          'SELECT MAX("order") as max_order FROM tasks WHERE phase_id = $1',
          [data.phaseId]
        );
        order = (maxOrderResult.rows[0].max_order || 0) + 1;
      }

      const result = await database.query<TaskRow>(
        `INSERT INTO tasks (phase_id, title, description, status, priority, assigned_to, estimated_hours, start_date, due_date, "order", created_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING *`,
        [
          data.phaseId,
          data.title,
          data.description || null,
          data.status || 'todo',
          data.priority || 'medium',
          data.assignedTo || null,
          data.estimatedHours || null,
          data.startDate || null,
          data.dueDate || null,
          order,
          data.createdBy || null,
        ]
      );

      return mapRowToTask(result.rows[0]);
    } catch (error) {
      logger.error({ data, error }, 'Error creating task');
      throw error;
    }
  },

  /**
   * Update a task
   */
  async update(
    id: string,
    data: {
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
  ): Promise<Task | null> {
    try {
      const updates: string[] = [];
      const values: (string | number | null)[] = [];
      let paramIndex = 1;

      if (data.title !== undefined) {
        updates.push(`title = $${paramIndex++}`);
        values.push(data.title);
      }

      if (data.description !== undefined) {
        updates.push(`description = $${paramIndex++}`);
        values.push(data.description);
      }

      if (data.status !== undefined) {
        updates.push(`status = $${paramIndex++}`);
        values.push(data.status);
      }

      if (data.priority !== undefined) {
        updates.push(`priority = $${paramIndex++}`);
        values.push(data.priority);
      }

      if (data.phaseId !== undefined) {
        updates.push(`phase_id = $${paramIndex++}`);
        values.push(data.phaseId);
      }

      if (data.assignedTo !== undefined) {
        updates.push(`assigned_to = $${paramIndex++}`);
        values.push(data.assignedTo);
      }

      if (data.estimatedHours !== undefined) {
        updates.push(`estimated_hours = $${paramIndex++}`);
        values.push(data.estimatedHours);
      }

      if (data.actualHours !== undefined) {
        updates.push(`actual_hours = $${paramIndex++}`);
        values.push(data.actualHours);
      }

      if (data.startDate !== undefined) {
        updates.push(`start_date = $${paramIndex++}`);
        values.push(data.startDate || null);
      }

      if (data.dueDate !== undefined) {
        updates.push(`due_date = $${paramIndex++}`);
        values.push(data.dueDate || null);
      }

      if (data.order !== undefined) {
        updates.push(`"order" = $${paramIndex++}`);
        values.push(data.order);
      }

      if (updates.length === 0) {
        return this.findById(id);
      }

      values.push(id);

      const result = await database.query<TaskRow>(
        `UPDATE tasks SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
        values
      );

      if (result.rows.length === 0) {
        return null;
      }

      return mapRowToTask(result.rows[0]);
    } catch (error) {
      logger.error({ id, data, error }, 'Error updating task');
      throw error;
    }
  },

  /**
   * Delete a task
   */
  async delete(id: string): Promise<boolean> {
    try {
      const result = await database.query('DELETE FROM tasks WHERE id = $1', [id]);
      return result.rowCount !== null && result.rowCount > 0;
    } catch (error) {
      logger.error({ id, error }, 'Error deleting task');
      throw error;
    }
  },

  /**
   * Check if user has access to task
   */
  async hasAccess(taskId: string, userId: string): Promise<boolean> {
    try {
      const result = await database.query(
        `SELECT 1 FROM tasks t
         INNER JOIN phases p ON t.phase_id = p.id
         INNER JOIN projects pr ON p.project_id = pr.id
         INNER JOIN workspace_members wm ON pr.workspace_id = wm.workspace_id
         WHERE t.id = $1 AND wm.user_id = $2`,
        [taskId, userId]
      );

      return result.rows.length > 0;
    } catch (error) {
      logger.error({ taskId, userId, error }, 'Error checking task access');
      throw error;
    }
  },
};
