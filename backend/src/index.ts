import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { logger } from './utils/logger.js';
import { config } from './config/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import { requestLogger } from './middleware/requestLogger.js';
import { initializeSocket } from './socket/index.js';
import authRoutes from './routes/auth.js';
import areaRoutes from './routes/areas.js';
import workspaceRoutes from './routes/workspaces.js';
import projectRoutes from './routes/projects.js';
import phaseRoutes from './routes/phases.js';
import taskRoutes from './routes/tasks.js';
import activityRoutes from './routes/activities.js';
import commentRoutes from './routes/comments.js';
import dashboardRoutes from './routes/dashboard.js';
import notificationRoutes from './routes/notifications.js';

dotenv.config();

const app: Application = express();
const PORT = config.port || 3001;

// Security middleware
app.use(helmet());

// CORS configuration
app.use(cors({
  origin: config.corsOrigin,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Request parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use(requestLogger);

// Morgan logging (HTTP requests)
app.use(morgan('combined', {
  stream: {
    write: (message: string) => {
      logger.info(message.trim());
    },
  },
}));

// API routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/areas', areaRoutes);
app.use('/api/v1/workspaces', workspaceRoutes);
app.use('/api/v1/projects', projectRoutes);
app.use('/api/v1/phases', phaseRoutes);
app.use('/api/v1/tasks', taskRoutes);
app.use('/api/v1/activities', activityRoutes);
app.use('/api/v1', commentRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/notifications', notificationRoutes);

// Health check endpoint
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'projectflow-backend',
  });
});

// API documentation endpoint
app.get('/docs', (_req: Request, res: Response) => {
  res.status(200).json({
    title: 'ProjectFlow API',
    version: '1.0.0',
    description: 'Enterprise SaaS Project Management System API',
    endpoints: {
      health: 'GET /health',
      docs: 'GET /docs',
    },
  });
});

// Global error handler
app.use(errorHandler);

// Create HTTP server
const httpServer = createServer(app);

// Initialize Socket.io
const io = initializeSocket(httpServer);

// Set Socket.io in notification service
import { setSocketIO } from './services/notificationService.js';
setSocketIO(io);

// Make io accessible to routes
app.set('io', io);

// Start server
httpServer.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
  logger.info(`Environment: ${config.nodeEnv}`);
  logger.info(`CORS origin: ${config.corsOrigin}`);
});

export default app;
