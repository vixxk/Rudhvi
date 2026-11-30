import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import UserProfile from '../models/userProfile.model';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { sanitizeCrossDeviceAvatar } from '../utils/mediaUrl';

const otpCache = new Map<string, string>();
const inMemoryProfiles = new Map<string, any>();

function getDefaultProfile(userId: string) {
  return {
    userId,
    fullName: '',
    countryCode: '+91',
    mobileNumber: '',
    isMobileVerified: false,
    email: '',
    whatsAppCountryCode: '+91',
    whatsAppNumber: '',
    isSameAsMobile: false,
    gender: '',
    preferredLanguage: 'English',
    avatarUrl: '',
    dateOfBirth: '',
    birthTime: '',
    birthPeriod: 'AM',
    birthPlace: {
      city: '',
      district: '',
      state: '',
      pincode: '',
      country: 'India',
    },
    gotra: '',
    maritalStatus: '',
    occupation: '',
    rashi: '',
    nakshatra: '',
    lagna: '',
    manglikStatus: '',
    primaryConcern: '',
    deliveryAddress: {
      fullName: '',
      addressLine1: '',
      addressLine2: '',
      city: '',
      district: '',
      state: '',
      pincode: '',
      country: 'India',
      phoneNumber: '',
    },
  };
}

export const getProfile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req.query.userId as string) || 'default_user';

    let profile = null;
    if (mongoose.connection.readyState === 1) {
      try {
        profile = await UserProfile.findOne({ userId }).lean();
      } catch {
        profile = inMemoryProfiles.get(userId);
      }
    } else {
      profile = inMemoryProfiles.get(userId);
    }

    if (!profile) {
      profile = getDefaultProfile(userId);
      inMemoryProfiles.set(userId, profile);
      if (mongoose.connection.readyState === 1) {
        try {
          await UserProfile.create(profile);
        } catch {}
      }
    }

    const safeProfile = profile
      ? { ...profile, avatarUrl: sanitizeCrossDeviceAvatar(profile.avatarUrl) }
      : profile;

    return sendSuccess(res, 200, 'User profile fetched successfully', safeProfile);
  } catch (error) {
    next(error);
  }
};

export const saveProfile = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.body.userId || 'default_user';
    const existingRaw = inMemoryProfiles.get(userId) || getDefaultProfile(userId);
    const existing = {
      ...existingRaw,
      avatarUrl: sanitizeCrossDeviceAvatar(existingRaw?.avatarUrl),
    };

    const incomingUpdates = { ...req.body };
    if ('avatarUrl' in incomingUpdates) {
      const incomingAvatar = incomingUpdates.avatarUrl;
      if (incomingAvatar === '') {
        incomingUpdates.avatarUrl = '';
      } else {
        const cleanAvatar = sanitizeCrossDeviceAvatar(incomingAvatar);
        if (cleanAvatar) {
          incomingUpdates.avatarUrl = cleanAvatar;
        } else {
          delete incomingUpdates.avatarUrl;
        }
      }
    }

    const updated = { ...existing, ...incomingUpdates, userId };
    inMemoryProfiles.set(userId, updated);

    let profile = updated;
    if (mongoose.connection.readyState === 1) {
      try {
        profile = await UserProfile.findOneAndUpdate(
          { userId },
          { $set: incomingUpdates },
          { new: true, upsert: true, runValidators: true }
        ).lean();
      } catch {}
    }

    const finalProfile = profile || updated;
    return sendSuccess(res, 200, 'User profile updated successfully', {
      ...finalProfile,
      avatarUrl: sanitizeCrossDeviceAvatar(finalProfile?.avatarUrl),
    });
  } catch (error) {
    next(error);
  }
};

export const sendOtp = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { mobileNumber } = req.body;

    if (!mobileNumber) {
      return sendError(res, 400, 'Mobile number is required');
    }

    // Generate 4-digit mock OTP
    const mockOtp = '1234';
    otpCache.set(mobileNumber, mockOtp);

    return sendSuccess(res, 200, `OTP sent successfully to ${mobileNumber}`, {
      otp: mockOtp,
    });
  } catch (error) {
    next(error);
  }
};

export const verifyOtp = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { mobileNumber, otp, userId = 'default_user' } = req.body;

    if (!mobileNumber || !otp) {
      return sendError(res, 400, 'Mobile number and OTP are required');
    }

    const cachedOtp = otpCache.get(mobileNumber);

    // Allow all OTPs for development/testing as requested
    const isOtpAllowed = Boolean(otp && typeof otp === 'string' && otp.trim().length > 0);

    if (isOtpAllowed) {
      otpCache.delete(mobileNumber);

      const existing = inMemoryProfiles.get(userId) || getDefaultProfile(userId);
      const updated = { ...existing, mobileNumber, isMobileVerified: true };
      inMemoryProfiles.set(userId, updated);

      if (mongoose.connection.readyState === 1) {
        try {
          await UserProfile.findOneAndUpdate(
            { userId },
            { $set: { mobileNumber, isMobileVerified: true } },
            { new: true, upsert: true }
          );
        } catch {}
      }

      return sendSuccess(res, 200, 'Mobile number verified successfully', {
        isMobileVerified: true,
      });
    }

    return sendError(res, 400, 'Invalid OTP. Please try again.');
  } catch (error) {
    next(error);
  }
};
