import { Request, Response } from 'express';
import { Banner } from '../models/banner.model';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { activePromotionalBanners } from './adminPuja.controller';

export async function getPublicBanners(req: Request, res: Response): Promise<void> {
  try {
    let banners: any[] = [];
    try {
      banners = await Banner.find({ enabled: true }).sort({ sortOrder: 1 }).lean();
    } catch {
      banners = [];
    }

    sendSuccess(res, 200, 'Active promotional banners retrieved', banners);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch banners');
  }
}

