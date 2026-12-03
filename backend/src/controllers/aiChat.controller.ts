import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { AiChatSession } from '../models/aiChatSession.model';
import Astrologer from '../models/astrologer.model';
import UserProfile from '../models/userProfile.model';
import WalletTransaction from '../models/walletTransaction.model';
import sseService from '../services/sseService';
import { AstrologyApiService } from '../services/astrologyApi.service';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { formatISTTime } from '../utils/timeUtils';

const GREETING_BY_LANG: Record<string, (astroName: string) => string> = {
  hi: (n) => `नमस्ते 🙏\nमैं ${n} हूँ, आपका वैदिक AI ज्योतिष मार्गदर्शक। आज मैं आपके जीवन, करियर, प्रेम या कुंडली से जुड़े किस प्रश्न में सहायता कर सकता हूँ?`,
  bn: (n) => `নমস্কার 🙏\nআমি ${n}, আপনার বৈদিক AI জ্যোতিষ পথপ্রদর্শক। আজ আপনার জীবন, কর্মজীবন বা সম্পর্ক নিয়ে কীভাবে সাহায্য করতে পারি?`,
  te: (n) => `నమస్తే 🙏\nనేను ${n}, మీ వేద AI జ్యోతిష మార్గదర్శకుడిని. ఈరోజు మీ జీవితం, కెరీర్ లేదా సంబంధాల గురించి ఏమి తెలుసుకోవాలనుకుంటున్నారు?`,
  ta: (n) => `வணக்கம் 🙏\nநான் ${n}, உங்கள் வேத AI ஜோதிட வழிகாட்டி. இன்று உங்கள் வாழ்க்கை, தொழில் அல்லது உறவுகள் குறித்து எப்படி உதவலாம்?`,
  en: (n) => `Namaste 🙏\nI am ${n}, your Vedic AI guide powered by AstrologyAPI. How may I illuminate your life path today?`,
};

function buildInitialMessages(astrologerName: string, language = 'English') {
  const code = AstrologyApiService.mapLanguageCode(language);
  const fn = GREETING_BY_LANG[code] || GREETING_BY_LANG.en;
  return [
    {
      id: 'm_welcome_1',
      sender: 'ai' as const,
      text: fn(astrologerName),
      time: formatISTTime(new Date()),
      timestamp: new Date(),
      source: 'system_greeting',
    },
  ];
}

function evaluateProfileCompleteness(profile: any, reqBirth?: any) {
  const hasFullName = Boolean((reqBirth?.name && String(reqBirth.name).trim()) || (profile?.fullName && String(profile.fullName).trim()));
  const hasGender = Boolean((reqBirth?.gender && String(reqBirth.gender).trim()) || (profile?.gender && String(profile.gender).trim()));
  const hasDob = Boolean((reqBirth?.dateOfBirth && String(reqBirth.dateOfBirth).trim()) || (profile?.dateOfBirth && String(profile.dateOfBirth).trim()));
  const hasBirthTime = Boolean((reqBirth?.birthTime && String(reqBirth.birthTime).trim()) || (profile?.birthTime && String(profile.birthTime).trim()));
  const hasBirthCity = Boolean((reqBirth?.city && String(reqBirth.city).trim()) || (profile?.birthPlace?.city && String(profile.birthPlace.city).trim()));

  return {
    isComplete: hasFullName && hasGender && hasDob && hasBirthTime && hasBirthCity,
    missing: {
      fullName: !hasFullName,
      gender: !hasGender,
      dateOfBirth: !hasDob,
      birthTime: !hasBirthTime,
      birthPlaceCity: !hasBirthCity,
    },
  };
}

async function resolveUserContext(userId: string, bodyBirth?: any, bodyName?: string) {
  let profile: any = null;
  if (mongoose.connection.readyState === 1 && userId) {
    try {
      profile = await UserProfile.findOne({ userId }).lean();
    } catch {}
  }

  const name = bodyBirth?.name || bodyName || profile?.fullName || 'Devotee';
  const phone = profile?.mobileNumber || '';
  const gender = bodyBirth?.gender || profile?.gender || 'Male';
  const dob = bodyBirth?.dateOfBirth || profile?.dateOfBirth || '1995-10-15';
  const birthTime = bodyBirth?.birthTime || profile?.birthTime || '10:30';
  const birthPeriod = bodyBirth?.birthPeriod || profile?.birthPeriod || 'AM';
  const city = bodyBirth?.city || profile?.birthPlace?.city || 'Varanasi';
  const state = bodyBirth?.state || profile?.birthPlace?.state || '';
  const country = bodyBirth?.country || profile?.birthPlace?.country || 'India';

  return {
    profile,
    userName: name,
    userPhone: phone,
    birthDetails: {
      name,
      dateOfBirth: dob,
      birthTime,
      birthPeriod,
      city,
      state,
      country,
      gender,
    },
  };
}

async function resolveAstrologerRate(astrologerName: string, requestedRate?: unknown): Promise<number> {
  if (mongoose.connection.readyState === 1 && astrologerName) {
    try {
      const astro = await Astrologer.findOne({ name: astrologerName }).lean();
      if (astro) {
        if (astro.isFree || Number(astro.pricePerMin) === 0) return 0;
        if (Number(astro.pricePerMin) > 0) return Number(astro.pricePerMin);
      }
    } catch {}
  }
  const numericReq = Number(requestedRate);
  if (Number.isFinite(numericReq) && numericReq >= 0) return numericReq;
  return 15;
}

export async function getAiChatSession(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req.query.userId as string) || 'default_user';
    const astrologerName = ((req.query.astrologerName as string) || 'Rishi Vedant').trim();
    const astrologerSpecialty = ((req.query.astrologerSpecialty as string) || 'Vedic Astrology & Kundli AI').trim();
    const language = ((req.query.language as string) || 'English').trim();

    const [ctx, resolvedRate] = await Promise.all([
      resolveUserContext(userId),
      resolveAstrologerRate(astrologerName, req.query.ratePerMin),
    ]);
    let session: any = null;

    if (mongoose.connection.readyState === 1) {
      try {
        session = await AiChatSession.findOne({ userId, astrologerName }).lean();
        if (!session && astrologerName === 'Rishi Vedant') {
          session = await AiChatSession.findOne({
            userId,
            $or: [{ astrologerName: { $exists: false } }, { astrologerName: '' }],
          })
            .sort({ updatedAt: -1 })
            .lean();
        }
        if (!session) {
          session = await AiChatSession.create({
            userId,
            userName: ctx.userName,
            userPhone: ctx.userPhone,
            astrologerName,
            astrologerSpecialty,
            language,
            birthDetails: ctx.birthDetails,
            freeTrialDurationSeconds: 120,
            secondsUsed: 0,
            ratePerMin: resolvedRate,
            paidSecondsUsed: 0,
            billedMinutes: 0,
            totalBilled: 0,
            billingStatus: 'free_trial',
            isUnlocked: false,
            unlockPrice: 19,
            totalMessagesCount: 1,
            lastMessageAt: new Date(),
            messages: buildInitialMessages(astrologerName, language),
          });
        } else if (session.ratePerMin !== resolvedRate && req.query.ratePerMin !== undefined) {
          await AiChatSession.findByIdAndUpdate(session._id, { ratePerMin: resolvedRate }).catch(() => null);
          session.ratePerMin = resolvedRate;
        }
      } catch {}
    }

    if (!session) {
      session = {
        userId,
        userName: ctx.userName,
        userPhone: ctx.userPhone,
        astrologerName,
        astrologerSpecialty,
        language,
        birthDetails: ctx.birthDetails,
        freeTrialDurationSeconds: 120,
        secondsUsed: 0,
        ratePerMin: resolvedRate,
        paidSecondsUsed: 0,
        billedMinutes: 0,
        totalBilled: 0,
        billingStatus: 'free_trial',
        isUnlocked: false,
        unlockPrice: 19,
        totalMessagesCount: 1,
        messages: buildInitialMessages(astrologerName, language),
      };
    }

    const sessionObj = session && typeof session.toObject === 'function' ? session.toObject() : session;
    const freeTotal = sessionObj.freeTrialDurationSeconds || 120;
    const secondsUsed = Number(sessionObj.secondsUsed) || 0;
    const freeTrialConsumed =
      secondsUsed >= freeTotal ||
      sessionObj.billingStatus === 'active_paid' ||
      sessionObj.billingStatus === 'paused_low_balance' ||
      sessionObj.billingStatus === 'ended' ||
      (Number(sessionObj.paidSecondsUsed) || 0) > 0 ||
      (Number(sessionObj.billedMinutes) || 0) > 0;
    const remainingSeconds = freeTrialConsumed ? 0 : Math.max(0, freeTotal - secondsUsed);
    const profileStatus = evaluateProfileCompleteness(ctx.profile);

    sendSuccess(res, 200, 'AI Chat session retrieved', {
      ...sessionObj,
      secondsUsed: freeTrialConsumed ? Math.max(freeTotal, secondsUsed) : secondsUsed,
      freeTrialConsumed,
      profileIncomplete: !profileStatus.isComplete,
      missingProfile: profileStatus.missing,
      ratePerMin: typeof sessionObj.ratePerMin === 'number' ? sessionObj.ratePerMin : resolvedRate,
      remainingSeconds,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch AI chat session');
  }
}

export async function sendChatMessage(req: Request, res: Response): Promise<void> {
  try {
    const {
      message,
      userId = 'default_user',
      astrologerName = 'Rishi Vedant',
      astrologerSpecialty = 'Vedic Astrology & Kundli AI',
      language = 'English',
      birthDetails: reqBirth,
      userName: reqUserName,
      elapsedSeconds,
      paidSeconds,
      paidSessionConfirmed = false,
      ratePerMin: reqRatePerMin,
    } = req.body;

    if (!message || String(message).trim().length === 0) {
      sendError(res, 400, 'Message cannot be empty');
      return;
    }

    const cleanAstro = String(astrologerName || 'Rishi Vedant').trim();
    const [ctx, resolvedRate] = await Promise.all([
      resolveUserContext(userId, reqBirth, reqUserName),
      resolveAstrologerRate(cleanAstro, reqRatePerMin),
    ]);

    const profileStatus = evaluateProfileCompleteness(ctx.profile, reqBirth);
    if (!profileStatus.isComplete) {
      sendError(
        res,
        422,
        'Please complete your profile details (Full Name, Gender, Date of Birth, Birth Time, and Birth Place) before starting an AI astrology consultation.',
        {
          code: 'PROFILE_INCOMPLETE',
          missing: profileStatus.missing,
        }
      );
      return;
    }

    let session: any = null;
    if (mongoose.connection.readyState === 1) {
      try {
        session = await AiChatSession.findOne({ userId, astrologerName: cleanAstro });
      } catch {}
    }

    if (!session) {
      session = new AiChatSession({
        userId,
        userName: ctx.userName,
        userPhone: ctx.userPhone,
        astrologerName: cleanAstro,
        astrologerSpecialty,
        language,
        birthDetails: ctx.birthDetails,
        freeTrialDurationSeconds: 120,
        secondsUsed: 0,
        ratePerMin: resolvedRate,
        paidSecondsUsed: 0,
        billedMinutes: 0,
        totalBilled: 0,
        billingStatus: 'free_trial',
        isUnlocked: false,
        unlockPrice: 19,
        messages: buildInitialMessages(cleanAstro, language),
      });
    }

    // Keep user metadata fresh
    session.userName = ctx.userName || session.userName;
    session.userPhone = ctx.userPhone || session.userPhone;
    session.language = language || session.language;
    session.ratePerMin = resolvedRate;
    if (reqBirth) {
      session.birthDetails = { ...session.birthDetails, ...ctx.birthDetails };
    }

    // Sync free trial & paid timers if client passed elapsed time (never rewind consumed trial)
    const freeDuration = session.freeTrialDurationSeconds || 120;
    const alreadyConsumedTrial =
      (Number(session.secondsUsed) || 0) >= freeDuration ||
      session.billingStatus === 'ended' ||
      session.billingStatus === 'active_paid' ||
      session.billingStatus === 'paused_low_balance' ||
      (Number(session.paidSecondsUsed) || 0) > 0 ||
      (Number(session.billedMinutes) || 0) > 0;

    if (alreadyConsumedTrial) {
      session.secondsUsed = Math.max(session.secondsUsed || 0, freeDuration);
    } else if (typeof elapsedSeconds === 'number' && !Number.isNaN(elapsedSeconds)) {
      session.secondsUsed = Math.max(
        session.secondsUsed || 0,
        Math.min(freeDuration, Math.round(elapsedSeconds))
      );
    }

    const numericPaidSecs = typeof paidSeconds === 'number' && !Number.isNaN(paidSeconds) ? Math.max(0, Math.round(paidSeconds)) : 0;
    const freeTrialOver = !session.isUnlocked && session.secondsUsed >= freeDuration;

    if (freeTrialOver) {
      const cycleActivated =
        session.billingStatus === 'active_paid' ||
        Boolean(paidSessionConfirmed) ||
        numericPaidSecs > 0;

      if (!cycleActivated) {
        await session.save().catch(() => null);
        const pausedObj = typeof session.toObject === 'function' ? session.toObject() : session;
        sendSuccess(res, 200, 'Paid session confirmation required to continue AI consultation.', {
          session: pausedObj,
          requiresPaidSession: true,
          trialExpired: true,
          remainingSeconds: 0,
          ratePerMin: resolvedRate,
          reply: {
            id: 'm_paid_req_' + Date.now(),
            sender: 'ai',
            text:
              resolvedRate > 0
                ? `Your free 2 minutes with ${cleanAstro} are complete. Please start a paid session (₹${resolvedRate}/min) to continue chatting.`
                : `Your free 2 minutes with ${cleanAstro} are complete. Please confirm to continue your session.`,
            time: formatISTTime(new Date()),
          },
        });
        return;
      }

      if (session.billingStatus === 'ended') {
        session.paidCycle = (Number(session.paidCycle) || 1) + 1;
        session.currentCycleMinutes = 0;
        session.currentCycleBilled = 0;
      }

      if (resolvedRate > 0 && mongoose.connection.readyState === 1 && (Number(session.currentCycleMinutes) || 0) === 0) {
        const walletBal = Math.max(0, Number(ctx.profile?.walletBalance) || 0);
        if (walletBal < resolvedRate) {
          session.billingStatus = 'paused_low_balance';
          await session.save().catch(() => null);
          const pausedObj = typeof session.toObject === 'function' ? session.toObject() : session;
          sendSuccess(res, 200, 'Wallet balance low for paid AI session.', {
            session: pausedObj,
            insufficientCredits: true,
            trialExpired: true,
            remainingSeconds: 0,
            ratePerMin: resolvedRate,
            reply: {
              id: 'm_low_bal_' + Date.now(),
              sender: 'ai',
              text: `Your first 2 free minutes are complete. Please recharge at least ₹${resolvedRate} in your Rudhvi Wallet to continue at ₹${resolvedRate}/min.`,
              time: formatISTTime(new Date()),
            },
          });
          return;
        }
      }

      if (numericPaidSecs > 0) {
        session.paidSecondsUsed = Math.max(session.paidSecondsUsed || 0, numericPaidSecs);
      }
      if (!session.paidStartedAt) session.paidStartedAt = new Date();
      session.billingStatus = 'active_paid';
    }

    const now = new Date();
    const timeStr = formatISTTime(now);
    const cleanText = String(message).trim();

    const userMsg = {
      id: 'm_' + Date.now(),
      sender: 'user' as const,
      text: cleanText,
      time: timeStr,
      timestamp: now,
      source: 'user',
    };
    session.messages.push(userMsg);

    // Resolve birth coordinates and call AstrologyAPI AI Chat
    const birth = session.birthDetails || ctx.birthDetails;
    const birthParams = await AstrologyApiService.resolveBirthInput(
      birth.dateOfBirth || '1995-10-15',
      birth.birthTime || '10:30',
      birth.birthPeriod || 'AM',
      { city: birth.city || 'Varanasi', state: birth.state, country: birth.country }
    );

    const chatRes = await AstrologyApiService.askAiAstrologer({
      query: cleanText,
      sid: session.externalSid || '',
      language,
      name: birth.name || ctx.userName,
      gender: birth.gender,
      birthParams,
      place: birth.city || 'Varanasi',
      country: birth.country || 'India',
      astrologerName: cleanAstro,
      ap: 'KUNDLI',
      ac: 'VEDIC',
      ep: 'STANDARD',
    });

    if (chatRes.sessionId) {
      session.externalSid = chatRes.sessionId;
    }
    session.apiSource = chatRes.source;

    const aiMsg = {
      id: 'm_' + (Date.now() + 1),
      sender: 'ai' as const,
      text: chatRes.reply,
      time: formatISTTime(new Date()),
      timestamp: new Date(Date.now() + 300),
      source: chatRes.source,
      externalMessageId: chatRes.messageId ? String(chatRes.messageId) : '',
    };
    session.messages.push(aiMsg);
    session.totalMessagesCount = session.messages.length;
    session.lastMessageAt = new Date();

    if (!session.isUnlocked && typeof elapsedSeconds !== 'number') {
      session.secondsUsed = Math.min(session.freeTrialDurationSeconds, (session.secondsUsed || 0) + 20);
    }

    await session.save().catch(() => null);

    const savedSessionObj = typeof session.toObject === 'function' ? session.toObject() : session;
    const remainingSeconds = savedSessionObj.isUnlocked
      ? 9999
      : Math.max(0, (savedSessionObj.freeTrialDurationSeconds || 120) - (savedSessionObj.secondsUsed || 0));

    sendSuccess(res, 200, 'Message sent successfully', {
      session: savedSessionObj,
      reply: aiMsg,
      remainingSeconds,
      trialExpired: !savedSessionObj.isUnlocked && savedSessionObj.secondsUsed >= savedSessionObj.freeTrialDurationSeconds,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to send message');
  }
}

export async function unlockAiChatSession(req: Request, res: Response): Promise<void> {
  try {
    const {
      userId = 'default_user',
      astrologerName = 'Rishi Vedant',
      deductFromWallet = false,
    } = req.body;

    const unlockPrice = 19;
    let newWalletBalance: number | undefined;

    if (deductFromWallet && mongoose.connection.readyState === 1) {
      const profile = await UserProfile.findOne({ userId });
      if (!profile || (profile.walletBalance ?? 0) < unlockPrice) {
        sendError(
          res,
          400,
          `Insufficient wallet balance. Please recharge at least ₹${unlockPrice} to unlock unlimited AI consultation.`
        );
        return;
      }

      const updatedProfile = await UserProfile.findOneAndUpdate(
        { userId, walletBalance: { $gte: unlockPrice } },
        { $inc: { walletBalance: -unlockPrice } },
        { new: true }
      ).lean();

      if (!updatedProfile) {
        sendError(res, 400, 'Insufficient wallet balance to unlock AI chat.');
        return;
      }

      newWalletBalance = updatedProfile.walletBalance ?? 0;

      await WalletTransaction.create({
        transactionId: `TXN_AI_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        userId,
        type: 'debit',
        amount: unlockPrice,
        balanceAfter: newWalletBalance,
        title: `AI Consultation Unlock (${astrologerName})`,
        description: `Unlocked unlimited AI astrology chat with ${astrologerName}`,
        category: 'consultation',
        paymentMethod: 'wallet',
        status: 'completed',
      }).catch(() => null);

      sseService.notifyUser(userId, {
        type: 'balance_updated',
        walletBalance: newWalletBalance,
      }).catch(() => null);
    }

    let session: any = null;
    if (mongoose.connection.readyState === 1) {
      try {
        session = await AiChatSession.findOneAndUpdate(
          { userId, astrologerName },
          { $set: { isUnlocked: true } },
          { upsert: true, new: true }
        );
      } catch {
        session = { userId, astrologerName, isUnlocked: true, unlockPrice };
      }
    } else {
      session = { userId, astrologerName, isUnlocked: true, unlockPrice };
    }

    const unlockedObj = session && typeof session.toObject === 'function' ? session.toObject() : session;

    sendSuccess(res, 200, 'AI Chat session unlocked successfully', {
      isUnlocked: true,
      unlockPrice,
      walletBalance: newWalletBalance,
      session: unlockedObj,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to unlock AI chat session');
  }
}

export async function syncAiChatTrial(req: Request, res: Response): Promise<void> {
  try {
    const {
      userId = 'default_user',
      astrologerName = 'Rishi Vedant',
      astrologerSpecialty = 'Vedic Astrology & Kundli AI',
      language = 'English',
      freeSecondsUsed = 0,
      ratePerMin: reqRatePerMin,
    } = req.body;

    const cleanAstro = String(astrologerName || 'Rishi Vedant').trim();
    const rate = await resolveAstrologerRate(cleanAstro, reqRatePerMin);
    const freeSecs = Math.min(120, Math.max(0, Math.round(Number(freeSecondsUsed) || 0)));

    let session: any = null;
    if (mongoose.connection.readyState === 1) {
      session = await AiChatSession.findOne({ userId, astrologerName: cleanAstro });
      if (!session) {
        const ctx = await resolveUserContext(userId);
        session = new AiChatSession({
          userId,
          userName: ctx.userName,
          userPhone: ctx.userPhone,
          astrologerName: cleanAstro,
          astrologerSpecialty,
          language,
          birthDetails: ctx.birthDetails,
          freeTrialDurationSeconds: 120,
          secondsUsed: freeSecs,
          ratePerMin: rate,
          billingStatus: freeSecs >= 120 ? 'paused_low_balance' : 'free_trial',
          messages: buildInitialMessages(cleanAstro, language),
          totalMessagesCount: 1,
        });
      } else {
        session.secondsUsed = Math.max(Number(session.secondsUsed) || 0, freeSecs);
        session.ratePerMin = rate;
      }
      await session.save().catch(() => null);
    }

    const freeTotal = session?.freeTrialDurationSeconds || 120;
    const totalUsed = Math.max(Number(session?.secondsUsed) || 0, freeSecs);
    sendSuccess(res, 200, 'Trial progress synced', {
      secondsUsed: totalUsed,
      remainingSeconds: Math.max(0, freeTotal - totalUsed),
      freeTrialConsumed: totalUsed >= freeTotal,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to sync AI chat trial progress');
  }
}

export async function startPaidAiChatSession(req: Request, res: Response): Promise<void> {
  try {
    const {
      userId = 'default_user',
      astrologerName = 'Rishi Vedant',
      astrologerSpecialty = 'Vedic Astrology & Kundli AI',
      language = 'English',
      ratePerMin: reqRatePerMin,
    } = req.body;

    const cleanAstro = String(astrologerName || 'Rishi Vedant').trim();
    const rate = await resolveAstrologerRate(cleanAstro, reqRatePerMin);

    let session: any = null;
    if (mongoose.connection.readyState === 1) {
      session = await AiChatSession.findOne({ userId, astrologerName: cleanAstro });
      if (!session) {
        const ctx = await resolveUserContext(userId);
        session = new AiChatSession({
          userId,
          userName: ctx.userName,
          userPhone: ctx.userPhone,
          astrologerName: cleanAstro,
          astrologerSpecialty,
          language,
          birthDetails: ctx.birthDetails,
          freeTrialDurationSeconds: 120,
          secondsUsed: 120,
          ratePerMin: rate,
          messages: buildInitialMessages(cleanAstro, language),
          totalMessagesCount: 1,
        });
      }

      if (rate > 0) {
        const profile = await UserProfile.findOne({ userId }).lean();
        const walletBal = Math.max(0, Number(profile?.walletBalance) || 0);
        if (walletBal < rate) {
          session.secondsUsed = Math.max(Number(session.secondsUsed) || 0, 120);
          session.billingStatus = 'paused_low_balance';
          await session.save().catch(() => null);
          sendError(
            res,
            402,
            `Insufficient wallet balance. Please recharge at least ₹${rate} to start a paid AI session.`,
            { insufficientCredits: true, ratePerMin: rate, walletBalance: walletBal }
          );
          return;
        }
      }

      if (session.billingStatus === 'ended') {
        session.paidCycle = (Number(session.paidCycle) || 1) + 1;
        session.currentCycleMinutes = 0;
        session.currentCycleBilled = 0;
      } else if (!session.paidCycle) {
        session.paidCycle = 1;
      }

      session.secondsUsed = Math.max(Number(session.secondsUsed) || 0, 120);
      session.ratePerMin = rate;
      session.billingStatus = 'active_paid';
      if (!session.paidStartedAt) session.paidStartedAt = new Date();
      await session.save().catch(() => null);
    }

    const sessionObj = session && typeof session.toObject === 'function' ? session.toObject() : session;
    sendSuccess(res, 200, 'Paid AI chat session started', {
      session: sessionObj,
      ratePerMin: rate,
      paidCycle: sessionObj?.paidCycle || 1,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to start paid AI session');
  }
}

export async function deductAiChatMinute(req: Request, res: Response): Promise<void> {
  try {
    const {
      userId = 'default_user',
      astrologerName = 'Rishi Vedant',
      paidSeconds = 60,
      ratePerMin: reqRatePerMin,
    } = req.body;

    const cleanAstro = String(astrologerName || 'Rishi Vedant').trim();
    const rate = await resolveAstrologerRate(cleanAstro, reqRatePerMin);

    let session: any = null;
    if (mongoose.connection.readyState === 1) {
      session = await AiChatSession.findOne({ userId, astrologerName: cleanAstro });
      if (!session) {
        session = new AiChatSession({
          userId,
          astrologerName: cleanAstro,
          freeTrialDurationSeconds: 120,
          secondsUsed: 120,
          ratePerMin: rate,
          paidSecondsUsed: 0,
          billedMinutes: 0,
          totalBilled: 0,
          paidCycle: 1,
          currentCycleMinutes: 0,
          currentCycleBilled: 0,
          billingStatus: 'active_paid',
          paidStartedAt: new Date(),
        });
      }
    }

    const numericPaidSecs = Math.max(1, Math.round(Number(paidSeconds) || 60));
    if (session) {
      if (session.billingStatus === 'ended') {
        session.paidCycle = (Number(session.paidCycle) || 1) + 1;
        session.currentCycleMinutes = 0;
        session.currentCycleBilled = 0;
        session.paidSecondsUsed = numericPaidSecs;
      } else {
        session.paidSecondsUsed = Math.max(session.paidSecondsUsed || 0, numericPaidSecs);
      }
      session.secondsUsed = Math.max(session.secondsUsed || 0, session.freeTrialDurationSeconds || 120);
      session.ratePerMin = rate;
      if (!session.paidStartedAt) session.paidStartedAt = new Date();
    }

    const targetCycleMinutes = Math.max(1, Math.ceil(numericPaidSecs / 60));
    const alreadyCycleMins = Math.max(0, Number(session?.currentCycleMinutes) || 0);
    const minsToCharge = Math.max(0, targetCycleMinutes - alreadyCycleMins);

    let walletBalance: number | undefined;

    if (rate > 0 && minsToCharge > 0 && mongoose.connection.readyState === 1 && userId) {
      const amountToDebit = minsToCharge * rate;
      const updatedProfile = await UserProfile.findOneAndUpdate(
        { userId, walletBalance: { $gte: amountToDebit } },
        { $inc: { walletBalance: -amountToDebit } },
        { new: true }
      ).lean();

      if (!updatedProfile) {
        if (session) {
          session.billingStatus = 'paused_low_balance';
          await session.save().catch(() => null);
        }
        sendError(
          res,
          402,
          `Devotee wallet balance exhausted. Please recharge at least ₹${rate} to continue AI consultation.`,
          {
            insufficientCredits: true,
            totalBilled: session?.totalBilled || 0,
            billedMinutes: session?.billedMinutes || 0,
            currentCycleBilled: session?.currentCycleBilled || 0,
            currentCycleMinutes: session?.currentCycleMinutes || 0,
          }
        );
        return;
      }

      walletBalance = Math.max(0, Number(updatedProfile.walletBalance) || 0);

      const cycle = Number(session?.paidCycle) || 1;
      const nextCycleMinutes = alreadyCycleMins + minsToCharge;
      const nextCycleBilled = (Number(session?.currentCycleBilled) || 0) + amountToDebit;
      const sessionTxnId = `TXN_AI_CHAT_${String(session?._id || `${userId}_${cleanAstro}`)}_${cycle}`;

      // Upsert single cumulative transaction for this session cycle so per-minute debits never create duplicate rows
      await WalletTransaction.findOneAndUpdate(
        { transactionId: sessionTxnId },
        {
          $set: {
            transactionId: sessionTxnId,
            userId,
            type: 'debit',
            amount: nextCycleBilled,
            balanceAfter: walletBalance,
            title: `AI Consultation Fee: ${cleanAstro}`,
            description: `AI Chat • ${nextCycleMinutes} paid min @ ₹${rate}/min`,
            category: 'consultation',
            paymentMethod: 'wallet',
            status: 'completed',
            metadata: {
              aiSessionId: String(session?._id || ''),
              astrologerName: cleanAstro,
              paidCycle: cycle,
              minutes: nextCycleMinutes,
              ratePerMin: rate,
            },
          },
        },
        { upsert: true, new: true }
      ).catch(() => null);

      sseService.notifyUser(userId, {
        type: 'balance_updated',
        walletBalance,
      }).catch(() => null);

      if (session) {
        session.billedMinutes = (Number(session.billedMinutes) || 0) + minsToCharge;
        session.totalBilled = (Number(session.totalBilled) || 0) + amountToDebit;
        session.currentCycleMinutes = nextCycleMinutes;
        session.currentCycleBilled = nextCycleBilled;
        session.billingStatus = 'active_paid';
        await session.save().catch(() => null);
      }
    } else if (session) {
      if (rate === 0) {
        session.currentCycleMinutes = Math.max(alreadyCycleMins, targetCycleMinutes);
        session.billedMinutes = (Number(session.billedMinutes) || 0) + minsToCharge;
      }
      session.billingStatus = 'active_paid';
      await session.save().catch(() => null);
    }

    const sessionObj = session && typeof session.toObject === 'function' ? session.toObject() : session;
    sendSuccess(res, 200, 'AI chat session cost synced', {
      session: sessionObj,
      ratePerMin: rate,
      billedMinutes: sessionObj?.billedMinutes || targetCycleMinutes,
      totalBilled: sessionObj?.totalBilled || 0,
      currentCycleMinutes: sessionObj?.currentCycleMinutes || targetCycleMinutes,
      currentCycleBilled: sessionObj?.currentCycleBilled || 0,
      walletBalance,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to track AI chat minute cost');
  }
}

export async function endAiChatSession(req: Request, res: Response): Promise<void> {
  try {
    const {
      userId = 'default_user',
      astrologerName = 'Rishi Vedant',
      freeSecondsUsed = 0,
      paidSecondsUsed = 0,
      ratePerMin: reqRatePerMin,
    } = req.body;

    const cleanAstro = String(astrologerName || 'Rishi Vedant').trim();
    const rate = await resolveAstrologerRate(cleanAstro, reqRatePerMin);

    let session: any = null;
    if (mongoose.connection.readyState === 1) {
      session = await AiChatSession.findOne({ userId, astrologerName: cleanAstro });
    }

    const freeSecs = Math.min(120, Math.max(session?.secondsUsed || 0, Math.round(Number(freeSecondsUsed) || 0)));
    const visitPaidSecs = Math.max(0, Math.round(Number(paidSecondsUsed) || 0));
    const totalPaidSecs =
      session?.billingStatus === 'ended'
        ? (Number(session?.paidSecondsUsed) || 0) + visitPaidSecs
        : Math.max(Number(session?.paidSecondsUsed) || 0, visitPaidSecs);

    let billedMinutes = Math.max(0, Number(session?.billedMinutes) || 0);
    let totalBilled = Math.max(0, Number(session?.totalBilled) || 0);
    let cycle = Number(session?.paidCycle) || 1;
    let cycleMinutes = Number(session?.currentCycleMinutes) || 0;
    let cycleBilled = Number(session?.currentCycleBilled) || 0;
    let walletBalance: number | undefined;

    if (visitPaidSecs > 0) {
      if (session?.billingStatus === 'ended') {
        cycle += 1;
        cycleMinutes = 0;
        cycleBilled = 0;
      }

      const targetCycleMinutes = Math.ceil(visitPaidSecs / 60);
      const unbilledMins = Math.max(0, targetCycleMinutes - cycleMinutes);

      if (rate > 0 && unbilledMins > 0 && mongoose.connection.readyState === 1 && userId) {
        const profile = await UserProfile.findOne({ userId }).lean();
        const availableBal = Math.max(0, Number(profile?.walletBalance) || 0);
        const remainingToBill = Math.min(unbilledMins * rate, availableBal);

        if (remainingToBill > 0) {
          const updatedProfile = await UserProfile.findOneAndUpdate(
            { userId, walletBalance: { $gte: remainingToBill } },
            { $inc: { walletBalance: -remainingToBill } },
            { new: true }
          ).lean();

          if (updatedProfile) {
            walletBalance = Math.max(0, Number(updatedProfile.walletBalance) || 0);
            billedMinutes += unbilledMins;
            totalBilled += remainingToBill;
            cycleMinutes += unbilledMins;
            cycleBilled += remainingToBill;

            const sessionTxnId = `TXN_AI_CHAT_${String(session?._id || `${userId}_${cleanAstro}`)}_${cycle}`;
            await WalletTransaction.findOneAndUpdate(
              { transactionId: sessionTxnId },
              {
                $set: {
                  transactionId: sessionTxnId,
                  userId,
                  type: 'debit',
                  amount: cycleBilled,
                  balanceAfter: walletBalance,
                  title: `AI Consultation Fee: ${cleanAstro}`,
                  description: `AI Chat • ${cycleMinutes} paid min @ ₹${rate}/min`,
                  category: 'consultation',
                  paymentMethod: 'wallet',
                  status: 'completed',
                  metadata: {
                    aiSessionId: String(session?._id || ''),
                    astrologerName: cleanAstro,
                    paidCycle: cycle,
                    minutes: cycleMinutes,
                    ratePerMin: rate,
                  },
                },
              },
              { upsert: true, new: true }
            ).catch(() => null);

            sseService.notifyUser(userId, {
              type: 'balance_updated',
              walletBalance,
            }).catch(() => null);
          }
        }
      } else if (rate === 0) {
        billedMinutes += unbilledMins;
        cycleMinutes = Math.max(cycleMinutes, targetCycleMinutes);
      }
    }

    if (session) {
      session.secondsUsed = visitPaidSecs > 0 ? Math.max(freeSecs, 120) : freeSecs;
      session.paidSecondsUsed = totalPaidSecs;
      session.ratePerMin = rate;
      session.billedMinutes = billedMinutes;
      session.totalBilled = totalBilled;
      session.paidCycle = cycle;
      session.currentCycleMinutes = cycleMinutes;
      session.currentCycleBilled = cycleBilled;
      session.billingStatus = visitPaidSecs > 0 || freeSecs >= 120 ? 'ended' : session.billingStatus;
      await session.save().catch(() => null);
    }

    sendSuccess(res, 200, 'AI Chat session ended and billed', {
      billingSummary: {
        freeSecondsUsed: freeSecs,
        paidSecondsUsed: visitPaidSecs,
        billedMinutes,
        ratePerMin: rate,
        totalBilled,
        sessionMinutes: cycleMinutes,
        sessionBilled: cycleBilled,
        walletBalance,
      },
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to conclude AI chat session');
  }
}

export async function clearAiChatSession(req: Request, res: Response): Promise<void> {
  try {
    const { userId = 'default_user', astrologerName = 'Rishi Vedant', language = 'English' } = req.body;
    const freshMessages = buildInitialMessages(astrologerName, language);

    let session: any = null;
    if (mongoose.connection.readyState === 1) {
      session = await AiChatSession.findOneAndUpdate(
        { userId, astrologerName },
        {
          $set: {
            messages: freshMessages,
            externalSid: '',
            totalMessagesCount: freshMessages.length,
            lastMessageAt: new Date(),
          },
        },
        { new: true }
      ).lean();
    }

    sendSuccess(res, 200, 'AI Chat conversation cleared', {
      session: session || { userId, astrologerName, messages: freshMessages },
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to clear AI chat session');
  }
}
