import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { PujaConfig } from '../models/pujaConfig.model';
import { PujaModuleType } from '../models/pujaCatalog.model';
import {
  hydratePujaDocuments,
  getOrSeedModuleSettings,
} from './pujaCatalog.controller';
import { sendSuccess, sendError } from '../utils/apiResponse';

function resolvePublicModule(req: Request): PujaModuleType {
  if ((req as any).forcedModuleType === 'chadhava') return 'chadhava';
  if (req.baseUrl && req.baseUrl.includes('chadhava')) return 'chadhava';
  return String(req.query.moduleType || '').toLowerCase() === 'chadhava' ? 'chadhava' : 'puja';
}

export async function getPublicPujas(req: Request, res: Response): Promise<void> {
  try {
    const moduleType = resolvePublicModule(req);
    const { category, search, featured } = req.query;

    const baseModuleMatch =
      moduleType === 'puja'
        ? { $or: [{ moduleType: 'puja' }, { moduleType: /^puja$/i }, { moduleType: { $exists: false } }] }
        : { moduleType: /^chadhava$/i };

    const publishMatch = {
      $or: [
        { 'publishing.acceptBookings': true },
        { 'publishing.listingStatus': { $in: ['Published', 'Published & Live', 'Live', 'Ready'] } },
        { visibility: { $in: ['Published', 'Featured'] } },
      ],
    };

    const andConditions: any[] = [baseModuleMatch, publishMatch];

    if (category && category !== 'all') {
      andConditions.push({
        $or: [
          { category: new RegExp(String(category), 'i') },
          ...(mongoose.isValidObjectId(String(category)) ? [{ categoryId: String(category) }] : []),
        ],
      });
    }

    if (featured === 'true') {
      andConditions.push({
        $or: [
          { featuredOnHome: true },
          { 'publishing.showInFeatured': true },
          { visibility: 'Featured' },
        ],
      });
    }

    if (search) {
      const regex = new RegExp(String(search), 'i');
      andConditions.push({
        $or: [
          { title: regex },
          { shortDescription: regex },
          { subtitle: regex },
          { category: regex },
          { templeName: regex },
          { location: regex },
        ],
      });
    }

    let docs = await PujaConfig.find({ $and: andConditions })
      .sort({ updatedAt: -1, createdAt: -1 })
      .lean();

    if (docs.length === 0 && !category && !search && featured !== 'true') {
      docs = await PujaConfig.find(baseModuleMatch).sort({ updatedAt: -1, createdAt: -1 }).lean();
    }

    const hydrated = await hydratePujaDocuments(docs, moduleType);

    hydrated.sort((a: any, b: any) => {
      const aFeat = a.featuredOnHome ? 1 : 0;
      const bFeat = b.featuredOnHome ? 1 : 0;
      if (aFeat !== bFeat) return bFeat - aFeat;
      return (
        new Date(b.updatedAt || b.createdAt || 0).getTime() -
        new Date(a.updatedAt || a.createdAt || 0).getTime()
      );
    });

    sendSuccess(res, 200, `Public ${moduleType} listings retrieved`, hydrated);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch public listings');
  }
}

export async function getPublicPujaById(req: Request, res: Response): Promise<void> {
  try {
    const rawId = req.params.id;
    const id = Array.isArray(rawId) ? rawId[0] : (rawId as string);
    const isObjectId = Boolean(id && /^[0-9a-fA-F]{24}$/.test(id));

    const puja = await PujaConfig.findOne({
      $or: [{ pujaId: id }, ...(isObjectId ? [{ _id: id }] : []), { title: new RegExp(`^${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }],
    }).lean();

    if (!puja) {
      sendError(res, 404, 'Record not found');
      return;
    }

    const moduleType = (puja.moduleType || resolvePublicModule(req)) as PujaModuleType;
    const [hydrated] = await hydratePujaDocuments([puja], moduleType);
    const settings = await getOrSeedModuleSettings(moduleType);

    sendSuccess(res, 200, 'Details retrieved', {
      ...hydrated,
      globalSettings: settings,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch details');
  }
}
