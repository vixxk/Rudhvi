import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import UserProfile from '../models/userProfile.model';
import { sendSuccess, sendError } from '../utils/apiResponse';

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

function formatUserId(mobile: string): string {
  const clean = mobile.replace(/[^0-9]/g, '');
  return `user_${clean || 'guest'}`;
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

    const cleanNumber = String(mobileNumber).trim();
    const userId = formatUserId(cleanNumber);

    let user: any = null;

    if (mongoose.connection.readyState === 1) {
      try {
        user = await UserProfile.findOne({ mobileNumber: cleanNumber }).lean();
      } catch {
        user = null;
      }
    }

    if (!user) {
      user = inMemoryDevotees.get(cleanNumber);
    }

    // STRICT CHECK: User must sign up first before logging in
    if (!user) {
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

    user.isMobileVerified = true;
    inMemoryDevotees.set(cleanNumber, user);

    const token = `rudhvi_user_token_${Buffer.from(cleanNumber).toString('base64')}`;

    return sendSuccess(res, 200, 'Login successful. Welcome to Rudhvi.', {
      token,
      user,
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

    if (!mobileNumber || String(mobileNumber).trim().length < 4) {
      return sendError(res, 400, 'Valid mobile number is required');
    }

    if (!otp || String(otp).trim().length === 0) {
      return sendError(res, 400, 'Please enter the OTP');
    }

    const cleanNumber = String(mobileNumber).trim();
    const userId = formatUserId(cleanNumber);

    // Check if account already exists
    let existingUser: any = null;
    if (mongoose.connection.readyState === 1) {
      try {
        existingUser = await UserProfile.findOne({ mobileNumber: cleanNumber }).lean();
      } catch {}
    }
    if (!existingUser) {
      existingUser = inMemoryDevotees.get(cleanNumber);
    }

    if (existingUser) {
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
      gender: gender || '',
      dateOfBirth: dateOfBirth || '',
      preferredLanguage: preferredLanguage || 'English',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    inMemoryDevotees.set(cleanNumber, newUserPayload);

    let savedUser = newUserPayload;
    if (mongoose.connection.readyState === 1) {
      try {
        savedUser = await UserProfile.findOneAndUpdate(
          { userId },
          { $set: newUserPayload },
          { upsert: true, new: true, runValidators: true }
        ).lean();
      } catch {}
    }

    const token = `rudhvi_user_token_${Buffer.from(cleanNumber).toString('base64')}`;

    return sendSuccess(res, 201, 'Account created successfully! Welcome to Rudhvi.', {
      token,
      user: savedUser || newUserPayload,
    });
  } catch (error) {
    next(error);
  }
};
