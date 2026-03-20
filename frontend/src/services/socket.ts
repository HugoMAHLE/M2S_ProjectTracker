import { io, Socket } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:3001';

interface TaskEvent {
  taskId: string;
  userId: string;
  data?: Record<string, unknown>;
  timestamp: string;
}

interface CommentEvent extends TaskEvent {
  commentId: string;
  content: string;
}

class SocketService {
  private socket: Socket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  /**
   * Initialize and connect to socket server
   */
  connect(): Socket {
    if (this.socket?.connected) {
      return this.socket;
    }

    this.socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: this.maxReconnectAttempts,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    this.socket.on('connect', () => {
      console.log('Socket connected:', this.socket?.id);
      this.reconnectAttempts = 0;
    });

    this.socket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      this.reconnectAttempts++;
    });

    return this.socket;
  }

  /**
   * Get the socket instance
   */
  getSocket(): Socket | null {
    return this.socket;
  }

  /**
   * Disconnect from socket server
   */
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  /**
   * Authenticate user with socket
   */
  authenticate(userId: string): void {
    if (this.socket?.connected) {
      this.socket.emit('authenticate', userId);
    }
  }

  /**
   * Join a task room
   */
  joinTask(taskId: string): void {
    if (this.socket?.connected) {
      this.socket.emit('joinTask', taskId);
    }
  }

  /**
   * Leave a task room
   */
  leaveTask(taskId: string): void {
    if (this.socket?.connected) {
      this.socket.emit('leaveTask', taskId);
    }
  }

  /**
   * Subscribe to task updates
   */
  onTaskUpdated(callback: (data: TaskEvent) => void): void {
    this.socket?.on('task:updated', callback);
  }

  /**
   * Subscribe to new comments
   */
  onNewComment(callback: (data: CommentEvent) => void): void {
    this.socket?.on('task:comment', callback);
  }

  /**
   * Subscribe to task assignment
   */
  onTaskAssigned(callback: (data: TaskEvent) => void): void {
    this.socket?.on('task:assigned', callback);
  }

  /**
   * Subscribe to task status changes
   */
  onTaskStatusChanged(callback: (data: TaskEvent) => void): void {
    this.socket?.on('task:status_changed', callback);
  }

  /**
   * Subscribe to new notifications
   */
  onNotification(callback: (data: unknown) => void): void {
    this.socket?.on('notification:new', callback);
  }

  /**
   * Unsubscribe from notifications
   */
  offNotification(callback: (data: unknown) => void): void {
    this.socket?.off('notification:new', callback);
  }

  /**
   * Remove all listeners
   */
  removeAllListeners(): void {
    this.socket?.removeAllListeners();
  }
}

export const socketService = new SocketService();
