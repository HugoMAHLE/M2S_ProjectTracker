import { commentRepository } from '../repositories/commentRepository.js';
import { activityLogRepository } from '../repositories/activityLogRepository.js';
import { taskRepository } from '../repositories/taskRepository.js';
import { userRepository } from '../repositories/userRepository.js';
import { notificationService } from './notificationService.js';
import { Comment, CommentResponse, CreateCommentRequest, UpdateCommentRequest } from '../models/Comment.js';
import { logger } from '../utils/logger.js';

/**
 * Custom error class for comment operations
 */
export class CommentError extends Error {
  constructor(
    message: string,
    public code: string,
    public httpStatus: number = 500
  ) {
    super(message);
    this.name = 'CommentError';
  }
}

/**
 * Comment Service
 * Business logic for comment operations
 */
export const commentService = {
  /**
   * Get all comments for a task
   */
  async getByTaskId(taskId: string): Promise<CommentResponse[]> {
    const comments = await commentRepository.findByTaskId(taskId);
    return comments.map((comment) => ({
      id: comment.id,
      taskId: comment.taskId,
      userId: comment.userId,
      content: comment.content,
      createdAt: comment.createdAt.toISOString(),
      updatedAt: comment.updatedAt.toISOString(),
      user: comment.userId && comment.userName
        ? {
            id: comment.userId,
            userName: comment.userName,
            displayName: comment.displayName ?? null,
            avatarUrl: comment.avatarUrl ?? null,
          }
        : undefined,
    }));
  },

  /**
   * Get a comment by ID
   */
  async getById(id: string): Promise<CommentResponse | null> {
    const comment = await commentRepository.findById(id);
    if (!comment) {
      return null;
    }
    return toCommentResponse(comment);
  },

  /**
   * Create a new comment
   */
  async create(taskId: string, userId: string, request: CreateCommentRequest): Promise<CommentResponse> {
    const comment = await commentRepository.create(taskId, userId, request.content);
    
    // Log activity
    await activityLogRepository.create('task', taskId, userId, 'commented', undefined, {
      content: request.content,
    });
    
    // Send notifications
    await this.sendCommentNotifications(taskId, userId, request.content);
    
    logger.info('Comment created', { commentId: comment.id, taskId, userId });
    return toCommentResponse(comment);
  },

  /**
   * Send notifications for new comment
   */
  async sendCommentNotifications(taskId: string, commenterUserId: string, content: string): Promise<void> {
    try {
      // Get the task to find the assigned user
      const task = await taskRepository.findById(taskId);
      if (!task) return;

      // Get commenter info
      const commenter = await userRepository.findById(commenterUserId);
      if (!commenter) return;

      const commenterName = `${commenter.firstName} ${commenter.lastName}`;

      // Parse mentions from content
      const mentions = this.parseMentions(content);

      // For now, notify task assignee (if not the commenter)
      // Note: Full @username mention support would require adding a username field to users
      if (task.assignedTo && task.assignedTo !== commenterUserId) {
        await notificationService.notifyNewComment(
          task.assignedTo,
          taskId,
          task.title,
          commenterName
        );
      }

      // Also notify the task creator if different from commenter
      if (task.createdBy && task.createdBy !== commenterUserId && task.createdBy !== task.assignedTo) {
        await notificationService.notifyNewComment(
          task.createdBy,
          taskId,
          task.title,
          commenterName
        );
      }
    } catch (error) {
      // Don't fail the comment creation if notifications fail
      logger.error({ taskId, commenterUserId, error }, 'Error sending comment notifications');
    }
  },

  /**
   * Parse mentions from content
   */
  parseMentions(content: string): string[] {
    const mentionRegex = /@(\w+)/g;
    const mentions: string[] = [];
    let match;

    while ((match = mentionRegex.exec(content)) !== null) {
      mentions.push(match[1]);
    }

    return [...new Set(mentions)];
  },

  /**
   * Update a comment
   */
  async update(id: string, userId: string, request: UpdateCommentRequest): Promise<CommentResponse> {
    // Check if user owns the comment
    const isOwner = await commentRepository.isOwner(id, userId);
    if (!isOwner) {
      throw new CommentError('You can only edit your own comments', 'FORBIDDEN', 403);
    }

    const comment = await commentRepository.update(id, request.content);
    if (!comment) {
      throw new CommentError('Comment not found', 'NOT_FOUND', 404);
    }

    logger.info('Comment updated', { commentId: id, userId });
    return toCommentResponse(comment);
  },

  /**
   * Delete a comment
   */
  async delete(id: string, userId: string): Promise<void> {
    // Check if user owns the comment
    const isOwner = await commentRepository.isOwner(id, userId);
    if (!isOwner) {
      throw new CommentError('You can only delete your own comments', 'FORBIDDEN', 403);
    }

    const deleted = await commentRepository.delete(id);
    if (!deleted) {
      throw new CommentError('Comment not found', 'NOT_FOUND', 404);
    }

    logger.info('Comment deleted', { commentId: id, userId });
  },
};

/**
 * Convert Comment to CommentResponse
 */
function toCommentResponse(comment: Comment): CommentResponse {
  return {
    id: comment.id,
    taskId: comment.taskId,
    userId: comment.userId,
    content: comment.content,
    createdAt: comment.createdAt.toISOString(),
    updatedAt: comment.updatedAt.toISOString(),
  };
}
