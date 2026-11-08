import { Request, Response } from 'express';
import { HomepageSection, Coupon } from '../models/campaign.model';
import { sendSuccess, sendError } from '../utils/apiResponse';

export async function getActiveCampaigns(req: Request, res: Response): Promise<void> {
  try {
    const sections = await HomepageSection.find({ enabled: true }).sort({ sortOrder: 1 }).lean();
    const coupons = await Coupon.find({ campaignActive: true }).lean();
    sendSuccess(res, 200, 'Active homepage campaigns retrieved', {
      sections,
      coupons,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch campaigns');
  }
}

