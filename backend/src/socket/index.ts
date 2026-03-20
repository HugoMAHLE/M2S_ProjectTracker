import { Server as SocketIOServer } from 'socket.io';
import { Server as HTTPServer } from 'http';
import { logger } from '../utils/logger.js';

/**
 * Socket.io event types
 */
export interface TaskEvent {
  taskId: string;
  userId: string;
  data?: Record<string, unknown>;
  timestamp: string;
}

export interface CommentEvent extends TaskEvent {
  commentId: string;
  content: string;
}

/**
 * Initialize Socket.io server
 */
export function initializeSocket(httpServer: HTTPServer): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Track connected users
  const connectedUsers = new Map<string, string>();

  io.on('connection', (socket) => {
    logger.info('Client connected', { socketId: socket.id });

    // Handle user authentication
    socket.on('authenticate', (userId: string) => {
      connectedUsers.set(socket.id, userId);
      socket.join(`user:${userId}`);
      logger.info('User authenticated via socket', { socketId: socket.id, userId });
    });

    // Join a task room to receive updates
    socket.on('joinTask', (taskId: string) => {
      socket.join(`task:${taskId}`);
      logger.info('User joined task room', { socketId: socket.id, taskId });
    });

    // Leave a task room
    socket.on('leaveTask', (taskId: string) => {
      socket.leave(`task:${taskId}`);
      logger.info('User left task room', { socketId: socket.id, taskId });
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      connectedUsers.delete(socket.id);
      logger.info('Client disconnected', { socketId: socket.id });
    });

    // Handle errors
    socket.on('error', (error) => {
      logger.error('Socket error', { socketId: socket.id, error });
    });
  });

  return io;
}

/**
 * Emit task update event to all subscribers
 */
export function emitTaskUpdate(io: SocketIOServer, taskId: string, data: TaskEvent): void {
  io.to(`task:${taskId}`).emit('task:updated', data);
  logger.info('Emitted task:updated event', { taskId });
}

/**
 * Emit new comment event to all subscribers
 */
export function emitNewComment(io: SocketIOServer, taskId: string, data: CommentEvent): void {
  io.to(`task:${taskId}`).emit('task:comment', data);
  logger.info('Emitted task:comment event', { taskId, commentId: data.commentId });
}

/**
 * Emit task assigned event
 */
export function emitTaskAssigned(io: SocketIOServer, taskId: string, data: TaskEvent): void {
  io.to(`task:${taskId}`).emit('task:assigned', data);
  logger.info('Emitted task:assigned event', { taskId });
}

/**
 * Emit task status changed event
 */
export function emitTaskStatusChanged(io: SocketIOServer, taskId: string, data: TaskEvent): void {
  io.to(`task:${taskId}`).emit('task:status_changed', data);
  logger.info('Emitted task:status_changed event', { taskId });
}

/**
 * Send notification to a specific user
 */
export function notifyUser(io: SocketIOServer, userId: string, event: string, data: unknown): void {
  io.to(`user:${userId}`).emit(event, data);
  logger.info('Sent notification to user', { userId, event });
}
