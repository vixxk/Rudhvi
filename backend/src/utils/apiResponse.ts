import { Response } from 'express';

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  errors?: any;
  timestamp: string;
}

export const sendSuccess = <T>(
  res: Response,
  statusCode = 200,
  message = 'Success',
  data: T | null = null
): Response => {
  const payload: ApiResponse<T | null> = {
    success: true,
    message,
    data,
    timestamp: new Date().toISOString(),
  };
  return res.status(statusCode).json(payload);
};

export const sendError = (
  res: Response,
  statusCode = 500,
  message = 'Internal Server Error',
  errors: any = null
): Response => {
  const payload: ApiResponse = {
    success: false,
    message,
    timestamp: new Date().toISOString(),
  };

  if (errors !== null && errors !== undefined) {
    payload.errors = errors;
  }

  return res.status(statusCode).json(payload);
};
