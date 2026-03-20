import { database } from '../config/database.js';
import { Comment, CommentWithUser } from '../models/Comment.js';
import { logger } from '../utils/logger.js';

/**
 * Database row type for Comment
 */
interface CommentRow {
  id: string;
  task_id: string;
  user_id: string | null;
  content: string;
  created_at: Date;
  updated_at: Date;
}

/**
 * Database row type for Comment with User info
 */
interface CommentWithUserRow extends CommentRow {
  user_name: string | null;
  display_name: string | null;
  avatar_url: string | null;
}

/**
 * Convert database row to Comment object
 */
function mapRowToComment(row: CommentRow): Comment {
  return {
    id: row.id,
    taskId: row.task_id,
    userId: row.user_id,
    content: row.content,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Convert database row to Comment with User object
 */
function mapRowToCommentWithUser(row: CommentWithUserRow): CommentWithUser {
  return {
    id: row.id,
    taskId: row.task_id,
    userId: row.user_id,
    content: row.content,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    userName: row.user_name,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
  };
}

/**
 * Comment Repository
 * Handles all database operations for comments
 */
export const commentRepository = {
  /**
   * Find all comments for a task
   */
  async findByTaskId(taskId: string): Promise<CommentWithUser[]> {
    try {
      const result = await database.query<CommentWithUserRow>(
        `SELECT c.*, u.user_name, u.display_name, u.avatar_url
         FROM comments c
         LEFT JOIN users u ON c.user_id = u.id
         WHERE c.task_id = $1
         ORDER BY c.created_at ASC`,
        [taskId]
      );
      return result.rows.map(mapRowToCommentWithUser);
    } catch (error) {
      logger.error('Error finding comments by taskId', { taskId, error });
      throw error;
    }
  },

  /**
   * Find a single comment by ID
   */
  async findById(id: string): Promise<Comment | null> {
    try {
      const result = await database.query<CommentRow>(
        'SELECT * FROM comments WHERE id = $1',
        [id]
      );
      if (result.rows.length === 0) {
        return null;
      }
      return mapRowToComment(result.rows[0]);
    } catch (error) {
      logger.error('Error finding comment by id', { id, error });
      throw error;
    }
  },

  /**
   * Create a new comment
   */
  async create(taskId: string, userId: string, content: string): Promise<Comment> {
    try {
      const result = await database.query<CommentRow>(
        `INSERT INTO comments (task_id, user_id, content)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [taskId, userId, content]
      );
      return mapRowToComment(result.rows[0]);
    } catch (error) {
      logger.error('Error creating comment', { taskId, userId, error });
      throw error;
    }
  },

  /**
   * Update a comment
   */
  async update(id: string, content: string): Promise<Comment | null> {
    try {
      const result = await database.query<CommentRow>(
        `UPDATE comments 
         SET content = $1, updated_at = NOW()
         WHERE id = $2
         RETURNING *`,
        [content, id]
      );
      if (result.rows.length === 0) {
        return null;
      }
      return mapRowToComment(result.rows[0]);
    } catch (error) {
      logger.error('Error updating comment', { id, error });
      throw error;
    }
  },

  /**
   * Delete a comment
   */
  async delete(id: string): Promise<boolean> {
    try {
      const result = await database.query(
        'DELETE FROM comments WHERE id = $1',
        [id]
      );
      return (result.rowCount ?? 0) > 0;
    } catch (error) {
      logger.error('Error deleting comment', { id, error });
      throw error;
    }
  },

  /**
   * Check if user owns the comment
   */
  async isOwner(commentId: string, userId: string): Promise<boolean> {
    try {
      const result = await database.query(
        'SELECT 1 FROM comments WHERE id = $1 AND user_id = $2',
        [commentId, userId]
      );
      return result.rows.length > 0;
    } catch (error) {
      logger.error('Error checking comment ownership', { commentId, userId, error });
      throw error;
    }
  },
};

