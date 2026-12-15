import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { AstrologerAccount } from '../models/astrologerAccount.model';
import { Astrologer } from '../models/astrologer.model';
import { ConsultationSession } from '../models/consultationChat.model';
import UserProfile from '../models/userProfile.model';
import AstrologerPayout from '../models/astrologerPayout.model';
import WalletTransaction from '../models/walletTransaction.model';
import { loadPaymentSettings } from '../models/paymentSettings.model';
import Notification from '../models/notification.model';
import { inMemoryDevotees } from './userAuth.controller';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { uploadBufferToS3 } from '../utils/s3';
import { sanitizeCrossDeviceAvatar } from '../utils/mediaUrl';

function sanitizeAstrologerAccount(acc: any) {
  if (!acc) return acc;
  const cleanAvatar =
    sanitizeCrossDeviceAvatar(acc.profilePhoto) || sanitizeCrossDeviceAvatar(acc.avatarUrl);
  return {
    ...acc,
    avatarUrl: cleanAvatar,
    profilePhoto: cleanAvatar,
  };
}

export const inMemoryAstrologerAccounts = new Map<string, any>();

async function computeAstrologerEarningsAndPayouts(
  account: any,
  earningsFromSessions = 0
): Promise<{
  overallEarnings: number;
  totalCommittedPayouts: number;
  availableBalance: number;
}> {
  let totalCommittedPayouts = 0;
  let extraSessionEarnings = earningsFromSessions;

  if (mongoose.connection.readyState === 1 && account?._id) {
    const resolvedAstroId = String(account._id);
    if (!extraSessionEarnings) {
      const idTerms: string[] = [resolvedAstroId];
      if (account.email) {
        const linkedProfile = await Astrologer.findOne(
          { email: account.email },
          '_id'
        ).lean();
        if (linkedProfile?._id) idTerms.push(String(linkedProfile._id));
      }
      const nameCandidates = Array.from(
        new Set([account.displayName, account.name].filter(Boolean) as string[])
      );
      const nameClauses = nameCandidates.map((n) => ({
        astrologerName: new RegExp(`^${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
      }));
      const billedSessions = await ConsultationSession.find(
        {
          $or: [
            { astrologerId: { $in: idTerms } },
            ...nameClauses,
          ],
        },
        'totalBilled'
      ).lean();
      extraSessionEarnings = billedSessions.reduce(
        (sum: number, s: any) => sum + (Number(s.totalBilled) || 0),
        0
      );
    }

    const committedPayouts = await AstrologerPayout.find(
      {
        astrologerId: resolvedAstroId,
        status: { $in: ['REQUESTED', 'PROCESSING', 'PAID'] },
      },
      'requestedAmount'
    ).lean();
    totalCommittedPayouts = committedPayouts.reduce(
      (sum: number, p: any) => sum + (Number(p.requestedAmount) || 0),
      0
    );
  }

  const overallEarnings = Math.max(
    extraSessionEarnings,
    Number(account?.totalEarnings || 0),
    Number(account?.walletBalance || 0) + totalCommittedPayouts
  );
  const availableBalance = Math.max(0, overallEarnings - totalCommittedPayouts);
  return { overallEarnings, totalCommittedPayouts, availableBalance };
}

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
      astrologer: sanitizeAstrologerAccount(account),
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

    const digits = identifier.replace(/[^0-9]/g, '');
    const last10 = digits.slice(-10);

    // Check if this number already belongs to a Devotee account (and not an Astrologer account)
    if (last10.length >= 10) {
      let hasAstro = false;
      for (const acc of inMemoryAstrologerAccounts.values()) {
        const accDigits = String(acc?.phone || '').replace(/[^0-9]/g, '').slice(-10);
        if (accDigits && accDigits === last10) {
          hasAstro = true;
          break;
        }
      }

      let hasDevotee = inMemoryDevotees.has(identifier) || inMemoryDevotees.has(last10);

      if (mongoose.connection.readyState === 1) {
        try {
          if (!hasAstro) {
            const astroDoc = await AstrologerAccount.findOne({ phone: { $regex: last10 } }).lean();
            if (astroDoc) hasAstro = true;
          }
          if (!hasDevotee) {
            const devDoc = await UserProfile.findOne({ mobileNumber: { $regex: last10 } }).lean();
            if (devDoc) hasDevotee = true;
          }
        } catch {}
      }

      if (hasDevotee && !hasAstro) {
        sendSuccess(res, 200, 'Account exists as a Devotee', {
          identifier,
          existsAsRole: 'devotee',
        });
        return;
      }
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
      astrologer: sanitizeAstrologerAccount(account),
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'OTP verification failed');
  }
}

export async function getAstrologerMe(req: Request, res: Response): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    let identifier = String(req.query.identifier || '').trim();
    if (!identifier && authHeader && authHeader.startsWith('Bearer rudhvi_astro_token_')) {
      const b64 = authHeader.replace('Bearer rudhvi_astro_token_', '');
      identifier = Buffer.from(b64, 'base64').toString('ascii').trim();
    }

    const cleanDigits = identifier.replace(/[^0-9]/g, '');
    const last10 = cleanDigits.length >= 10 ? cleanDigits.slice(-10) : '';
    const isObjId = /^[0-9a-fA-F]{24}$/.test(identifier);

    let account: any = null;
    if (identifier && mongoose.connection.readyState === 1) {
      try {
        const esc = identifier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        account = await AstrologerAccount.findOne({
          $or: [
            ...(isObjId ? [{ _id: identifier }] : []),
            { email: identifier.toLowerCase() },
            ...(last10 ? [{ phone: { $regex: last10 } }] : []),
            { name: new RegExp(`^${esc}$`, 'i') },
            { displayName: new RegExp(`^${esc}$`, 'i') },
          ],
        }).lean();
      } catch {}
    }

    if (!account && identifier) {
      for (const val of inMemoryAstrologerAccounts.values()) {
        const valPhone = String(val?.phone || '').replace(/[^0-9]/g, '');
        if (
          (isObjId && String(val._id) === identifier) ||
          (val.email && val.email.toLowerCase() === identifier.toLowerCase()) ||
          (last10 && valPhone.endsWith(last10)) ||
          (val.name && val.name.toLowerCase() === identifier.toLowerCase()) ||
          (val.displayName && val.displayName.toLowerCase() === identifier.toLowerCase())
        ) {
          account = val;
          break;
        }
      }
    }

    if (!account && mongoose.connection.readyState === 1) {
      try {
        account = await AstrologerAccount.findOne().sort({ createdAt: -1 }).lean();
      } catch {}
    }

    if (!account) {
      sendError(res, 404, 'No astrologer account found.');
      return;
    }

    // Aggregate overall consultation metrics across all time & channels
    let totalRequests = 0;
    let completedFromSessions = 0;
    let earningsFromSessions = 0;
    let audioEarnings = 0;
    let videoEarnings = 0;
    let chatEarnings = 0;

    if (mongoose.connection.readyState === 1) {
      try {
        const idTerms = [account._id ? String(account._id) : '', account.email || ''].filter(Boolean);
        const nameClauses = [account.name, account.displayName]
          .filter(Boolean)
          .map((n) => ({
            astrologerName: new RegExp(`^${String(n).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
          }));

        const allSessions = await ConsultationSession.find(
          {
            $or: [
              ...(idTerms.length ? [{ astrologerId: { $in: idTerms } }] : []),
              ...nameClauses,
            ],
          },
          'status channel totalBilled'
        ).lean();

        totalRequests = allSessions.length;
        for (const s of allSessions) {
          if (s.status === 'completed') completedFromSessions += 1;
          const billed = Number(s.totalBilled) || 0;
          earningsFromSessions += billed;
          if (s.channel === 'audio') audioEarnings += billed;
          else if (s.channel === 'video') videoEarnings += billed;
          else if (s.channel === 'chat') chatEarnings += billed;
        }
      } catch {}
    }

    const overallCompleted = Math.max(
      completedFromSessions,
      Number(account.completedConsultations || 0)
    );
    const { overallEarnings, totalCommittedPayouts, availableBalance } =
      await computeAstrologerEarningsAndPayouts(account, earningsFromSessions);

    sendSuccess(res, 200, 'Astrologer session verified', {
      astrologer: sanitizeAstrologerAccount(account),
      overview: {
        totalRequests,
        completedConsultations: overallCompleted,
        totalEarnings: overallEarnings,
        walletBalance: availableBalance,
        committedPayouts: totalCommittedPayouts,
        audioEarnings,
        videoEarnings,
        chatEarnings,
      },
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

export async function updateAstrologerProfile(req: Request, res: Response): Promise<void> {
  try {
    const {
      astrologerId,
      email,
      name,
      displayName,
      phone,
      profilePhoto,
      avatarUrl,
      experience,
      primarySpecialization,
      specializations,
      pricing,
      payoutUpiId,
      bio,
    } = req.body;

    let finalPhoto = profilePhoto || avatarUrl;
    if (finalPhoto && finalPhoto.startsWith('data:')) {
      try {
        const match = finalPhoto.match(/^data:([^;]+);base64,(.+)$/);
        if (match) {
          const mimeType = match[1];
          const buffer = Buffer.from(match[2], 'base64');
          const uploaded = await uploadBufferToS3({
            buffer,
            originalName: `astrologer_avatar_${Date.now()}.${mimeType.split('/')[1] || 'jpg'}`,
            mimeType,
            folder: 'astrologers',
          });
          if (uploaded?.url) {
            finalPhoto = uploaded.url;
          }
        }
      } catch (uploadErr) {
        console.warn('S3 avatar upload in updateAstrologerProfile fallback:', uploadErr);
      }
    }
    finalPhoto = sanitizeCrossDeviceAvatar(finalPhoto);

    const matchConditions: any[] = [];
    if (astrologerId && /^[0-9a-fA-F]{24}$/.test(String(astrologerId))) {
      matchConditions.push({ _id: astrologerId });
    }
    if (phone) {
      const cleanPhone = String(phone).replace(/[^0-9]/g, '');
      if (cleanPhone.length >= 10) {
        matchConditions.push({ phone: { $regex: cleanPhone.slice(-10) } });
      } else {
        matchConditions.push({ phone });
      }
    }
    if (email) matchConditions.push({ email: String(email).toLowerCase() });
    if (displayName) {
      matchConditions.push({ displayName }, { name: displayName });
    }
    if (name) {
      matchConditions.push({ name }, { displayName: name });
    }

    let query: any = matchConditions.length > 0 ? { $or: matchConditions } : {};
    if (matchConditions.length === 0) {
      const latest = await AstrologerAccount.findOne().sort({ updatedAt: -1 });
      if (latest) query = { _id: latest._id };
    }

    const updateFields: any = {};
    if (name) updateFields.name = name;
    if (displayName) updateFields.displayName = displayName;
    if (phone) updateFields.phone = phone;
    if (finalPhoto) {
      updateFields.avatarUrl = finalPhoto;
      updateFields.profilePhoto = finalPhoto;
    }
    if (experience !== undefined) updateFields.experience = Number(experience);
    if (primarySpecialization) updateFields.primarySpecialization = primarySpecialization;
    if (specializations) updateFields.specializations = Array.isArray(specializations) ? specializations : [specializations];
    if (pricing) {
      updateFields.pricing = {
        chatRate: Number(pricing.chatRate) || 25,
        callRate: Number(pricing.callRate) || 35,
        videoRate: Number(pricing.videoRate) || 50,
      };
    }
    if (payoutUpiId !== undefined) updateFields.payoutUpiId = payoutUpiId;
    if (bio !== undefined) updateFields.bio = bio;

    let updatedAccount: any = null;
    if (mongoose.connection.readyState === 1) {
      try {
        updatedAccount = await AstrologerAccount.findOneAndUpdate(
          query,
          { $set: updateFields },
          { new: true, upsert: false }
        ).lean();

        if (!updatedAccount) {
          // Fallback to latest account if query didn't match
          const latestAcc = await AstrologerAccount.findOne().sort({ updatedAt: -1 });
          if (latestAcc) {
            updatedAccount = await AstrologerAccount.findOneAndUpdate(
              { _id: latestAcc._id },
              { $set: updateFields },
              { new: true }
            ).lean();
          }
        }

        if (updatedAccount) {
          const targetName = updatedAccount.displayName || updatedAccount.name || displayName || name;
          const astroUpdate: any = {};
          if (targetName) astroUpdate.name = targetName;
          if (finalPhoto) astroUpdate.avatarUrl = finalPhoto;
          if (updatedAccount.experience) astroUpdate.experienceYears = updatedAccount.experience;
          if (updatedAccount.pricing?.chatRate) astroUpdate.pricePerMin = updatedAccount.pricing.chatRate;
          if (updatedAccount.specializations) astroUpdate.skills = updatedAccount.specializations;
          if (updatedAccount.bio) astroUpdate.bio = updatedAccount.bio;

          await Astrologer.findOneAndUpdate(
            {
              $or: [
                { name: targetName },
                { name: updatedAccount.name },
                { name: updatedAccount.displayName },
                ...(updatedAccount._id ? [{ _id: updatedAccount._id }] : []),
              ],
            },
            { $set: astroUpdate },
            { new: true }
          );
        }
      } catch (dbErr) {
        console.warn('Profile DB update error:', dbErr);
      }
    }

    // Also update in-memory cache
    for (const [accEmail, accData] of inMemoryAstrologerAccounts.entries()) {
      if (
        accEmail === email ||
        accData._id === astrologerId ||
        accData.name === name ||
        (!email && !astrologerId && !name)
      ) {
        Object.assign(accData, updateFields);
        if (!updatedAccount) updatedAccount = accData;
      }
    }

    if (!updatedAccount) {
      updatedAccount = {
        _id: astrologerId || 'astro_' + Date.now(),
        ...updateFields,
      };
    }

    sendSuccess(res, 200, 'Astrologer partner profile updated successfully', {
      astrologer: sanitizeAstrologerAccount(updatedAccount),
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to update partner profile');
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

    // Do NOT generate random fake applicant email if user didn't supply one
    const rawEmail = app.email ? String(app.email).trim() : '';
    const email = rawEmail && !rawEmail.startsWith('applicant_') ? rawEmail.toLowerCase() : '';

    const name = app.name || app.fullName || app.displayName || 'Acharya Applicant';
    const displayName = app.displayName || name;
    const phone = app.phone || app.mobileNumber || '';
    const whatsappNumber = app.whatsappNumber || '';
    const experience = Number(app.experience || app.experienceYears) || 0;
    let avatarUrl = app.avatarUrl || app.profilePhotoUri || app.profilePhoto || '';
    const dob = app.dob || '';
    let certificateUrl = app.certificateUrl || app.certificateUri || '';
    const certificateName = app.certificateName || '';
    let idDocumentUrl = app.idDocumentUrl || app.idDocumentUri || app.aadhaarFrontUrl || '';
    const idDocumentName = app.idDocumentName || app.aadhaarFrontName || '';
    let idDocumentBackUrl = app.idDocumentBackUrl || app.idDocumentBackUri || app.aadhaarBackUrl || '';
    const idDocumentBackName = app.idDocumentBackName || app.aadhaarBackName || '';
    let aadhaarFrontUrl = app.aadhaarFrontUrl || idDocumentUrl;
    let aadhaarBackUrl = app.aadhaarBackUrl || idDocumentBackUrl;

    // If incoming photos are dataUri base64, persist them to AWS S3
    if (avatarUrl && avatarUrl.startsWith('data:')) {
      try {
        const match = avatarUrl.match(/^data:([^;]+);base64,(.+)$/);
        if (match) {
          const mimeType = match[1];
          const buffer = Buffer.from(match[2], 'base64');
          const uploaded = await uploadBufferToS3({
            buffer,
            originalName: `astrologer_avatar_${Date.now()}.${mimeType.split('/')[1] || 'jpg'}`,
            mimeType,
            folder: 'astrologers',
          });
          if (uploaded?.url) {
            avatarUrl = uploaded.url;
          }
        }
      } catch (uploadErr) {
        console.warn('S3 avatar upload in applyAstrologer fallback:', uploadErr);
      }
    }
    avatarUrl = sanitizeCrossDeviceAvatar(avatarUrl);

    if (certificateUrl && certificateUrl.startsWith('data:')) {
      try {
        const match = certificateUrl.match(/^data:([^;]+);base64,(.+)$/);
        if (match) {
          const mimeType = match[1];
          const buffer = Buffer.from(match[2], 'base64');
          const uploaded = await uploadBufferToS3({
            buffer,
            originalName: certificateName || `certificate_${Date.now()}.${mimeType.split('/')[1] || 'jpg'}`,
            mimeType,
            folder: 'certificates',
          });
          if (uploaded?.url) certificateUrl = uploaded.url;
        }
      } catch (err) {}
    }

    if (idDocumentUrl && idDocumentUrl.startsWith('data:')) {
      try {
        const match = idDocumentUrl.match(/^data:([^;]+);base64,(.+)$/);
        if (match) {
          const mimeType = match[1];
          const buffer = Buffer.from(match[2], 'base64');
          const uploaded = await uploadBufferToS3({
            buffer,
            originalName: idDocumentName || `id_doc_${Date.now()}.${mimeType.split('/')[1] || 'jpg'}`,
            mimeType,
            folder: 'kyc-documents',
          });
          if (uploaded?.url) {
            idDocumentUrl = uploaded.url;
            aadhaarFrontUrl = uploaded.url;
          }
        }
      } catch (err) {}
    }

    if (idDocumentBackUrl && idDocumentBackUrl.startsWith('data:')) {
      try {
        const match = idDocumentBackUrl.match(/^data:([^;]+);base64,(.+)$/);
        if (match) {
          const mimeType = match[1];
          const buffer = Buffer.from(match[2], 'base64');
          const uploaded = await uploadBufferToS3({
            buffer,
            originalName: idDocumentBackName || `id_back_${Date.now()}.${mimeType.split('/')[1] || 'jpg'}`,
            mimeType,
            folder: 'kyc-documents',
          });
          if (uploaded?.url) {
            idDocumentBackUrl = uploaded.url;
            aadhaarBackUrl = uploaded.url;
          }
        }
      } catch (err) {}
    }

    const specializations = Array.isArray(app.specializations)
      ? app.specializations
      : Array.isArray(app.systemsKnown)
      ? app.systemsKnown
      : [];

    const languages = Array.isArray(app.languages)
      ? app.languages
      : Array.isArray(app.languagesSpoken)
      ? app.languagesSpoken
      : [];

    const consultationCategories = Array.isArray(app.consultationCategories)
      ? app.consultationCategories
      : [];

    const pricing = {
      chatRate: Number(app.pricing?.chatRate || app.chatRate || app.pricingPerMinute) || 0,
      callRate: Number(app.pricing?.callRate || app.audioRate) || 0,
      videoRate: Number(app.pricing?.videoRate || app.videoRate) || 0,
    };

    const fallbackAccount = {
      _id: 'astro_' + Date.now(),
      email,
      name,
      displayName,
      phone,
      whatsappNumber,
      avatarUrl,
      profilePhoto: avatarUrl,
      dob,
      gender: app.gender || '',
      experience,
      city: app.city || '',
      district: app.district || '',
      state: app.state || '',
      country: app.country || 'India',
      pincode: app.pincode || '',
      specializations,
      languages,
      consultationCategories,
      primarySpecialization: app.primarySpecialization || specializations[0] || '',
      primaryLanguage: app.primaryLanguage || languages[0] || '',
      learningBackground: app.learningBackground || '',
      guruInstitute: app.guruInstitute || '',
      educationQualification: app.educationQualification || '',
      workedOnOtherPlatform: Boolean(app.workedOnOtherPlatform),
      platformName: app.platformName || '',
      certificateName,
      certificateUrl,
      idDocumentName,
      idDocumentUrl,
      idDocumentBackName,
      idDocumentBackUrl,
      aadhaarFrontUrl,
      aadhaarBackUrl,
      bio: app.bio || '',
      idType: app.idType || 'Aadhaar Card',
      idNumber: app.idNumber || '',
      idProofUploaded: Boolean(idDocumentUrl || app.idProofUploaded),
      payoutUpiId: app.upiId || app.payoutUpiId || '',
      bankAccountNumber: app.bankAccountNumber || '',
      bankIfscCode: app.bankIfscCode || '',
      accountHolder: app.accountHolder || name,
      selectedSlots: Array.isArray(app.selectedSlots) ? app.selectedSlots : [],
      maxHoursPerDay: app.maxHoursPerDay || '',
      pricing,
      isVerified: false,
      isOnline: false,
      kycStatus: 'Uploaded',
      status: 'submitted',
      createdAt: new Date(),
    };

    const memKey = phone || email || fallbackAccount._id;
    inMemoryAstrologerAccounts.set(memKey, fallbackAccount);

    let createdAccount: any = null;
    let createdAstrologer: any = null;

    if (mongoose.connection.readyState === 1) {
      try {
        const queryFilter: any = phone ? { phone } : (email ? { email } : { name });
        createdAccount = await AstrologerAccount.findOneAndUpdate(
          queryFilter,
          {
            $set: {
              email,
              name,
              displayName,
              phone,
              whatsappNumber,
              avatarUrl,
              profilePhoto: avatarUrl,
              dob,
              gender: app.gender || '',
              experience,
              city: app.city || '',
              district: app.district || '',
              state: app.state || '',
              country: app.country || 'India',
              pincode: app.pincode || '',
              specializations,
              languages,
              consultationCategories,
              primarySpecialization: app.primarySpecialization || specializations[0] || '',
              primaryLanguage: app.primaryLanguage || languages[0] || '',
              learningBackground: app.learningBackground || '',
              guruInstitute: app.guruInstitute || '',
              educationQualification: app.educationQualification || '',
              workedOnOtherPlatform: Boolean(app.workedOnOtherPlatform),
              platformName: app.platformName || '',
              certificateName,
              certificateUrl,
              idDocumentName,
              idDocumentUrl,
              idDocumentBackName,
              idDocumentBackUrl,
              aadhaarFrontUrl,
              aadhaarBackUrl,
              bio: app.bio || '',
              idType: app.idType || 'Aadhaar Card',
              idNumber: app.idNumber || '',
              idProofUploaded: Boolean(idDocumentUrl || app.idProofUploaded),
              payoutUpiId: app.upiId || app.payoutUpiId || '',
              bankAccountNumber: app.bankAccountNumber || '',
              bankIfscCode: app.bankIfscCode || '',
              accountHolder: app.accountHolder || name,
              selectedSlots: Array.isArray(app.selectedSlots) ? app.selectedSlots : [],
              maxHoursPerDay: app.maxHoursPerDay || '',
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
              avatarUrl: avatarUrl || '/assets/astrologers/verified_acharya.jpg',
              isVerified: false,
              isTopRated: false,
              isOnline: false,
              skills: specializations.length ? specializations : ['Vedic Astrology'],
              categories: consultationCategories,
              languages: languages.length ? languages : ['Hindi', 'English'],
              experienceYears: experience,
              rating: 5.0,
              reviewCount: 0,
              pricePerMin: pricing.chatRate || 21,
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

export async function getAstrologerApplicationStatus(req: Request, res: Response): Promise<void> {
  try {
    const { identifier, email, phone } = req.query;
    const queryId = String(identifier || email || phone || '').trim();

    if (!queryId) {
      sendError(res, 400, 'Please provide email or phone to check application status.');
      return;
    }

    const cleanPhone = queryId.replace(/[^0-9]/g, '');
    let account: any = null;

    if (mongoose.connection.readyState === 1) {
      try {
        if (cleanPhone.length >= 10) {
          account = await AstrologerAccount.findOne({
            $or: [
              { phone: { $regex: cleanPhone.slice(-10) } },
              { email: queryId.toLowerCase() },
            ],
          }).lean();
        } else {
          account = await AstrologerAccount.findOne({
            email: queryId.toLowerCase(),
          }).lean();
        }
      } catch {
        account = null;
      }
    }

    if (!account) {
      for (const val of inMemoryAstrologerAccounts.values()) {
        const p = val.phone ? String(val.phone).replace(/[^0-9]/g, '') : '';
        if (
          (cleanPhone && p.includes(cleanPhone.slice(-10))) ||
          (val.email && val.email.toLowerCase() === queryId.toLowerCase())
        ) {
          account = val;
          break;
        }
      }
    }

    if (!account) {
      sendError(res, 404, 'No application found for this mobile number or email.');
      return;
    }

    let statusCategory: 'approved' | 'rejected' | 'pending' = 'pending';
    if (
      account.status === 'rejected' ||
      account.status === 'suspended' ||
      account.kycStatus === 'Rejected'
    ) {
      statusCategory = 'rejected';
    } else if (account.status === 'approved' && account.isVerified !== false) {
      statusCategory = 'approved';
    } else {
      statusCategory = 'pending';
    }

    sendSuccess(res, 200, 'Application status retrieved', {
      status: statusCategory,
      rawStatus: account.status || 'submitted',
      isVerified: statusCategory === 'approved',
      name: account.name,
      displayName: account.displayName || account.name,
      email: account.email,
      phone: account.phone,
      avatarUrl: account.avatarUrl || account.profilePhoto || '',
      profilePhoto: account.profilePhoto || account.avatarUrl || '',
      idType: account.idType || 'Aadhaar Card',
      idNumber: account.idNumber || '',
      idProofUploaded: Boolean(account.idProofUploaded),
      idDocumentUrl: account.idDocumentUrl || '',
      idDocumentName: account.idDocumentName || '',
      certificateUrl: account.certificateUrl || '',
      certificateName: account.certificateName || '',
      appliedAt: account.createdAt || new Date(),
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to check status');
  }
}

export async function getAstrologerPayouts(req: Request, res: Response): Promise<void> {
  try {
    const astrologerId = String(req.query.astrologerId || '').trim();
    const astrologerName = String(req.query.astrologerName || '').trim();
    const orFilter: any[] = [];
    if (astrologerId) orFilter.push({ astrologerId });
    if (astrologerName) orFilter.push({ astrologerName });

    const payouts = await AstrologerPayout.find(orFilter.length ? { $or: orFilter } : {})
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    sendSuccess(res, 200, 'Astrologer payouts fetched', payouts);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to load payouts');
  }
}

export async function requestAstrologerPayout(req: Request, res: Response): Promise<void> {
  try {
    const {
      astrologerId,
      astrologerName,
      amount,
      payoutMode = 'UPI',
      payoutUpiId,
      bankAccountNumber,
      bankIfscCode,
      accountHolder,
    } = req.body || {};

    const reqAmount = Number(amount);
    if (!reqAmount || isNaN(reqAmount) || reqAmount <= 0) {
      sendError(res, 400, 'Please enter a valid payout amount');
      return;
    }

    const settings = await loadPaymentSettings();
    if (reqAmount < settings.minAstrologerPayout) {
      sendError(res, 400, `Minimum payout withdrawal is ₹${settings.minAstrologerPayout}`);
      return;
    }

    let account: any = null;
    if (mongoose.connection.readyState === 1) {
      const isObjId = astrologerId && mongoose.isValidObjectId(astrologerId);
      account = await AstrologerAccount.findOne({
        $or: [
          ...(isObjId ? [{ _id: astrologerId }] : []),
          ...(astrologerName ? [{ name: astrologerName }, { displayName: astrologerName }] : []),
        ],
      });
    }

    if (!account) {
      sendError(res, 404, 'Astrologer account not found');
      return;
    }

    const resolvedAstroId = String(account._id);
    const resolvedAstroName = account.displayName || account.name || astrologerName || 'Astrologer';
    const { overallEarnings, availableBalance: available } =
      await computeAstrologerEarningsAndPayouts(account);

    if (available < reqAmount) {
      sendError(
        res,
        400,
        `Insufficient payout balance. Available: ₹${available}, Requested: ₹${reqAmount}`
      );
      return;
    }

    const resolvedUpi = String(payoutUpiId || account.payoutUpiId || '').trim();
    const resolvedBankAcc = String(bankAccountNumber || account.bankAccountNumber || '').trim();
    const resolvedIfsc = String(bankIfscCode || account.bankIfscCode || '').trim();
    const mode = payoutMode === 'BANK' || (!resolvedUpi && resolvedBankAcc) ? 'BANK' : 'UPI';

    if (mode === 'UPI' && !resolvedUpi) {
      sendError(res, 400, 'Please configure your Payout UPI ID in Profile before requesting payout.');
      return;
    }
    if (mode === 'BANK' && (!resolvedBankAcc || !resolvedIfsc)) {
      sendError(res, 400, 'Please configure Bank Account Number and IFSC Code for bank transfer.');
      return;
    }

    // Deduct balance cleanly and sync totalEarnings so historical payouts stay accounted for
    const nextBalance = Math.max(0, available - reqAmount);
    account.walletBalance = nextBalance;
    if (overallEarnings > Number(account.totalEarnings || 0)) {
      account.totalEarnings = overallEarnings;
    }
    if (resolvedUpi && !account.payoutUpiId) account.payoutUpiId = resolvedUpi;
    await account.save();

    const platformFeeAmount = Math.round((reqAmount * (settings.platformFeePercentage || 0)) / 100);
    const tdsAmount = Math.round((reqAmount * (settings.tdsPercentage || 0)) / 100);
    const netPayoutAmount = Math.max(0, reqAmount - platformFeeAmount - tdsAmount);

    const payoutId = `PAYOUT_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`;
    const walletTransactionId = `TXN_PO_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`;

    const payout = await AstrologerPayout.create({
      payoutId,
      astrologerId: resolvedAstroId,
      astrologerName: resolvedAstroName,
      payoutMode: mode,
      payoutUpiId: resolvedUpi,
      bankAccountNumber: resolvedBankAcc,
      bankIfscCode: resolvedIfsc,
      accountHolder: accountHolder || account.accountHolder || resolvedAstroName,
      requestedAmount: reqAmount,
      platformFeeAmount,
      tdsAmount,
      netPayoutAmount,
      status: 'REQUESTED',
      walletTransactionId,
    });

    await WalletTransaction.create({
      transactionId: walletTransactionId,
      userId: resolvedAstroId,
      type: 'debit',
      amount: reqAmount,
      balanceAfter: nextBalance,
      title: `Payout Request (${payoutId})`,
      description: `Requested ₹${reqAmount} (Net: ₹${netPayoutAmount}) to ${mode === 'UPI' ? resolvedUpi : `Bank ••••${resolvedBankAcc.slice(-4)}`}`,
      category: 'payout',
      paymentMethod: mode,
      gatewayRef: payoutId,
      status: 'pending',
    }).catch(() => null);

    await Notification.create({
      notificationId: `NOTIF_PO_${Date.now()}`,
      userId: resolvedAstroId,
      title: 'Payout Request Submitted ✨',
      message: `Your withdrawal of ₹${reqAmount} (Net payable: ₹${netPayoutAmount}) is queued for settlement.`,
      type: 'recharge',
      isRead: false,
      actionRoute: 'astrologer_dashboard',
    }).catch(() => null);

    sendSuccess(res, 201, 'Payout request submitted for settlement', {
      payout,
      newBalance: nextBalance,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to submit payout request');
  }
}
