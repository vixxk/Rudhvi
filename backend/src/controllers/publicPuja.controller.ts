import { Request, Response } from 'express';
import { PujaConfig } from '../models/pujaConfig.model';
import { sendSuccess, sendError } from '../utils/apiResponse';

export async function getPublicPujas(req: Request, res: Response): Promise<void> {
  try {
    const { category, search, featured } = req.query;

    const query: any = {
      $or: [
        { 'publishing.acceptBookings': true },
        { 'publishing.listingStatus': { $in: ['Published', 'Published & Live', 'Live', 'Ready'] } },
        { visibility: { $in: ['Published', 'Featured'] } },
      ],
    };

    if (category && category !== 'all') {
      query.category = new RegExp(String(category), 'i');
    }

    if (featured === 'true') {
      query['publishing.showInFeatured'] = true;
    }

    if (search) {
      const regex = new RegExp(String(search), 'i');
      query.$or = [{ title: regex }, { subtitle: regex }, { category: regex }];
    }

    let pujas = await PujaConfig.find(query).sort({ updatedAt: -1, createdAt: -1 }).lean();

    // If query was specific and gave 0, try finding all active pujas
    if (pujas.length === 0 && !category && !search) {
      pujas = await PujaConfig.find().sort({ updatedAt: -1, createdAt: -1 }).lean();
    }

    // Sort popular/featured pujas first so user app displays featured offerings at top
    pujas.sort((a: any, b: any) => {
      const aFeat = (a.publishing?.showInFeatured === true || a.visibility === 'Featured') ? 1 : 0;
      const bFeat = (b.publishing?.showInFeatured === true || b.visibility === 'Featured') ? 1 : 0;
      if (aFeat !== bFeat) {
        return bFeat - aFeat; // 1 before 0
      }
      return (
        new Date(b.updatedAt || b.createdAt || 0).getTime() -
        new Date(a.updatedAt || a.createdAt || 0).getTime()
      );
    });

    sendSuccess(res, 200, 'Public online pujas retrieved', pujas);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch public pujas');
  }
}

export async function getPublicPujaById(req: Request, res: Response): Promise<void> {
  try {
    const rawId = req.params.id;
    const id = Array.isArray(rawId) ? rawId[0] : (rawId as string);
    const isObjectId = id && /^[0-9a-fA-F]{24}$/.test(id);

    const puja = await PujaConfig.findOne({
      $or: [{ pujaId: id }, { _id: isObjectId ? id : null }, { title: new RegExp(id, 'i') }],
    }).lean();

    if (!puja) {
      sendError(res, 404, 'Puja not found');
      return;
    }

    sendSuccess(res, 200, 'Puja details retrieved', puja);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch puja details');
  }
}
