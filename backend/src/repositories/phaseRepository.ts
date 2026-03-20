import { database } from '../config/database.js';
import { Phase, PhaseListOptions } from '../models/Phase.js';
import { logger } from '../utils/logger.js';

/**
 * Database row type for Phase
 */
interface PhaseRow {
  id: string;
  project_id: string;
  name: string;
  description: string | null;
  order: number;
  start_date: Date | null;
  end_date: Date | null;
  created_at: Date;
  updated_at: Date;
}

/**
 * Convert database row to Phase object
 */
function mapRowToPhase(row: PhaseRow): Phase {
  return {
    id: row.id,
    projectId: row.project_id,
    name: row.name,
    description: row.description,
    order: row.order,
    startDate: row.start_date,
    endDate: row.end_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Phase Repository
 * Handles all database operations for phases
 */
export const phaseRepository = {
  /**
   * Find all phases with pagination and filters
   */
  async findAll(options: PhaseListOptions = {}): Promise<{ phases: Phase[]; total: number }> {
    try {
      const { projectId, page = 1, limit = 20, sortBy = 'order', sortOrder = 'asc' } = options;
      const offset = (page - 1) * limit;

      const conditions: string[] = [];
      const values: (string | number)[] = [];
      let paramIndex = 1;

      if (projectId) {
        conditions.push(`project_id = $${paramIndex++}`);
        values.push(projectId);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      // Quote 'order' since it's a reserved keyword in PostgreSQL
      const orderColumn = sortBy === 'order' ? '"order"' : sortBy;
      const orderDirection = sortOrder.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

      const [countResult, dataResult] = await Promise.all([
        database.query<{ count: string }>(`SELECT COUNT(*) as count FROM phases ${whereClause}`, values),
        database.query<PhaseRow>(
          `SELECT * FROM phases ${whereClause} ORDER BY ${orderColumn} ${orderDirection} LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
          [...values, limit, offset]
        ),
      ]);

      const total = parseInt(countResult.rows[0].count, 10);
      const phases = dataResult.rows.map(mapRowToPhase);

      return { phases, total };
    } catch (error) {
      logger.error({ options, error }, 'Error finding all phases');
      throw error;
    }
  },

  /**
   * Find phase by ID
   */
  async findById(id: string): Promise<Phase | null> {
    try {
      const result = await database.query<PhaseRow>('SELECT * FROM phases WHERE id = $1', [id]);

      if (result.rows.length === 0) {
        return null;
      }

      return mapRowToPhase(result.rows[0]);
    } catch (error) {
      logger.error({ id, error }, 'Error finding phase by ID');
      throw error;
    }
  },

  /**
   * Find phases by project ID
   */
  async findByProjectId(
    projectId: string,
    page = 1,
    limit = 20
  ): Promise<{ phases: Phase[]; total: number }> {
    return this.findAll({ projectId, page, limit });
  },

  /**
   * Create a new phase
   */
  async create(data: {
    projectId: string;
    name: string;
    description?: string;
    order?: number;
    startDate?: string;
    endDate?: string;
  }): Promise<Phase> {
    try {
      // If no order provided, get the next order number
      let order = data.order;
      if (order === undefined) {
        const maxOrderResult = await database.query<{ max_order: number | null }>(
          'SELECT MAX("order") as max_order FROM phases WHERE project_id = $1',
          [data.projectId]
        );
        order = (maxOrderResult.rows[0].max_order || 0) + 1;
      }

      const result = await database.query<PhaseRow>(
        `INSERT INTO phases (project_id, name, description, "order", start_date, end_date)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [
          data.projectId,
          data.name,
          data.description || null,
          order,
          data.startDate || null,
          data.endDate || null,
        ]
      );

      return mapRowToPhase(result.rows[0]);
    } catch (error) {
      logger.error({ data, error }, 'Error creating phase');
      throw error;
    }
  },

  /**
   * Update a phase
   */
  async update(
    id: string,
    data: {
      name?: string;
      description?: string;
      order?: number;
      startDate?: string;
      endDate?: string;
    }
  ): Promise<Phase | null> {
    try {
      const updates: string[] = [];
      const values: (string | number | null)[] = [];
      let paramIndex = 1;

      if (data.name !== undefined) {
        updates.push(`name = $${paramIndex++}`);
        values.push(data.name);
      }

      if (data.description !== undefined) {
        updates.push(`description = $${paramIndex++}`);
        values.push(data.description);
      }

      if (data.order !== undefined) {
        updates.push(`"order" = $${paramIndex++}`);
        values.push(data.order);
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

      const result = await database.query<PhaseRow>(
        `UPDATE phases SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
        values
      );

      if (result.rows.length === 0) {
        return null;
      }

      return mapRowToPhase(result.rows[0]);
    } catch (error) {
      logger.error({ id, data, error }, 'Error updating phase');
      throw error;
    }
  },

  /**
   * Delete a phase
   */
  async delete(id: string): Promise<boolean> {
    try {
      const result = await database.query('DELETE FROM phases WHERE id = $1', [id]);
      return result.rowCount !== null && result.rowCount > 0;
    } catch (error) {
      logger.error({ id, error }, 'Error deleting phase');
      throw error;
    }
  },

  /**
   * Check if user has access to phase
   */
  async hasAccess(phaseId: string, userId: string): Promise<boolean> {
    try {
      const result = await database.query(
        `SELECT 1 FROM phases p
         INNER JOIN projects pr ON p.project_id = pr.id
         INNER JOIN workspace_members wm ON pr.workspace_id = wm.workspace_id
         WHERE p.id = $1 AND wm.user_id = $2`,
        [phaseId, userId]
      );

      return result.rows.length > 0;
    } catch (error) {
      logger.error({ phaseId, userId, error }, 'Error checking phase access');
      throw error;
    }
  },
};
