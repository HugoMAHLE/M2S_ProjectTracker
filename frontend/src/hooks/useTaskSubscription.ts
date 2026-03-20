import { useEffect, useCallback } from 'react';
import { socketService } from '../services/socket';
import { useAuth } from './useAuth';

interface TaskEvent {
  taskId: string;
  userId: string;
  data?: Record<string, unknown>;
  timestamp: string;
}

interface UseTaskSubscriptionOptions {
  taskId: string;
  onTaskUpdated?: (data: TaskEvent) => void;
  onNewComment?: (data: TaskEvent & { commentId: string; content: string }) => void;
  onTaskAssigned?: (data: TaskEvent) => void;
  onTaskStatusChanged?: (data: TaskEvent) => void;
}

export function useTaskSubscription({
  taskId,
  onTaskUpdated,
  onNewComment,
  onTaskAssigned,
  onTaskStatusChanged,
}: UseTaskSubscriptionOptions): void {
  const { user } = useAuth();

  useEffect(() => {
    // Connect to socket if not already connected
    socketService.connect();

    // Authenticate with user ID
    if (user?.id) {
      socketService.authenticate(user.id);
    }

    // Join the task room
    if (taskId) {
      socketService.joinTask(taskId);
    }

    // Set up event listeners
    if (onTaskUpdated) {
      socketService.onTaskUpdated(onTaskUpdated);
    }

    if (onNewComment) {
      socketService.onNewComment(onNewComment);
    }

    if (onTaskAssigned) {
      socketService.onTaskAssigned(onTaskAssigned);
    }

    if (onTaskStatusChanged) {
      socketService.onTaskStatusChanged(onTaskStatusChanged);
    }

    // Cleanup on unmount
    return () => {
      if (taskId) {
        socketService.leaveTask(taskId);
      }
      // Remove listeners
      socketService.removeAllListeners();
    };
  }, [taskId, user?.id, onTaskUpdated, onNewComment, onTaskAssigned, onTaskStatusChanged]);
}
