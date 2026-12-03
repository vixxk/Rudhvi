import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { PalmReading } from '../models/palmReading.model';
import UserProfile from '../models/userProfile.model';
import { AstrologyApiService } from '../services/astrologyApi.service';
import { uploadBufferToS3 } from '../utils/s3';
import { env } from '../config/env';
import { sendSuccess, sendError } from '../utils/apiResponse';

export async function analyzePalmReading(req: Request, res: Response): Promise<void> {
  try {
    const {
      userId = 'default_user',
      userName,
      userPhone,
      handSide = 'left',
      imageUrl: providedUrl,
      imageBase64,
      mimeType = 'image/jpeg',
      language = 'English',
    } = req.body;

    if (!providedUrl && !imageBase64) {
      sendError(res, 400, 'Please capture or upload a clear palm photo.');
      return;
    }

    // Validate decoded image payload size before S3 upload or Vision API call
    let cleanBase64 = typeof imageBase64 === 'string' ? imageBase64.trim() : '';
    let resolvedMime = mimeType;
    if (cleanBase64) {
      let rawB64 = cleanBase64;
      if (cleanBase64.startsWith('data:')) {
        const match = cleanBase64.match(/^data:([^;]+);base64,(.+)$/s);
        if (match) {
          resolvedMime = match[1];
          rawB64 = match[2];
        }
      }
      const normalizedB64 = rawB64.replace(/\s+/g, '');
      const approxBytes = Math.floor((normalizedB64.length * 3) / 4);
      if (approxBytes < 120) {
        sendError(
          res,
          422,
          'Image is too small or unreadable. Please capture or upload a clear photo of an open palm.'
        );
        return;
      }
      cleanBase64 = normalizedB64;
    }

    // Lookup user info if not explicitly passed
    let resolvedName = userName || 'Devotee';
    let resolvedPhone = userPhone || '';
    if (mongoose.connection.readyState === 1 && userId) {
      try {
        const profile = await UserProfile.findOne({ userId }).lean();
        if (profile) {
          if (!userName && profile.fullName) resolvedName = profile.fullName;
          if (!userPhone && profile.mobileNumber) resolvedPhone = profile.mobileNumber;
        }
      } catch {}
    }

    // Persist uploaded image to AWS S3 if base64 provided and S3 credentials are configured
    let storedImageUrl = providedUrl || '';
    if (cleanBase64 && env.AWS_ACCESS_KEY_ID && env.AWS_SECRET_ACCESS_KEY) {
      try {
        const buffer = Buffer.from(cleanBase64, 'base64');
        const ext = resolvedMime.split('/')[1] || 'jpg';
        const uploadRes = await uploadBufferToS3({
          buffer,
          originalName: `palm_${userId}_${Date.now()}.${ext}`,
          mimeType: resolvedMime,
          folder: 'palm-readings',
        });
        if (uploadRes?.url) {
          storedImageUrl = uploadRes.url;
        }
      } catch (s3Err: any) {
        console.warn('Palm S3 upload skipped/failed:', s3Err?.message || s3Err);
      }
    }

    // Call AstrologyAPI Vision Palmistry Suite
    const analysis = await AstrologyApiService.analyzePalmImage({
      imageUrl: storedImageUrl && /^https?:\/\//i.test(storedImageUrl) ? storedImageUrl : undefined,
      imageBase64: cleanBase64 || imageBase64,
      mimeType: resolvedMime,
      language,
    });

    if (!analysis.success) {
      sendError(
        res,
        analysis.errorCode === 'NO_PALM_DETECTED' || analysis.errorCode === 'INVALID_INPUT' ? 422 : 400,
        analysis.message || 'Unable to detect palm lines in this image.'
      );
      return;
    }

    const docPayload = {
      userId,
      userName: resolvedName,
      userPhone: resolvedPhone,
      handSide: handSide === 'right' ? 'right' : 'left',
      imageUrl: storedImageUrl || '',
      externalPalmId: analysis.palmId || '',
      language,
      status: 'completed' as const,
      handType: analysis.handType,
      majorLines: analysis.majorLines,
      minorLines: analysis.minorLines,
      mounts: analysis.mounts,
      fingers: analysis.fingers,
      summary: analysis.summary,
      apiSource: analysis.source,
    };

    let saved: any = null;
    if (mongoose.connection.readyState === 1) {
      try {
        saved = await PalmReading.create(docPayload);
      } catch {
        saved = { _id: 'palm_' + Date.now(), ...docPayload, createdAt: new Date() };
      }
    } else {
      saved = { _id: 'palm_' + Date.now(), ...docPayload, createdAt: new Date() };
    }

    sendSuccess(res, 201, 'Palm reading completed via AstrologyAPI Vision', saved);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to analyze palm image');
  }
}

export async function getPalmReadingHistory(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req.query.userId as string) || 'default_user';
    let readings: any[] = [];
    if (mongoose.connection.readyState === 1) {
      readings = await PalmReading.find({ userId, status: 'completed' })
        .sort({ createdAt: -1 })
        .limit(20)
        .lean();
    }
    sendSuccess(res, 200, 'Palm reading history retrieved', readings);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to load palm reading history');
  }
}

export async function getLatestPalmReading(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req.query.userId as string) || 'default_user';
    let reading: any = null;
    if (mongoose.connection.readyState === 1) {
      reading = await PalmReading.findOne({ userId, status: 'completed' })
        .sort({ createdAt: -1 })
        .lean();
    }
    sendSuccess(res, 200, 'Latest palm reading retrieved', reading);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to load latest palm reading');
  }
}

export async function getPalmReadingById(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    let reading: any = null;
    if (mongoose.connection.readyState === 1) {
      reading = await PalmReading.findById(id).lean();
    }
    if (!reading) {
      sendError(res, 404, 'Palm reading record not found');
      return;
    }
    sendSuccess(res, 200, 'Palm reading retrieved', reading);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to load palm reading');
  }
}

