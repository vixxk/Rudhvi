import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import UserProfile from '../models/userProfile.model';
import AstrologerAccount from '../models/astrologerAccount.model';
import { inMemoryAstrologerAccounts } from './astrologerAuth.controller';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { sanitizeCrossDeviceAvatar } from '../utils/mediaUrl';

const userOtpCache = new Map<string, string>();
export const inMemoryDevotees = new Map<string, any>();

// Seed a default demo devotee account so test flows have a pre-registered devotee if needed
inMemoryDevotees.set('9876543210', {
  userId: 'user_9876543210',
  fullName: 'Soumyajit Mukherjee',
  countryCode: '+91',
  mobileNumber: '9876543210',
  isMobileVerified: true,
  email: 'soumyajit@rudhvi.in',
  gender: 'Male',
  dateOfBirth: '1995-10-15',
  preferredLanguage: 'English',
  createdAt: new Date(),
  updatedAt: new Date(),
});

function normalizeMobileNumber(mobile: string): string {
  const digits = String(mobile || '').replace(/[^0-9]/g, '');
  if (digits.length >= 10) return digits.slice(-10);
  return digits || String(mobile || '').trim();
}

function normalizeGender(rawGender: unknown): 'Male' | 'Female' | 'Other' | 'Prefer not to say' | '' {
  const g = String(rawGender || '').trim().toLowerCase();
  if (!g) return '';
  if (g === 'male' || g === 'm' || g === 'पुरुष') return 'Male';
  if (g === 'female' || g === 'f' || g === 'महिला') return 'Female';
  if (g === 'other' || g === 'अन्य') return 'Other';
  if (g === 'prefer not to say') return 'Prefer not to say';
  return 'Other';
}

function formatUserId(mobile: string): string {
  const clean = normalizeMobileNumber(mobile).replace(/[^0-9]/g, '');
  return `user_${clean || 'guest'}`;
}

function isRegisteredProfile(doc: any): boolean {
  return Boolean(doc && (String(doc.fullName || '').trim() || String(doc.mobileNumber || '').trim()));
}

/**
 * Send OTP to user mobile
 */
export const sendUserOtp = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { mobileNumber } = req.body;

    if (!mobileNumber || String(mobileNumber).trim().length < 4) {
      return sendError(res, 400, 'Valid mobile number is required');
    }

    const cleanNumber = String(mobileNumber).trim();
    const digits = cleanNumber.replace(/[^0-9]/g, '');
    const last10 = digits.slice(-10);

    // Check if this number already belongs to an Astrologer account (and not a Devotee account)
    if (last10.length >= 10) {
      let hasDevotee = inMemoryDevotees.has(cleanNumber) || inMemoryDevotees.has(last10);
      let hasAstro = false;

      for (const acc of inMemoryAstrologerAccounts.values()) {
        const accDigits = String(acc?.phone || '').replace(/[^0-9]/g, '').slice(-10);
        if (accDigits && accDigits === last10) {
          hasAstro = true;
          break;
        }
      }

      if (mongoose.connection.readyState === 1) {
        try {
          if (!hasDevotee) {
            const devDoc = await UserProfile.findOne({ mobileNumber: { $regex: last10 } }).lean();
            if (devDoc) hasDevotee = true;
          }
          if (!hasAstro) {
            const astroDoc = await AstrologerAccount.findOne({ phone: { $regex: last10 } }).lean();
            if (astroDoc) hasAstro = true;
          }
        } catch {}
      }

      if (hasAstro && !hasDevotee) {
        return sendSuccess(res, 200, 'Account exists as an Astrologer', {
          mobileNumber: cleanNumber,
          existsAsRole: 'astrologer',
        });
      }
    }

    const mockOtp = '1234';
    userOtpCache.set(cleanNumber, mockOtp);

    return sendSuccess(res, 200, `OTP sent successfully to +91 ${cleanNumber}`, {
      mobileNumber: cleanNumber,
      otp: mockOtp,
      hint: 'For development and verification, any OTP is accepted.',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Login user using OTP - Enforces "signup first and only then login"
 */
export const loginUserWithOtp = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { mobileNumber, otp } = req.body;

    if (!mobileNumber) {
      return sendError(res, 400, 'Mobile number is required');
    }

    if (!otp || String(otp).trim().length === 0) {
      return sendError(res, 400, 'Please enter the OTP');
    }

    const rawNumber = String(mobileNumber).trim();
    const cleanNumber = normalizeMobileNumber(rawNumber);
    const userId = formatUserId(cleanNumber);

    let user: any = null;

    if (mongoose.connection.readyState === 1) {
      try {
        user = await UserProfile.findOne({
          $or: [{ userId }, { mobileNumber: cleanNumber }, { mobileNumber: rawNumber }],
        }).lean();
      } catch {
        user = null;
      }
    }

    if (!user) {
      user = inMemoryDevotees.get(cleanNumber) || inMemoryDevotees.get(rawNumber);
    }

    // STRICT CHECK: User must sign up first before logging in (ignore unregistered blank stubs)
    if (!isRegisteredProfile(user)) {
      return sendError(
        res,
        404,
        'Account not found with this mobile number. Please sign up first before logging in.',
        {
          needsSignup: true,
          mobileNumber: cleanNumber,
        }
      );
    }

    if (!user.mobileNumber && cleanNumber) {
      user.mobileNumber = cleanNumber;
      if (mongoose.connection.readyState === 1) {
        await UserProfile.updateOne(
          { userId: user.userId || userId },
          { $set: { mobileNumber: cleanNumber, isMobileVerified: true } }
        ).catch(() => {});
      }
    }

    user.isMobileVerified = true;
    inMemoryDevotees.set(cleanNumber, user);

    const token = `rudhvi_user_token_${Buffer.from(cleanNumber).toString('base64')}`;

    return sendSuccess(res, 200, 'Login successful. Welcome to Rudhvi.', {
      token,
      user: {
        ...user,
        avatarUrl: sanitizeCrossDeviceAvatar(user.avatarUrl),
      },
      isNewUser: false,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Sign up user with OTP - Creates new devotee account
 */
export const signupUserWithOtp = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { fullName, mobileNumber, dateOfBirth, gender, email, otp, preferredLanguage = 'English' } = req.body;

    if (!fullName || String(fullName).trim().length === 0) {
      return sendError(res, 400, 'Full Name is required');
    }

    if (!gender || String(gender).trim().length === 0) {
      return sendError(res, 400, 'Gender is required');
    }

    if (!dateOfBirth || String(dateOfBirth).trim().length === 0) {
      return sendError(res, 400, 'Date of Birth is required');
    }

    const dobParts = String(dateOfBirth).trim().split(/[\/-]/);
    if (dobParts.length === 3) {
      let d = parseInt(dobParts[0], 10);
      let m = parseInt(dobParts[1], 10);
      let y = parseInt(dobParts[2], 10);
      if (dobParts[0].length === 4) {
        y = parseInt(dobParts[0], 10);
        m = parseInt(dobParts[1], 10);
        d = parseInt(dobParts[2], 10);
      }
      if (isNaN(d) || isNaN(m) || isNaN(y) || m < 1 || m > 12 || d < 1 || d > 31) {
        return sendError(res, 400, 'Invalid Date of Birth. Day must be 01-31 and Month must be 01-12.');
      }
      const daysInMonth = new Date(y, m, 0).getDate();
      if (d > daysInMonth) {
        return sendError(res, 400, `Invalid Date of Birth. Day cannot exceed ${daysInMonth} for month ${m}.`);
      }
      const bDate = new Date(y, m - 1, d);
      if (bDate > new Date()) {
        return sendError(res, 400, 'Date of Birth cannot be in the future.');
      }
    }

    if (!mobileNumber || String(mobileNumber).trim().length < 4) {
      return sendError(res, 400, 'Valid mobile number is required');
    }

    if (!otp || String(otp).trim().length === 0) {
      return sendError(res, 400, 'Please enter the OTP');
    }

    const rawNumber = String(mobileNumber).trim();
    const cleanNumber = normalizeMobileNumber(rawNumber);
    const normalizedGender = normalizeGender(gender);
    const userId = formatUserId(cleanNumber);

    // Check if account already exists
    let existingUser: any = null;
    if (mongoose.connection.readyState === 1) {
      existingUser = await UserProfile.findOne({
        $or: [{ userId }, { mobileNumber: cleanNumber }, { mobileNumber: rawNumber }],
      }).lean();
    }
    if (!existingUser) {
      existingUser = inMemoryDevotees.get(cleanNumber) || inMemoryDevotees.get(rawNumber);
    }

    if (isRegisteredProfile(existingUser)) {
      return sendError(
        res,
        409,
        'An account already exists with this mobile number. Please log in directly.',
        {
          alreadyExists: true,
          user: existingUser,
        }
      );
    }

    const newUserPayload = {
      userId,
      fullName: String(fullName).trim(),
      countryCode: '+91',
      mobileNumber: cleanNumber,
      isMobileVerified: true,
      email: email ? String(email).trim() : '',
      gender: normalizedGender,
      dateOfBirth: String(dateOfBirth).trim(),
      preferredLanguage: preferredLanguage || 'English',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    let savedUser: any = newUserPayload;
    if (mongoose.connection.readyState === 1) {
      // Persist directly to MongoDB without swallowing errors so users never get phantom memory-only signups
      savedUser = await UserProfile.findOneAndUpdate(
        { userId },
        { $set: newUserPayload },
        { upsert: true, new: true, runValidators: true }
      ).lean();
    }

    inMemoryDevotees.set(cleanNumber, savedUser || newUserPayload);

    const token = `rudhvi_user_token_${Buffer.from(cleanNumber).toString('base64')}`;

    return sendSuccess(res, 201, 'Account created successfully! Welcome to Rudhvi.', {
      token,
      user: savedUser || newUserPayload,
    });
  } catch (error) {
    next(error);
  }
};
