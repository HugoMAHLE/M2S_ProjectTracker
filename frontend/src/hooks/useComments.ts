import { useState, useEffect, useCallback } from 'react';
import { commentService } from '../services/commentService';
import type { Comment, CreateCommentRequest } from '../types/comment';

interface UseCommentsOptions {
  taskId: string;
  autoFetch?: boolean;
}

interface UseCommentsReturn {
  comments: Comment[];
  isLoading: boolean;
  error: string | null;
  fetchComments: () => Promise<void>;
  addComment: (data: CreateCommentRequest) => Promise<Comment>;
  updateComment: (commentId: string, content: string) => Promise<Comment>;
  deleteComment: (commentId: string) => Promise<void>;
}

export function useComments({ taskId, autoFetch = true }: UseCommentsOptions): UseCommentsReturn {
  const [comments, setComments] = useState<Comment[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchComments = useCallback(async () => {
    if (!taskId) return;
    
    setIsLoading(true);
    setError(null);
    try {
      const data = await commentService.getByTaskId(taskId);
      setComments(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch comments';
      setError(message);
      console.error('Error fetching comments:', err);
    } finally {
      setIsLoading(false);
    }
  }, [taskId]);

  const addComment = useCallback(async (data: CreateCommentRequest): Promise<Comment> => {
    setError(null);
    try {
      const newComment = await commentService.create(taskId, data);
      setComments((prev) => [...prev, newComment]);
      return newComment;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to add comment';
      setError(message);
      throw err;
    }
  }, [taskId]);

  const updateComment = useCallback(async (commentId: string, content: string): Promise<Comment> => {
    setError(null);
    try {
      const updated = await commentService.update(commentId, { content });
      setComments((prev) =>
        prev.map((c) => (c.id === commentId ? updated : c))
      );
      return updated;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update comment';
      setError(message);
      throw err;
    }
  }, []);

  const deleteComment = useCallback(async (commentId: string): Promise<void> => {
    setError(null);
    try {
      await commentService.delete(commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to delete comment';
      setError(message);
      throw err;
    }
  }, []);

  useEffect(() => {
    if (autoFetch && taskId) {
      fetchComments();
    }
  }, [autoFetch, taskId, fetchComments]);

  return {
    comments,
    isLoading,
    error,
    fetchComments,
    addComment,
    updateComment,
    deleteComment,
  };
}
