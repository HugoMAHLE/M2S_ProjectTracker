import { database } from '../config/database.js';
import { Area, AreaResponse, toAreaResponse } from '../models/Area.js';
import { logger } from '../utils/logger.js';

/**
 * Database row type for Area
 */
interface AreaRow {
  id: string;
  name: string;
  description: string | null;
  created_at: Date;
  updated_at: Date;
}

/**
 * Convert database row to Area object
 */
function mapRowToArea(row: AreaRow): Area {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Area Repository
 * Handles all database operations for areas
 */
export const areaRepository = {
  /**
   * Find all areas with pagination
   */
  async findAll(page = 1, limit = 20): Promise<{ areas: Area[]; total: number }> {
    try {
      const offset = (page - 1) * limit;

      const [countResult, dataResult] = await Promise.all([
        database.query<{ count: string }>('SELECT COUNT(*) as count FROM areas'),
        database.query<AreaRow>('SELECT * FROM areas ORDER BY name LIMIT $1 OFFSET $2', [
          limit,
          offset,
        ]),
      ]);

      const total = parseInt(countResult.rows[0].count, 10);
      const areas = dataResult.rows.map(mapRowToArea);

      return { areas, total };
    } catch (error) {
      logger.error({ error, page, limit }, 'Error finding all areas');
      throw error;
    }
  },

  /**
   * Find area by ID
   */
  async findById(id: string): Promise<Area | null> {
    try {
      const result = await database.query<AreaRow>('SELECT * FROM areas WHERE id = $1', [id]);

      if (result.rows.length === 0) {
        return null;
      }

      return mapRowToArea(result.rows[0]);
    } catch (error) {
      logger.error({ id, error }, 'Error finding area by ID');
      throw error;
    }
  },

  /**
   * Find area by name
   */
  async findByName(name: string): Promise<Area | null> {
    try {
      const result = await database.query<AreaRow>('SELECT * FROM areas WHERE name = $1', [name]);

      if (result.rows.length === 0) {
        return null;
      }

      return mapRowToArea(result.rows[0]);
    } catch (error) {
      logger.error({ name, error }, 'Error finding area by name');
      throw error;
    }
  },

  /**
   * Create a new area
   */
  async create(data: { name: string; description?: string }): Promise<Area> {
    try {
      const result = await database.query<AreaRow>(
        'INSERT INTO areas (name, description) VALUES ($1, $2) RETURNING *',
        [data.name, data.description || null]
      );

      return mapRowToArea(result.rows[0]);
    } catch (error) {
      logger.error({ data, error }, 'Error creating area');
      throw error;
    }
  },

  /**
   * Update an area
   */
  async update(
    id: string,
    data: { name?: string; description?: string }
  ): Promise<Area | null> {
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

      if (updates.length === 0) {
        return this.findById(id);
      }

      values.push(id);

      const result = await database.query<AreaRow>(
        `UPDATE areas SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
        values
      );

      if (result.rows.length === 0) {
        return null;
      }

      return mapRowToArea(result.rows[0]);
    } catch (error) {
      logger.error({ id, data, error }, 'Error updating area');
      throw error;
    }
  },

  /**
   * Delete an area
   */
  async delete(id: string): Promise<boolean> {
    try {
      const result = await database.query('DELETE FROM areas WHERE id = $1', [id]);
      return result.rowCount !== null && result.rowCount > 0;
    } catch (error) {
      logger.error({ id, error }, 'Error deleting area');
      throw error;
    }
  },
};

