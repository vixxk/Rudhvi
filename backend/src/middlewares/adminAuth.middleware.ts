import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { env } from '../config/env';
import { sendError } from '../utils/apiResponse';

export interface AdminUserPayload {
  email: string;
  role: 'super_admin';
  name: string;
  timestamp: number;
}

export function generateAdminToken(): string {
  const payload: AdminUserPayload = {
    email: env.ADMIN_EMAIL,
    role: 'super_admin',
    name: 'Rudhvi Super Administrator',
    timestamp: Date.now(),
  };
  const payloadBase64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', env.ADMIN_SECRET_KEY)
    .update(payloadBase64)
    .digest('base64url');
  return `rudhvi_admin_${payloadBase64}.${signature}`;
}

export function verifyAdminToken(token: string): AdminUserPayload | null {
  if (!token || !token.startsWith('rudhvi_admin_')) return null;
  const raw = token.replace('rudhvi_admin_', '');
  const [payloadBase64, signature] = raw.split('.');
  if (!payloadBase64 || !signature) return null;

  const expectedSignature = crypto
    .createHmac('sha256', env.ADMIN_SECRET_KEY)
    .update(payloadBase64)
    .digest('base64url');

  if (signature !== expectedSignature) return null;

  try {
    const payload: AdminUserPayload = JSON.parse(
      Buffer.from(payloadBase64, 'base64url').toString('utf-8')
    );
    if (payload.email.toLowerCase() !== env.ADMIN_EMAIL.toLowerCase()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  // Allow preflight CORS requests to pass freely
  if (req.method === 'OPTIONS') {
    next();
    return;
  }

  const authHeader = req.headers.authorization;
  if (!authHeader) {
    sendError(res, 401, 'Unauthorized: Admin authentication token required');
    return;
  }

  const parts = authHeader.split(' ');
  const token = parts.length === 2 ? parts[1] : authHeader;

  const adminPayload = verifyAdminToken(token);
  if (!adminPayload) {
    sendError(res, 401, 'Unauthorized: Invalid or expired admin credentials session');
    return;
  }

  (req as any).admin = adminPayload;
  next();
}

