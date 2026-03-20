import { database } from '../config/database.js';
import { Activity, ActivityListOptions } from '../models/Activity.js';
import { TaskStatus } from '../models/Task.js';
import { logger } from '../utils/logger.js';

/**
 * Database row type for Activity
 */
interface ActivityRow {
  id: string;
  task_id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  assigned_to: string | null;
  estimated_minutes: number | null;
  actual_minutes: number | null;
  started_at: Date | null;
  completed_at: Date | null;
  created_by: string | null;
  created_at: Date;
  updated_at: Date;
}

/**
 * Convert database row to Activity object
 */
function mapRowToActivity(row: ActivityRow): Activity {
  return {
    id: row.id,
    taskId: row.task_id,
    title: row.title,
    description: row.description,
    status: row.status,
    assignedTo: row.assigned_to,
    estimatedMinutes: row.estimated_minutes,
    actualMinutes: row.actual_minutes,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Activity Repository
 * Handles all database operations for activities
 */
export const activityRepository = {
  /**
   * Find all activities with pagination and filters
   */
  async findAll(options: ActivityListOptions = {}): Promise<{ activities: Activity[]; total: number }> {
    try {
      const {
        taskId,
        status,
        assignedTo,
        createdBy,
        page = 1,
        limit = 20,
        sortBy = 'createdAt',
        sortOrder = 'desc',
      } = options;
      const offset = (page - 1) * limit;

      const conditions: string[] = [];
      const values: (string | number)[] = [];
      let paramIndex = 1;

      if (taskId) {
        conditions.push(`task_id = $${paramIndex++}`);
        values.push(taskId);
      }

      if (status) {
        conditions.push(`status = $${paramIndex++}`);
        values.push(status);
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
      const orderColumn = ['title', 'status', 'createdAt', 'updatedAt', 'startedAt', 'completedAt'].includes(sortBy) ? sortBy : 'createdAt';
      const orderDirection = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

      const [countResult, dataResult] = await Promise.all([
        database.query<{ count: string }>(`SELECT COUNT(*) as count FROM activities ${whereClause}`, values),
        database.query<ActivityRow>(
          `SELECT * FROM activities ${whereClause} ORDER BY ${orderColumn} ${orderDirection} LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
          [...values, limit, offset]
        ),
      ]);

      const total = parseInt(countResult.rows[0].count, 10);
      const activities = dataResult.rows.map(mapRowToActivity);

      return { activities, total };
    } catch (error) {
      logger.error({ options, error }, 'Error finding all activities');
      throw error;
    }
  },

  /**
   * Find activity by ID
   */
  async findById(id: string): Promise<Activity | null> {
    try {
      const result = await database.query<ActivityRow>('SELECT * FROM activities WHERE id = $1', [
        id,
      ]);

      if (result.rows.length === 0) {
        return null;
      }

      return mapRowToActivity(result.rows[0]);
    } catch (error) {
      logger.error({ id, error }, 'Error finding activity by ID');
      throw error;
    }
  },

  /**
   * Find activities by task ID
   */
  async findByTaskId(
    taskId: string,
    page = 1,
    limit = 20
  ): Promise<{ activities: Activity[]; total: number }> {
    return this.findAll({ taskId, page, limit });
  },

  /**
   * Create a new activity
   */
  async create(data: {
    taskId: string;
    title: string;
    description?: string;
    status?: TaskStatus;
    assignedTo?: string;
    estimatedMinutes?: number;
    startedAt?: string;
    createdBy?: string;
  }): Promise<Activity> {
    try {
      const result = await database.query<ActivityRow>(
        `INSERT INTO activities (task_id, title, description, status, assigned_to, estimated_minutes, started_at, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
        [
          data.taskId,
          data.title,
          data.description || null,
          data.status || 'todo',
          data.assignedTo || null,
          data.estimatedMinutes || null,
          data.startedAt || null,
          data.createdBy || null,
        ]
      );

      return mapRowToActivity(result.rows[0]);
    } catch (error) {
      logger.error({ data, error }, 'Error creating activity');
      throw error;
    }
  },

  /**
   * Update an activity
   */
  async update(
    id: string,
    data: {
      title?: string;
      description?: string;
      status?: TaskStatus;
      assignedTo?: string | null;
      estimatedMinutes?: number;
      actualMinutes?: number;
      startedAt?: string;
      completedAt?: string;
    }
  ): Promise<Activity | null> {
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

        // Auto-set completed_at when status changes to done
        if (data.status === 'done') {
          updates.push(`completed_at = $${paramIndex++}`);
          values.push(new Date().toISOString());
        }
      }

      if (data.assignedTo !== undefined) {
        updates.push(`assigned_to = $${paramIndex++}`);
        values.push(data.assignedTo);
      }

      if (data.estimatedMinutes !== undefined) {
        updates.push(`estimated_minutes = $${paramIndex++}`);
        values.push(data.estimatedMinutes);
      }

      if (data.actualMinutes !== undefined) {
        updates.push(`actual_minutes = $${paramIndex++}`);
        values.push(data.actualMinutes);
      }

      if (data.startedAt !== undefined) {
        updates.push(`started_at = $${paramIndex++}`);
        values.push(data.startedAt || null);
      }

      if (data.completedAt !== undefined) {
        updates.push(`completed_at = $${paramIndex++}`);
        values.push(data.completedAt || null);
      }

      if (updates.length === 0) {
        return this.findById(id);
      }

      values.push(id);

      const result = await database.query<ActivityRow>(
        `UPDATE activities SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
        values
      );

      if (result.rows.length === 0) {
        return null;
      }

      return mapRowToActivity(result.rows[0]);
    } catch (error) {
      logger.error({ id, data, error }, 'Error updating activity');
      throw error;
    }
  },

  /**
   * Delete an activity
   */
  async delete(id: string): Promise<boolean> {
    try {
      const result = await database.query('DELETE FROM activities WHERE id = $1', [id]);
      return result.rowCount !== null && result.rowCount > 0;
    } catch (error) {
      logger.error({ id, error }, 'Error deleting activity');
      throw error;
    }
  },

  /**
   * Check if user has access to activity
   */
  async hasAccess(activityId: string, userId: string): Promise<boolean> {
    try {
      const result = await database.query(
        `SELECT 1 FROM activities a
         INNER JOIN tasks t ON a.task_id = t.id
         INNER JOIN phases p ON t.phase_id = p.id
         INNER JOIN projects pr ON p.project_id = pr.id
         INNER JOIN workspace_members wm ON pr.workspace_id = wm.workspace_id
         WHERE a.id = $1 AND wm.user_id = $2`,
        [activityId, userId]
      );

      return result.rows.length > 0;
    } catch (error) {
      logger.error({ activityId, userId, error }, 'Error checking activity access');
      throw error;
    }
  },
};
