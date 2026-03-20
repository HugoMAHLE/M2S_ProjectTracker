import { database } from '../config/database.js';
import { User, UserResponse, UserRole } from '../models/User.js';
import { logger } from '../utils/logger.js';

/**
 * Database row type for User
 */
interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  first_name: string;
  last_name: string;
  role: UserRole;
  area_id: string | null;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

/**
 * Convert database row to User object
 */
function mapRowToUser(row: UserRow): User {
  return {
    id: row.id,
    email: row.email,
    passwordHash: row.password_hash,
    firstName: row.first_name,
    lastName: row.last_name,
    role: row.role,
    areaId: row.area_id,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Convert User to UserResponse (without password)
 */
export function toUserResponse(user: User): UserResponse {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
    areaId: user.areaId,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

/**
 * User Repository
 * Handles all database operations for users
 */
export const userRepository = {
  /**
   * Find user by email
   */
  async findByEmail(email: string): Promise<User | null> {
    try {
      const result = await database.query<UserRow>(
        'SELECT * FROM users WHERE email = $1',
        [email]
      );
      if (result.rows.length === 0) {
        return null;
      }
      return mapRowToUser(result.rows[0]);
    } catch (error) {
      logger.error({ email, error }, 'Error finding user by email');
      throw error;
    }
  },

  /**
   * Find user by ID
   */
  async findById(id: string): Promise<User | null> {
    try {
      const result = await database.query<UserRow>(
        'SELECT * FROM users WHERE id = $1',
        [id]
      );
      if (result.rows.length === 0) {
        return null;
      }
      return mapRowToUser(result.rows[0]);
    } catch (error) {
      logger.error({ id, error }, 'Error finding user by id');
      throw error;
    }
  },

  /**
   * Create a new user
   */
  async create(user: Omit<User, 'id' | 'createdAt' | 'updatedAt'>): Promise<User> {
    try {
      const result = await database.query<UserRow>(
        `INSERT INTO users (email, password_hash, first_name, last_name, role, area_id, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [
          user.email,
          user.passwordHash,
          user.firstName,
          user.lastName,
          user.role,
          user.areaId,
          user.isActive,
        ]
      );
      return mapRowToUser(result.rows[0]);
    } catch (error) {
      logger.error({ email: user.email, error }, 'Error creating user');
      throw error;
    }
  },

  /**
   * Update user
   */
  async update(id: string, updates: Partial<Omit<User, 'id' | 'createdAt' | 'updatedAt'>>): Promise<User | null> {
    try {
      const fields: string[] = [];
      const values: unknown[] = [];
      let paramIndex = 1;

      if (updates.email !== undefined) {
        fields.push(`email = $${paramIndex++}`);
        values.push(updates.email);
      }
      if (updates.passwordHash !== undefined) {
        fields.push(`password_hash = $${paramIndex++}`);
        values.push(updates.passwordHash);
      }
      if (updates.firstName !== undefined) {
        fields.push(`first_name = $${paramIndex++}`);
        values.push(updates.firstName);
      }
      if (updates.lastName !== undefined) {
        fields.push(`last_name = $${paramIndex++}`);
        values.push(updates.lastName);
      }
      if (updates.role !== undefined) {
        fields.push(`role = $${paramIndex++}`);
        values.push(updates.role);
      }
      if (updates.areaId !== undefined) {
        fields.push(`area_id = $${paramIndex++}`);
        values.push(updates.areaId);
      }
      if (updates.isActive !== undefined) {
        fields.push(`is_active = $${paramIndex++}`);
        values.push(updates.isActive);
      }

      if (fields.length === 0) {
        return this.findById(id);
      }

      fields.push(`updated_at = NOW()`);
      values.push(id);

      const result = await database.query<UserRow>(
        `UPDATE users SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
        values
      );

      if (result.rows.length === 0) {
        return null;
      }
      return mapRowToUser(result.rows[0]);
    } catch (error) {
      logger.error({ id, error }, 'Error updating user');
      throw error;
    }
  },

  /**
   * Check if email exists
   */
  async emailExists(email: string): Promise<boolean> {
    try {
      const result = await database.query(
        'SELECT 1 FROM users WHERE email = $1',
        [email]
      );
      return result.rows.length > 0;
    } catch (error) {
      logger.error({ email, error }, 'Error checking email existence');
      throw error;
    }
  },
};

