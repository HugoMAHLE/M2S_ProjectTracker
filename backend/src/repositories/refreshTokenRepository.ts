import { database } from '../config/database.js';
import { RefreshToken } from '../models/User.js';
import { logger } from '../utils/logger.js';

/**
 * Database row type for RefreshToken
 */
interface RefreshTokenRow {
  id: string;
  user_id: string;
  token: string;
  expires_at: Date;
  created_at: Date;
}

/**
 * Convert database row to RefreshToken object
 */
function mapRowToRefreshToken(row: RefreshTokenRow): RefreshToken {
  return {
    id: row.id,
    userId: row.user_id,
    token: row.token,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
  };
}

/**
 * RefreshToken Repository
 * Handles all database operations for refresh tokens
 */
export const refreshTokenRepository = {
  /**
   * Find refresh token by token string
   */
  async findByToken(token: string): Promise<RefreshToken | null> {
    try {
      const result = await database.query<RefreshTokenRow>(
        'SELECT * FROM refresh_tokens WHERE token = $1',
        [token]
      );
      if (result.rows.length === 0) {
        return null;
      }
      return mapRowToRefreshToken(result.rows[0]);
    } catch (error) {
      logger.error({ error }, 'Error finding refresh token');
      throw error;
    }
  },

  /**
   * Find all refresh tokens for a user
   */
  async findByUserId(userId: string): Promise<RefreshToken[]> {
    try {
      const result = await database.query<RefreshTokenRow>(
        'SELECT * FROM refresh_tokens WHERE user_id = $1 ORDER BY created_at DESC',
        [userId]
      );
      return result.rows.map(mapRowToRefreshToken);
    } catch (error) {
      logger.error({ userId, error }, 'Error finding refresh tokens by user id');
      throw error;
    }
  },

  /**
   * Create a new refresh token
   */
  async create(refreshToken: Omit<RefreshToken, 'id' | 'createdAt'>): Promise<RefreshToken> {
    try {
      const result = await database.query<RefreshTokenRow>(
        `INSERT INTO refresh_tokens (user_id, token, expires_at)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [
          refreshToken.userId,
          refreshToken.token,
          refreshToken.expiresAt,
        ]
      );
      return mapRowToRefreshToken(result.rows[0]);
    } catch (error) {
      logger.error({ userId: refreshToken.userId, error }, 'Error creating refresh token');
      throw error;
    }
  },

  /**
   * Delete refresh token by token string
   */
  async deleteByToken(token: string): Promise<boolean> {
    try {
      const result = await database.query(
        'DELETE FROM refresh_tokens WHERE token = $1',
        [token]
      );
      return (result.rowCount ?? 0) > 0;
    } catch (error) {
      logger.error({ error }, 'Error deleting refresh token');
      throw error;
    }
  },

  /**
   * Delete all refresh tokens for a user
   */
  async deleteByUserId(userId: string): Promise<number> {
    try {
      const result = await database.query(
        'DELETE FROM refresh_tokens WHERE user_id = $1',
        [userId]
      );
      return result.rowCount ?? 0;
    } catch (error) {
      logger.error({ userId, error }, 'Error deleting refresh tokens for user');
      throw error;
    }
  },

  /**
   * Delete expired refresh tokens
   */
  async deleteExpired(): Promise<number> {
    try {
      const result = await database.query(
        'DELETE FROM refresh_tokens WHERE expires_at < NOW()'
      );
      return result.rowCount ?? 0;
    } catch (error) {
      logger.error({ error }, 'Error deleting expired refresh tokens');
      throw error;
    }
  },

  /**
   * Delete refresh tokens that have expired (should be called periodically)
   */
  async cleanExpired(): Promise<void> {
    try {
      await database.query(
        'DELETE FROM refresh_tokens WHERE expires_at < NOW()'
      );
    } catch (error) {
      logger.error({ error }, 'Error cleaning expired refresh tokens');
      throw error;
    }
  },
};

