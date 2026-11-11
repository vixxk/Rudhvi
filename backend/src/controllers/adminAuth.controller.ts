import { Request, Response } from 'express';
import { env } from '../config/env';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { generateAdminToken } from '../middlewares/adminAuth.middleware';

/**
 * Authenticates the administrator using hardcoded credentials configured in the environment file (.env).
 */
export async function loginAdmin(req: Request, res: Response): Promise<void> {
  try {
    const { email, username, password } = req.body || {};
    const inputIdentifier = String(email || username || '').trim().toLowerCase();
    const inputPassword = String(password || '');

    const configuredEmail = env.ADMIN_EMAIL.trim().toLowerCase();
    const configuredPassword = env.ADMIN_PASSWORD;

    if (!inputIdentifier || !inputPassword) {
      sendError(res, 400, 'Admin email and password are required');
      return;
    }

    if (inputIdentifier !== configuredEmail || inputPassword !== configuredPassword) {
      sendError(
        res,
        401,
        'Invalid admin credentials. Please enter the valid administrator email and password.'
      );
      return;
    }

    const token = generateAdminToken();

    sendSuccess(res, 200, 'Admin authentication successful', {
      token,
      admin: {
        email: env.ADMIN_EMAIL,
        name: 'Rudhvi Super Administrator',
        role: 'super_admin',
        permissions: ['all', 'manage_pujas', 'manage_orders', 'manage_astrologers', 'manage_inventory'],
      },
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Admin authentication failed');
  }
}

/**
 * Validates active admin session
 */
export async function getAdminSession(req: Request, res: Response): Promise<void> {
  try {
    const admin = (req as any).admin;
    sendSuccess(res, 200, 'Active admin session valid', {
      admin: {
        email: admin?.email || env.ADMIN_EMAIL,
        name: admin?.name || 'Rudhvi Super Administrator',
        role: 'super_admin',
      },
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to verify admin session');
  }
}

