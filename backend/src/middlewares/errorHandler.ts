import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/apiResponse';
import { env } from '../config/env';

export const errorHandler = (
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
): Response => {
  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || 'Internal Server Error';

  console.error('❌ Error caught by global handler:', err);

  const errors = env.NODE_ENV === 'development' ? err.stack : undefined;
  return sendError(res, statusCode, message, errors);
};
