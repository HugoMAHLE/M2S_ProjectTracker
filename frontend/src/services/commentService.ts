import api from './api';
import type { Comment, CreateCommentRequest, UpdateCommentRequest } from '../types/comment';

/**
 * Comment Service
 * Handles all comment API calls
 */
export const commentService = {
  /**
   * Get all comments for a task
   */
  async getByTaskId(taskId: string): Promise<Comment[]> {
    const response = await api.get<{ data: Comment[] }>(`/tasks/${taskId}/comments`);
    return response.data.data;
  },

  /**
   * Create a new comment
   */
  async create(taskId: string, data: CreateCommentRequest): Promise<Comment> {
    const response = await api.post<{ data: Comment }>(`/tasks/${taskId}/comments`, data);
    return response.data.data;
  },

  /**
   * Update a comment
   */
  async update(commentId: string, data: UpdateCommentRequest): Promise<Comment> {
    const response = await api.patch<{ data: Comment }>(`/comments/${commentId}`, data);
    return response.data.data;
  },

  /**
   * Delete a comment
   */
  async delete(commentId: string): Promise<void> {
    await api.delete(`/comments/${commentId}`);
  },
};
