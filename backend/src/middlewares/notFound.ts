import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/apiResponse';

export const notFoundHandler = (req: Request, res: Response, _next: NextFunction): Response => {
  return sendError(res, 404, `Cannot ${req.method} ${req.originalUrl}`);
};
