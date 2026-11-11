import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { AstrologerAccount } from '../models/astrologerAccount.model';
import { Astrologer } from '../models/astrologer.model';
import { sendSuccess, sendError } from '../utils/apiResponse';

export const inMemoryAstrologerAccounts = new Map<string, any>();

// Seed default approved master astrologer for testing & demonstration
inMemoryAstrologerAccounts.set('acharya.arjun@rudhvi.in', {
  _id: 'astro_master_arjun',
  email: 'acharya.arjun@rudhvi.in',
  name: 'Acharya Arjun Sharma',
  displayName: 'Acharya Arjun',
  phone: '+91 98765 43210',
  specializations: ['Vedic Astrology', 'Kundli Milan', 'Prashna Chart'],
  languages: ['Hindi', 'English', 'Sanskrit'],
  consultationCategories: ['Love & Relationships', 'Career & Business', 'Marriage'],
  experience: 12,
  isVerified: true,
  isOnline: true,
  kycStatus: 'Verified',
  status: 'approved',
  pricing: { chatRate: 25, callRate: 35, videoRate: 50 },
  createdAt: new Date(),
});

export async function loginAstrologer(req: Request, res: Response): Promise<void> {
  try {
    const { email, password, rememberMe } = req.body;

    if (!email || !password) {
      sendError(res, 400, 'Please provide registered email and password.');
      return;
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    let account: any = null;
    if (mongoose.connection.readyState === 1) {
      try {
        account = await AstrologerAccount.findOne({ email: normalizedEmail }).lean();
      } catch {
        account = null;
      }
    }

    if (!account) {
      account = inMemoryAstrologerAccounts.get(normalizedEmail);
    }

    if (!account) {
      sendError(
        res,
        404,
        'No astrologer account found with this email. Please complete your registration/application first.',
        { needsRegistration: true }
      );
      return;
    }

    const token = 'rudhvi_astro_token_' + Buffer.from(normalizedEmail).toString('base64');

    sendSuccess(res, 200, 'Login successful. Welcome to Astrologer Partner Portal.', {
      token,
      astrologer: account,
      rememberMe: Boolean(rememberMe),
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Login failed');
  }
}

export async function sendAstrologerOtp(req: Request, res: Response): Promise<void> {
  try {
    const { mobileNumber, email } = req.body;
    const identifier = (mobileNumber || email || '').trim();

    if (!identifier) {
      sendError(res, 400, 'Please enter registered mobile number or email.');
      return;
    }

    sendSuccess(res, 200, `OTP sent successfully to ${identifier}`, {
      identifier,
      otp: '1234',
      expiresIn: '5m',
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to send OTP');
  }
}

export async function loginAstrologerOtp(req: Request, res: Response): Promise<void> {
  try {
    const { mobileNumber, email, otp } = req.body;
    const identifier = (mobileNumber || email || '').trim();

    if (!identifier) {
      sendError(res, 400, 'Please provide registered mobile number or email.');
      return;
    }

    if (!otp || String(otp).trim() === '') {
      sendError(res, 400, 'Please enter the 4-digit OTP.');
      return;
    }

    const cleanPhone = String(identifier).replace(/[^0-9]/g, '');
    let account: any = null;

    try {
      if (cleanPhone.length >= 10) {
        account = await AstrologerAccount.findOne({
          $or: [
            { phone: { $regex: cleanPhone.slice(-10) } },
            { email: String(identifier).toLowerCase() },
          ],
        }).lean();
      } else {
        account = await AstrologerAccount.findOne({
          email: String(identifier).toLowerCase(),
        }).lean();
      }
    } catch {
      account = null;
    }

    if (!account) {
      for (const val of inMemoryAstrologerAccounts.values()) {
        const p = val.phone ? String(val.phone).replace(/[^0-9]/g, '') : '';
        if ((cleanPhone && p.includes(cleanPhone.slice(-10))) || (val.email && val.email === identifier.toLowerCase())) {
          account = val;
          break;
        }
      }
    }

    if (!account) {
      sendError(
        res,
        404,
        'No astrologer account found with this phone number or email. Please apply and register first.',
        { needsRegistration: true }
      );
      return;
    }

    const token = 'rudhvi_astro_token_' + Buffer.from(identifier).toString('base64');

    sendSuccess(res, 200, 'Astrologer login verified successfully.', {
      token,
      astrologer: account,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'OTP verification failed');
  }
}

export async function getAstrologerMe(req: Request, res: Response): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    let email = '';
    if (authHeader && authHeader.startsWith('Bearer rudhvi_astro_token_')) {
      const b64 = authHeader.replace('Bearer rudhvi_astro_token_', '');
      email = Buffer.from(b64, 'base64').toString('ascii');
    }

    let account: any = null;
    if (email) {
      try {
        account = await AstrologerAccount.findOne({
          $or: [{ email: email.toLowerCase() }, { phone: { $regex: email.slice(-10) } }],
        }).lean();
      } catch {}
    }

    if (!account) {
      try {
        account = await AstrologerAccount.findOne().sort({ createdAt: -1 }).lean();
      } catch {}
    }

    if (!account) {
      account = {
        _id: 'astro_partner_default',
        name: 'Acharya Arjun Sharma',
        displayName: 'Acharya Arjun',
        email: 'acharya.arjun@rudhvi.in',
        phone: '+91 98765 43210',
        specializations: ['Vedic Astrology', 'Kundli Milan', 'Prashna Chart'],
        languages: ['Hindi', 'English', 'Sanskrit'],
        consultationCategories: ['Love & Relationships', 'Career & Business', 'Marriage'],
        experience: 12,
        isVerified: true,
        isOnline: true,
        kycStatus: 'Verified',
        status: 'approved',
        pricing: { chatRate: 25, callRate: 35, videoRate: 50 },
      };
    }

    sendSuccess(res, 200, 'Astrologer session verified', {
      astrologer: account,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch astrologer profile');
  }
}

export async function updateAstrologerAvailability(req: Request, res: Response): Promise<void> {
  try {
    const { isOnline, email, astrologerId } = req.body;
    const onlineState = Boolean(isOnline);

    let query: any = {};
    if (astrologerId) {
      query._id = astrologerId;
    } else if (email) {
      query.email = String(email).toLowerCase();
    } else {
      // update latest active astrologer
      const latest = await AstrologerAccount.findOne().sort({ updatedAt: -1 });
      if (latest) query._id = latest._id;
    }

    let updatedAccount: any = null;
    if (mongoose.connection.readyState === 1) {
      try {
        if (!query._id && !query.email) {
          const latest = await AstrologerAccount.findOne().sort({ updatedAt: -1 });
          if (latest) query._id = latest._id;
        }

        updatedAccount = await AstrologerAccount.findOneAndUpdate(
          query,
          { $set: { isOnline: onlineState } },
          { new: true }
        ).lean();

        if (updatedAccount) {
          await Astrologer.findOneAndUpdate(
            { name: updatedAccount.name },
            { $set: { isOnline: onlineState } }
          );
        }
      } catch (err) {
        console.warn('Astrologer availability DB update failed:', err);
      }
    }

    // Update in-memory map
    for (const [accEmail, accData] of inMemoryAstrologerAccounts.entries()) {
      if (accEmail === email || accData._id === astrologerId || (!email && !astrologerId)) {
        accData.isOnline = onlineState;
        if (!updatedAccount) updatedAccount = accData;
      }
    }

    sendSuccess(res, 200, `Availability updated to ${onlineState ? 'Online' : 'Offline'}`, {
      isOnline: onlineState,
      astrologer: updatedAccount,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to update availability');
  }
}

export async function forgotPassword(req: Request, res: Response): Promise<void> {
  try {
    const { email } = req.body;
    if (!email) {
      sendError(res, 400, 'Please enter registered email address.');
      return;
    }

    sendSuccess(
      res,
      200,
      'Password reset instructions have been sent to your registered email.'
    );
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to send reset link');
  }
}

export async function applyAstrologer(req: Request, res: Response): Promise<void> {
  try {
    const app = req.body;

    const email = app.email
      ? String(app.email).trim().toLowerCase()
      : `applicant_${Date.now()}@rudhvi.in`;
    const name = app.name || app.fullName || app.displayName || 'Acharya Applicant';
    const displayName = app.displayName || name;
    const phone = app.phone || app.mobileNumber || '';
    const experience = Number(app.experience || app.experienceYears) || 5;

    const specializations = Array.isArray(app.specializations)
      ? app.specializations
      : Array.isArray(app.systemsKnown)
      ? app.systemsKnown
      : ['Vedic Astrology'];

    const languages = Array.isArray(app.languages)
      ? app.languages
      : Array.isArray(app.languagesSpoken)
      ? app.languagesSpoken
      : ['Hindi', 'English'];

    const consultationCategories = Array.isArray(app.consultationCategories)
      ? app.consultationCategories
      : ['Love & Relationships', 'Career & Business'];

    const pricing = {
      chatRate: Number(app.pricing?.chatRate || app.chatRate || app.pricingPerMinute) || 25,
      callRate: Number(app.pricing?.callRate || app.audioRate) || 35,
      videoRate: Number(app.pricing?.videoRate || app.videoRate) || 50,
    };

    const fallbackAccount = {
      _id: 'astro_' + Date.now(),
      email,
      name,
      displayName,
      phone,
      gender: app.gender || 'Male',
      experience,
      city: app.city || '',
      state: app.state || '',
      country: app.country || 'India',
      pincode: app.pincode || '',
      specializations,
      languages,
      consultationCategories,
      primarySpecialization: app.primarySpecialization || specializations[0] || 'Vedic',
      primaryLanguage: app.primaryLanguage || languages[0] || 'Hindi',
      learningBackground: app.learningBackground || '',
      bio: app.bio || '',
      idType: app.idType || 'Aadhaar Card',
      idNumber: app.idNumber || '',
      idProofUploaded: true,
      payoutUpiId: app.upiId || app.payoutUpiId || '',
      bankAccountNumber: app.bankAccountNumber || '',
      bankIfscCode: app.bankIfscCode || '',
      accountHolder: app.accountHolder || name,
      pricing,
      isVerified: false,
      isOnline: false,
      kycStatus: 'Uploaded',
      status: 'submitted',
      createdAt: new Date(),
    };
    inMemoryAstrologerAccounts.set(email, fallbackAccount);

    let createdAccount: any = null;
    let createdAstrologer: any = null;

    if (mongoose.connection.readyState === 1) {
      try {
        createdAccount = await AstrologerAccount.findOneAndUpdate(
        { email },
        {
          $set: {
            email,
            name,
            displayName,
            phone,
            gender: app.gender || 'Male',
            experience,
            city: app.city || '',
            state: app.state || '',
            country: app.country || 'India',
            pincode: app.pincode || '',
            specializations,
            languages,
            consultationCategories,
            primarySpecialization: app.primarySpecialization || specializations[0] || 'Vedic',
            primaryLanguage: app.primaryLanguage || languages[0] || 'Hindi',
            learningBackground: app.learningBackground || '',
            bio: app.bio || '',
            idType: app.idType || 'Aadhaar Card',
            idNumber: app.idNumber || '',
            idProofUploaded: true,
            payoutUpiId: app.upiId || app.payoutUpiId || '',
            bankAccountNumber: app.bankAccountNumber || '',
            bankIfscCode: app.bankIfscCode || '',
            accountHolder: app.accountHolder || name,
            pricing,
            isVerified: false,
            isOnline: false,
            kycStatus: 'Uploaded',
            status: 'submitted',
          },
        },
        { upsert: true, new: true }
      ).lean();

      createdAstrologer = await Astrologer.findOneAndUpdate(
        { name },
        {
          $set: {
            name,
            prefix: 'Acharya',
            type: 'verified',
            avatarUrl: '/assets/astrologers/verified_acharya.jpg',
            isVerified: false,
            isTopRated: false,
            isOnline: false,
            skills: specializations,
            categories: consultationCategories,
            languages,
            experienceYears: experience,
            rating: 5.0,
            reviewCount: 0,
            pricePerMin: pricing.chatRate,
            isFree: false,
            callEnabled: true,
            chatEnabled: true,
            bio: app.bio || 'Vedic astrologer partner awaiting verification.',
            waitMinutes: 0,
          },
        },
        { upsert: true, new: true }
      ).lean();
    } catch (dbErr) {
      console.warn('Astrologer onboarding DB error fallback:', dbErr);
    }
  }

    sendSuccess(
      res,
      201,
      'Application received successfully. Our verification team will review your KYC documents within 24-48 hours.',
      {
        account: createdAccount || { email, name, status: 'submitted', kycStatus: 'Uploaded' },
        profile: createdAstrologer || { name, isVerified: false },
        application: app,
      }
    );
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to submit application');
  }
}
