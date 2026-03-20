import { database } from '../config/database.js';
import { Project, ProjectStatus, ProjectListOptions } from '../models/Project.js';
import { logger } from '../utils/logger.js';

/**
 * Database row type for Project
 */
interface ProjectRow {
  id: string;
  workspace_id: string;
  name: string;
  description: string | null;
  status: ProjectStatus;
  start_date: Date | null;
  end_date: Date | null;
  owner_id: string | null;
  created_at: Date;
  updated_at: Date;
}

/**
 * Convert database row to Project object
 */
function mapRowToProject(row: ProjectRow): Project {
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    name: row.name,
    description: row.description,
    status: row.status,
    startDate: row.start_date,
    endDate: row.end_date,
    ownerId: row.owner_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Project Repository
 * Handles all database operations for projects
 */
export const projectRepository = {
  /**
   * Find all projects with pagination and filters
   */
  async findAll(
    options: ProjectListOptions = {}
  ): Promise<{ projects: Project[]; total: number }> {
    try {
      const { workspaceId, status, ownerId, page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc' } = options;
      const offset = (page - 1) * limit;

      const conditions: string[] = [];
      const values: (string | number)[] = [];
      let paramIndex = 1;

      if (workspaceId) {
        conditions.push(`workspace_id = $${paramIndex++}`);
        values.push(workspaceId);
      }

      if (status) {
        conditions.push(`status = $${paramIndex++}`);
        values.push(status);
      }

      if (ownerId) {
        conditions.push(`owner_id = $${paramIndex++}`);
        values.push(ownerId);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      // Map camelCase sortBy to snake_case column names
      const columnMapping: Record<string, string> = {
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        startDate: 'start_date',
        endDate: 'end_date',
      };
      const allowedColumns = ['created_at', 'updated_at', 'start_date', 'end_date', 'name', 'status'];
      const orderColumn = allowedColumns.includes(columnMapping[sortBy] || sortBy) 
        ? (columnMapping[sortBy] || sortBy) 
        : 'created_at';
      const orderDirection = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

      const [countResult, dataResult] = await Promise.all([
        database.query<{ count: string }>(
          `SELECT COUNT(*) as count FROM projects ${whereClause}`,
          values
        ),
        database.query<ProjectRow>(
          `SELECT * FROM projects ${whereClause} ORDER BY ${orderColumn} ${orderDirection} LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
          [...values, limit, offset]
        ),
      ]);

      const total = parseInt(countResult.rows[0].count, 10);
      const projects = dataResult.rows.map(mapRowToProject);

      return { projects, total };
    } catch (error) {
      logger.error({ options, error }, 'Error finding all projects');
      throw error;
    }
  },

  /**
   * Find project by ID
   */
  async findById(id: string): Promise<Project | null> {
    try {
      const result = await database.query<ProjectRow>('SELECT * FROM projects WHERE id = $1', [id]);

      if (result.rows.length === 0) {
        return null;
      }

      return mapRowToProject(result.rows[0]);
    } catch (error) {
      logger.error({ id, error }, 'Error finding project by ID');
      throw error;
    }
  },

  /**
   * Find projects by workspace ID
   */
  async findByWorkspaceId(
    workspaceId: string,
    page = 1,
    limit = 20
  ): Promise<{ projects: Project[]; total: number }> {
    return this.findAll({ workspaceId, page, limit });
  },

  /**
   * Create a new project
   */
  async create(data: {
    workspaceId: string;
    name: string;
    description?: string;
    status?: ProjectStatus;
    startDate?: string;
    endDate?: string;
    ownerId?: string;
  }): Promise<Project> {
    try {
      const result = await database.query<ProjectRow>(
        `INSERT INTO projects (workspace_id, name, description, status, start_date, end_date, owner_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
        [
          data.workspaceId,
          data.name,
          data.description || null,
          data.status || 'planning',
          data.startDate || null,
          data.endDate || null,
          data.ownerId || null,
        ]
      );

      return mapRowToProject(result.rows[0]);
    } catch (error) {
      logger.error({ data, error }, 'Error creating project');
      throw error;
    }
  },

  /**
   * Update a project
   */
  async update(
    id: string,
    data: {
      name?: string;
      description?: string;
      status?: ProjectStatus;
      startDate?: string;
      endDate?: string;
    }
  ): Promise<Project | null> {
    try {
      const updates: string[] = [];
      const values: (string | null)[] = [];
      let paramIndex = 1;

      if (data.name !== undefined) {
        updates.push(`name = $${paramIndex++}`);
        values.push(data.name);
      }

      if (data.description !== undefined) {
        updates.push(`description = $${paramIndex++}`);
        values.push(data.description);
      }

      if (data.status !== undefined) {
        updates.push(`status = $${paramIndex++}`);
        values.push(data.status);
      }

      if (data.startDate !== undefined) {
        updates.push(`start_date = $${paramIndex++}`);
        values.push(data.startDate || null);
      }

      if (data.endDate !== undefined) {
        updates.push(`end_date = $${paramIndex++}`);
        values.push(data.endDate || null);
      }

      if (updates.length === 0) {
        return this.findById(id);
      }

      values.push(id);

      const result = await database.query<ProjectRow>(
        `UPDATE projects SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
        values
      );

      if (result.rows.length === 0) {
        return null;
      }

      return mapRowToProject(result.rows[0]);
    } catch (error) {
      logger.error({ id, data, error }, 'Error updating project');
      throw error;
    }
  },

  /**
   * Delete a project
   */
  async delete(id: string): Promise<boolean> {
    try {
      const result = await database.query('DELETE FROM projects WHERE id = $1', [id]);
      return result.rowCount !== null && result.rowCount > 0;
    } catch (error) {
      logger.error({ id, error }, 'Error deleting project');
      throw error;
    }
  },

  /**
   * Check if user has access to project
   */
  async hasAccess(projectId: string, userId: string): Promise<boolean> {
    try {
      const result = await database.query(
        `SELECT 1 FROM projects p
         INNER JOIN workspace_members wm ON p.workspace_id = wm.workspace_id
         WHERE p.id = $1 AND wm.user_id = $2`,
        [projectId, userId]
      );

      return result.rows.length > 0;
    } catch (error) {
      logger.error({ projectId, userId, error }, 'Error checking project access');
      throw error;
    }
  },
};
