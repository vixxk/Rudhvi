import { Request, Response } from 'express';
import { Banner } from '../models/banner.model';
import { sendSuccess, sendError } from '../utils/apiResponse';

export async function getPublicBanners(req: Request, res: Response): Promise<void> {
  try {
    const { placement } = req.query;
    const query: any = { enabled: true };
    if (placement) {
      query.placement = new RegExp(String(placement), 'i');
    }

    const banners = await Banner.find(query).sort({ sortOrder: 1 }).lean();
    sendSuccess(res, 200, 'Active banners retrieved', banners);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch banners');
  }
}

