import { Request, Response, NextFunction } from 'express';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';

export interface AppError extends Error {
  statusCode?: number;
  code?: string;
  isOperational?: boolean;
  details?: unknown;
}

export const errorHandler = (
  err: AppError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  const statusCode = err.statusCode || 500;
  const code = err.code || 'internal_error';
  const message = err.message || 'Internal server error';

  logger.error({
    statusCode,
    code,
    message,
    stack: err.stack,
    path: _req.path,
    method: _req.method,
  });

  const errorResponse: Record<string, unknown> = {
    error: {
      code,
      message: config.nodeEnv === 'production' && !err.isOperational
        ? 'An unexpected error occurred'
        : message,
      httpStatus: statusCode,
    },
  };

  if (config.nodeEnv === 'development' && err.stack) {
    (errorResponse.error as Record<string, unknown>).stack = err.stack;
  }

  res.status(statusCode).json(errorResponse);
};

export const createError = (
  statusCode: number,
  code: string,
  message: string,
  isOperational = true
): AppError => {
  const error: AppError = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  error.isOperational = isOperational;
  return error;
};
