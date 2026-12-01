import { RtcTokenBuilder, RtcRole } from 'agora-token';
import ConsultationSession, { IConsultationSession } from '../models/consultationChat.model';
import UserProfile from '../models/userProfile.model';
import { Kundli } from '../models/kundli.model';
import AstrologerAccount from '../models/astrologerAccount.model';
import Astrologer from '../models/astrologer.model';
import WalletTransaction from '../models/walletTransaction.model';
import sseService from './sseService';
import PushService from './pushService';
import { env } from '../config/env';
import { sanitizeCrossDeviceAvatar } from '../utils/mediaUrl';

async function findUserProfileByAnyId(userId?: string) {
  if (!userId) return null;
  const trimmed = String(userId).trim();
  if (!trimmed) return null;
  const isUserObjId = /^[0-9a-fA-F]{24}$/.test(trimmed);
  return UserProfile.findOne({
    $or: [{ userId: trimmed }, ...(isUserObjId ? [{ _id: trimmed }] : [])],
  }).lean();
}

async function resolveLiveUserAvatar(userId?: string, cachedAvatar?: string): Promise<string> {
  const sanitizedCached = sanitizeCrossDeviceAvatar(cachedAvatar);
  if (sanitizedCached) return sanitizedCached;
  if (!userId) return '';
  try {
    const userDoc = await findUserProfileByAnyId(userId);
    return sanitizeCrossDeviceAvatar(userDoc?.avatarUrl);
  } catch {
    return '';
  }
}

const CALL_BILLING_INTERVAL_MS = 60_000;
const INCOMING_CALL_TTL_MS = 45_000;
const ORPHANED_CALL_TTL_MS = 2 * 60 * 60 * 1000;
const LOW_BALANCE_WARNING_MINUTES = 2;
const CALLER_AGORA_UID = 101;
const ASTROLOGER_AGORA_UID = 102;

const callBillingTimers = new Map<string, NodeJS.Timeout>();

function buildAgoraCredentials(channelName: string, uidInput?: string | number) {
  const appId = env.AGORA_APP_ID || '8834c7bd129d4aba90bc322fdba03b4b';
  const appCertificate = env.AGORA_APP_CERTIFICATE || '160786f9a6d543a2ab8d2399cb33bbf7';

  const isNumericUid = uidInput !== undefined && !isNaN(Number(uidInput)) && Number(uidInput) > 0;
  const uid = isNumericUid ? Number(uidInput) : Math.floor(100000 + Math.random() * 900000);
  const tokenExpirationInSeconds = 86400;
  const privilegeExpirationInSeconds = 86400;

  let token = '';
  if (appCertificate && appCertificate.trim().length > 0) {
    token = RtcTokenBuilder.buildTokenWithUid(
      appId,
      appCertificate,
      channelName,
      uid,
      RtcRole.PUBLISHER,
      tokenExpirationInSeconds,
      privilegeExpirationInSeconds
    );
  } else {
    token = `rudhvi_agora_${Buffer.from(
      JSON.stringify({
        appId,
        channelName,
        uid,
        expiresAt: Date.now() + tokenExpirationInSeconds * 1000,
      })
    ).toString('base64url')}`;
  }

  return { appId, channelName, token, uid };
}

async function findAstrologerByIdOrName(astrologerId: string) {
  if (!astrologerId) return null;
  const trimmed = String(astrologerId).trim();
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(trimmed);
  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const exactRegex = new RegExp(`^${escaped}$`, 'i');

  const direct = await AstrologerAccount.findOne({
    $or: [
      ...(isObjectId ? [{ _id: trimmed }] : []),
      { email: trimmed },
      { phone: trimmed },
      { name: exactRegex },
      { displayName: exactRegex },
    ],
  });
  if (direct) return direct;

  // Fallback: map directory Astrologer entry -> AstrologerAccount
  const dirEntry = await Astrologer.findOne({
    $or: [
      ...(isObjectId ? [{ _id: trimmed }] : []),
      { name: exactRegex },
    ],
  }).lean();

  if (dirEntry?.name) {
    const dirEsc = String(dirEntry.name).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const dirRegex = new RegExp(`^${dirEsc}$`, 'i');
    return AstrologerAccount.findOne({
      $or: [{ name: dirRegex }, { displayName: dirRegex }],
    });
  }
  return null;
}

function getAstroTargetIds(astro: any, fallbackId?: string): string[] {
  return Array.from(
    new Set(
      [
        astro?._id ? astro._id.toString() : '',
        fallbackId || '',
        astro?.email || '',
        astro?.name || '',
        astro?.displayName || '',
      ]
        .map((s) => String(s || '').trim())
        .filter(Boolean)
    )
  );
}

async function findSessionByAnyId(sessionId: string) {
  if (!sessionId) return null;
  const trimmed = String(sessionId).trim();
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(trimmed);
  return ConsultationSession.findOne({
    $or: [
      ...(isObjectId ? [{ _id: trimmed }] : []),
      { consultationId: trimmed },
      { roomId: trimmed },
    ],
  });
}

function stopCallBillingTimer(sessionId: string) {
  const timer = callBillingTimers.get(sessionId);
  if (timer) {
    clearInterval(timer);
    callBillingTimers.delete(sessionId);
    console.log(`[CallBilling] Stopped billing timer for session ${sessionId}`);
  }
}

async function deductCallMinute(consultationId: string) {
  try {
    const session = await findSessionByAnyId(consultationId);
    if (!session || session.status !== 'active') {
      stopCallBillingTimer(consultationId);
      return;
    }

    const user = await UserProfile.findOne({ userId: session.userId });
    if (!user) {
      stopCallBillingTimer(consultationId);
      return;
    }

    const ratePerMin = Math.max(0, Number(session.ratePerMin || 0));
    const currentBalance = Math.max(0, Number(user.walletBalance || 0));

    if (ratePerMin > 0 && currentBalance < ratePerMin) {
      console.log(`[CallBilling] User ${session.userId} ran out of balance (₹${currentBalance} < ₹${ratePerMin}). Auto-ending ${consultationId}.`);
      stopCallBillingTimer(consultationId);

      session.status = 'completed';
      session.endedAt = new Date();
      session.callEndedReason = 'insufficient_balance';
      await session.save();

      await AstrologerAccount.findOneAndUpdate(
        {
          $or: [
            ...(/^[0-9a-fA-F]{24}$/.test(session.astrologerId) ? [{ _id: session.astrologerId }] : []),
            { name: session.astrologerName },
          ],
        },
        { $set: { isBusy: false, busySince: null } }
      ).catch(() => {});

      await sseService.notifyUser(session.userId, {
        type: 'call_auto_ended',
        sessionId: session.consultationId,
        reason: 'insufficient_balance',
        message: 'Your wallet balance ran out. The call has ended.',
      });

      await sseService.notifyUser(session.astrologerId, {
        type: 'call_auto_ended',
        sessionId: session.consultationId,
        reason: 'user_balance_depleted',
        message: 'The call ended because the devotee ran out of balance.',
      });

      PushService.sendPushNotification(session.userId, {
        title: 'Call ended — recharge to continue',
        body: 'Your consultation ended because your wallet balance ran out.',
        data: {
          type: 'insufficient_balance',
          reason: 'call_ended',
          sessionId: session.consultationId,
          callType: session.channel,
        },
      }).catch(() => {});

      PushService.sendPushNotification(session.astrologerId, {
        title: 'Call ended — devotee balance depleted',
        body: 'The call has ended because the devotee ran out of wallet balance.',
        data: {
          type: 'call_ended',
          reason: 'user_balance_depleted',
          sessionId: session.consultationId,
        },
      }).catch(() => {});
      return;
    }

    // Deduct 1 minute from devotee wallet (never negative)
    const newUserBalance = Math.max(0, currentBalance - ratePerMin);
    user.walletBalance = newUserBalance;
    await user.save();

    session.totalMinutes = (session.totalMinutes || 0) + 1;
    session.totalBilled = (session.totalBilled || 0) + ratePerMin;
    session.lastDeductionTime = new Date();
    await session.save();

    // Upsert devotee debit transaction so WalletTransaction reflects exact cumulative session cost
    const debitTxnId = `TXN_CALL_DEBIT_${session.consultationId}`;
    await WalletTransaction.findOneAndUpdate(
      { transactionId: debitTxnId },
      {
        $set: {
          transactionId: debitTxnId,
          userId: session.userId,
          type: 'debit',
          amount: session.totalBilled,
          balanceAfter: newUserBalance,
          title: `${session.channel === 'video' ? 'Video' : 'Audio'} Call: ${session.astrologerName}`,
          description: `${session.channel.toUpperCase()} consultation • ${session.totalMinutes} min @ ₹${ratePerMin}/min`,
          category: 'consultation',
          status: 'completed',
          metadata: {
            consultationId: session.consultationId,
            sessionId: session.consultationId,
            astrologerId: session.astrologerId,
            astrologerName: session.astrologerName,
            channel: session.channel,
            minutes: session.totalMinutes,
            ratePerMin,
          },
        },
      },
      { upsert: true, new: true }
    );

    // Credit astrologer earnings + wallet balance
    const astro = await findAstrologerByIdOrName(session.astrologerId);
    if (astro) {
      const newAstroBalance = (astro.walletBalance || 0) + ratePerMin;
      astro.walletBalance = newAstroBalance;
      astro.totalEarnings = (astro.totalEarnings || 0) + ratePerMin;
      await astro.save();

      const creditTxnId = `TXN_CALL_CREDIT_${session.consultationId}`;
      await WalletTransaction.findOneAndUpdate(
        { transactionId: creditTxnId },
        {
          $set: {
            transactionId: creditTxnId,
            userId: astro._id.toString(),
            type: 'credit',
            amount: session.totalBilled,
            balanceAfter: newAstroBalance,
            title: `Consultation Dakshina: ${session.userName}`,
            description: `${session.channel.toUpperCase()} consultation • ${session.totalMinutes} min @ ₹${ratePerMin}/min`,
            category: 'consultation',
            status: 'completed',
            metadata: {
              consultationId: session.consultationId,
              sessionId: session.consultationId,
              devoteeId: session.userId,
              devoteeName: session.userName,
              channel: session.channel,
              minutes: session.totalMinutes,
              ratePerMin,
            },
          },
        },
        { upsert: true, new: true }
      );
    }

    // Notify devotee of updated balance & low-balance warning
    await sseService.notifyUser(session.userId, {
      type: 'balance_updated',
      sessionId: session.consultationId,
      walletBalance: newUserBalance,
      deducted: ratePerMin,
      totalMinutes: session.totalMinutes,
      totalBilled: session.totalBilled,
    });

    if (ratePerMin > 0) {
      const remainingMinutes = Math.floor(newUserBalance / ratePerMin);
      if (remainingMinutes <= LOW_BALANCE_WARNING_MINUTES) {
        await sseService.notifyUser(session.userId, {
          type: 'low_balance_warning',
          sessionId: session.consultationId,
          walletBalance: newUserBalance,
          ratePerMin,
          remainingMinutes,
          message:
            remainingMinutes <= 0
              ? 'This is your last minute! Recharge now to continue.'
              : `Only ${remainingMinutes} minute${remainingMinutes > 1 ? 's' : ''} left. Recharge to keep talking!`,
        });
      }
    }
  } catch (err: any) {
    console.error(`[CallBilling] deductCallMinute error for ${consultationId}:`, err.message);
  }
}

function startCallBillingTimer(consultationId: string) {
  stopCallBillingTimer(consultationId);
  const timer = setInterval(() => {
    deductCallMinute(consultationId);
  }, CALL_BILLING_INTERVAL_MS);
  callBillingTimers.set(consultationId, timer);
  console.log(`[CallBilling] Started 60s billing timer for session ${consultationId}`);
}

export const CallService = {
  startCall: async (params: {
    userId: string;
    astrologerId: string;
    callType: 'audio' | 'video';
    topic?: string;
    userName?: string;
    userAvatar?: string;
    apiBaseUrl?: string;
  }) => {
    const { userId, astrologerId, callType = 'audio', topic, userName, userAvatar, apiBaseUrl } = params;

    if (!userId || !astrologerId) {
      throw Object.assign(new Error('userId and astrologerId are required'), { statusCode: 400 });
    }

    const isUserObjId = /^[0-9a-fA-F]{24}$/.test(String(userId));
    const user = await UserProfile.findOne({
      $or: [{ userId }, ...(isUserObjId ? [{ _id: userId }] : [])],
    });
    if (!user) {
      throw Object.assign(new Error('Devotee profile not found'), { statusCode: 404 });
    }
    const resolvedUserId = user.userId || String(user._id);

    const astrologer = await findAstrologerByIdOrName(astrologerId);
    if (!astrologer) {
      throw Object.assign(new Error('Astrologer not found'), { statusCode: 404 });
    }

    const ratePerMin =
      callType === 'video'
        ? Number(astrologer.pricing?.videoRate || 50)
        : Number(astrologer.pricing?.callRate || 35);

    const currentBalance = Math.max(0, Number(user.walletBalance || 0));
    if (currentBalance < ratePerMin) {
      throw Object.assign(
        new Error(`Insufficient wallet balance. Need at least ₹${ratePerMin} for 1 minute.`),
        { statusCode: 400 }
      );
    }

    const astroIdStr = astrologer._id.toString();
    const astroTargets = getAstroTargetIds(astrologer, astrologerId);

    // Clean up stale unaccepted calls older than 45 seconds or orphaned active calls > 2h
    const staleCutoff = new Date(Date.now() - INCOMING_CALL_TTL_MS);
    const orphanCutoff = new Date(Date.now() - ORPHANED_CALL_TTL_MS);
    await ConsultationSession.updateMany(
      {
        astrologerId: { $in: astroTargets },
        channel: { $in: ['audio', 'video'] },
        $or: [
          {
            status: { $in: ['pending', 'active'] },
            isAccepted: { $ne: true },
            createdAt: { $lt: staleCutoff },
          },
          {
            status: 'active',
            createdAt: { $lt: orphanCutoff },
          },
          {
            // Cancel prior pending call from the same user if they retried quickly
            userId: resolvedUserId,
            status: 'pending',
            isAccepted: { $ne: true },
          },
        ],
      },
      {
        $set: {
          status: 'cancelled',
          endedAt: new Date(),
          callEndedReason: 'missed_timeout',
        },
      }
    );

    // Check if astrologer is currently in an active accepted call or fresh ringing call
    const existingBusyCall = await ConsultationSession.findOne({
      astrologerId: { $in: astroTargets },
      channel: { $in: ['audio', 'video'] },
      $or: [
        { status: 'active' },
        { status: 'pending', createdAt: { $gte: staleCutoff } },
      ],
    }).sort({ createdAt: -1 });

    if (existingBusyCall) {
      throw Object.assign(new Error('Astrologer is currently busy on another call'), { statusCode: 409 });
    }

    // Create new pending call session
    const consultationId = `CALL_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
    const agoraCaller = buildAgoraCredentials(consultationId, CALLER_AGORA_UID);
    const agoraAstro = buildAgoraCredentials(consultationId, ASTROLOGER_AGORA_UID);

    const resolvedUserName = userName || user.fullName || 'Devotee';
    const resolvedUserAvatar =
      sanitizeCrossDeviceAvatar(userAvatar) || sanitizeCrossDeviceAvatar(user.avatarUrl) || '';
    const resolvedAstroAvatar =
      sanitizeCrossDeviceAvatar(astrologer.profilePhoto) ||
      sanitizeCrossDeviceAvatar(astrologer.avatarUrl) ||
      '/assets/astrologers/mentor_hero.jpg';

    const session = await ConsultationSession.create({
      consultationId,
      userId: resolvedUserId,
      userName: resolvedUserName,
      userAvatar: resolvedUserAvatar,
      astrologerId: astroIdStr,
      astrologerName: astrologer.displayName || astrologer.name,
      astrologerAvatar: resolvedAstroAvatar,
      channel: callType,
      status: 'pending',
      isAccepted: false,
      topic: topic || '',
      ratePerMin,
      roomId: consultationId,
      agoraAppId: agoraCaller.appId,
      agoraChannel: consultationId,
      startedAt: new Date(),
    });

    // Mark astrologer busy
    astrologer.isBusy = true;
    astrologer.busySince = new Date();
    await astrologer.save();

    const rejectUrl = apiBaseUrl ? `${apiBaseUrl.replace(/\/$/, '')}/api/v1/calls/reject` : '';

    const incomingPayload = {
      type: 'incoming_call',
      callId: consultationId,
      sessionId: consultationId,
      roomId: consultationId,
      callerId: resolvedUserId,
      callerName: resolvedUserName,
      callerPhoto: resolvedUserAvatar,
      astrologerId: astroIdStr,
      astrologerName: session.astrologerName,
      callType,
      ratePerMin,
      rejectUrl,
      agoraAppId: agoraAstro.appId,
      agoraToken: agoraAstro.token,
      agoraChannel: consultationId,
      agoraUid: agoraAstro.uid,
    };

    // Real-time SSE notification (foreground / connected)
    await sseService.notifyUser(astroIdStr, { ...incomingPayload, targetIds: astroTargets });

    // Push notification (background / killed state)
    PushService.sendPushNotification(astroIdStr, {
      title: `Incoming ${callType === 'video' ? 'Video' : 'Audio'} Call`,
      body: `${resolvedUserName} is calling you`,
      data: incomingPayload,
      priority: 'high',
      channelId: 'incoming_calls',
    }).catch((err) => console.error('[CallService] incoming_call push error:', err.message));

    return {
      sessionId: consultationId,
      roomId: consultationId,
      callType,
      ratePerMin,
      status: session.status,
      userWalletBalance: currentBalance,
      agoraAppId: agoraCaller.appId,
      agoraChannel: consultationId,
      agoraToken: agoraCaller.token,
      agoraUid: agoraCaller.uid,
      astrologer: {
        id: astroIdStr,
        name: session.astrologerName,
        avatar: session.astrologerAvatar,
      },
    };
  },

  acceptCall: async (sessionId: string, astrologerId?: string) => {
    const session = await findSessionByAnyId(sessionId);
    if (!session) {
      throw Object.assign(new Error('Call session not found'), { statusCode: 404 });
    }

    if (session.status === 'cancelled' || session.status === 'rejected' || session.status === 'completed') {
      throw Object.assign(new Error('Call is no longer active'), { statusCode: 410 });
    }

    if (!session.isAccepted) {
      session.status = 'active';
      session.isAccepted = true;
      session.startedAt = session.startedAt || new Date();
      await session.save();
    }

    const agoraAstro = buildAgoraCredentials(session.agoraChannel || session.consultationId, ASTROLOGER_AGORA_UID);
    const astro = await findAstrologerByIdOrName(session.astrologerId || session.astrologerName);
    const astroTargets = getAstroTargetIds(astro, session.astrologerId);

    const liveUserAvatar = await resolveLiveUserAvatar(session.userId, session.userAvatar);
    const liveAstroAvatar =
      sanitizeCrossDeviceAvatar(astro?.profilePhoto) ||
      sanitizeCrossDeviceAvatar(astro?.avatarUrl) ||
      sanitizeCrossDeviceAvatar(session.astrologerAvatar) ||
      '/assets/astrologers/mentor_hero.jpg';

    const acceptedPayload = {
      type: 'call_accepted',
      sessionId: session.consultationId,
      roomId: session.roomId || session.consultationId,
      callType: session.channel,
      ratePerMin: session.ratePerMin,
      topic: session.topic || '',
      connectedAt: session.connectedAt || null,
      agoraAppId: agoraAstro.appId,
      agoraChannel: agoraAstro.channelName,
      agoraToken: agoraAstro.token,
      agoraUid: agoraAstro.uid,
      userId: session.userId,
      userName: session.userName,
      userAvatar: liveUserAvatar,
      astrologerName: session.astrologerName,
      astrologerAvatar: liveAstroAvatar,
    };

    await sseService.notifyUser(session.userId, acceptedPayload);
    await sseService.notifyUser(session.astrologerId, { ...acceptedPayload, targetIds: astroTargets });

    return {
      sessionId: session.consultationId,
      roomId: session.roomId || session.consultationId,
      callType: session.channel,
      ratePerMin: session.ratePerMin,
      topic: session.topic || '',
      status: session.status,
      connectedAt: session.connectedAt || null,
      agoraAppId: agoraAstro.appId,
      agoraChannel: agoraAstro.channelName,
      agoraToken: agoraAstro.token,
      agoraUid: agoraAstro.uid,
      userId: session.userId,
      userName: session.userName,
      userAvatar: liveUserAvatar,
      astrologerName: session.astrologerName,
      astrologerAvatar: liveAstroAvatar,
    };
  },

  connectCall: async (sessionId: string) => {
    const session = await findSessionByAnyId(sessionId);
    if (!session) {
      throw Object.assign(new Error('Call session not found'), { statusCode: 404 });
    }

    if (session.status === 'cancelled' || session.status === 'rejected' || session.status === 'completed') {
      return {
        sessionId: session.consultationId,
        status: session.status,
        connectedAt: session.connectedAt || null,
      };
    }

    if (!session.connectedAt) {
      const now = new Date();
      session.status = 'active';
      session.isAccepted = true;
      session.startedAt = session.startedAt || now;
      session.connectedAt = now;
      session.lastDeductionTime = now;
      await session.save();

      // Start 60s billing timer ONLY once both peers are connected in Agora
      startCallBillingTimer(session.consultationId);

      const astro = await findAstrologerByIdOrName(session.astrologerId || session.astrologerName);
      const astroTargets = getAstroTargetIds(astro, session.astrologerId);
      const connectedPayload = {
        type: 'call_connected',
        sessionId: session.consultationId,
        connectedAt: session.connectedAt,
      };
      await sseService.notifyUser(session.userId, connectedPayload);
      await sseService.notifyUser(session.astrologerId, { ...connectedPayload, targetIds: astroTargets });
    }

    return {
      sessionId: session.consultationId,
      status: session.status,
      connectedAt: session.connectedAt,
    };
  },

  rejectCall: async (sessionId: string, reason?: string) => {
    const session = await findSessionByAnyId(sessionId);
    if (!session) {
      throw Object.assign(new Error('Call session not found'), { statusCode: 404 });
    }

    if (session.status === 'pending' && !session.isAccepted) {
      const isMissed = reason === 'missed_timeout';
      session.status = 'rejected';
      session.endedAt = new Date();
      session.totalMinutes = 0;
      session.totalBilled = 0;
      session.callEndedReason = isMissed ? 'missed_timeout' : 'astrologer_declined';
      session.rejectionReason = isMissed ? 'No answer' : (reason || 'Declined by astrologer');
      await session.save();
    }

    await AstrologerAccount.findOneAndUpdate(
      {
        $or: [
          ...(/^[0-9a-fA-F]{24}$/.test(session.astrologerId) ? [{ _id: session.astrologerId }] : []),
          { name: session.astrologerName },
        ],
      },
      { $set: { isBusy: false, busySince: null } }
    ).catch(() => {});

    const rejectPayload = {
      type: 'call_rejected',
      sessionId: session.consultationId,
      roomId: session.roomId || session.consultationId,
      reason: session.rejectionReason || 'Declined by astrologer',
    };

    await sseService.notifyUser(session.userId, rejectPayload);
    await sseService.notifyUser(session.astrologerId, rejectPayload);

    // Dismiss native incoming call notification on astrologer device
    PushService.sendPushNotification(session.astrologerId, {
      title: '',
      body: '',
      data: {
        type: 'call_cancelled',
        callId: session.consultationId,
        isMissed: 'false',
      },
    }).catch(() => {});

    return {
      sessionId: session.consultationId,
      status: session.status,
    };
  },

  endCall: async (sessionId: string, reason?: string) => {
    const session = await findSessionByAnyId(sessionId);
    if (!session) {
      throw Object.assign(new Error('Call session not found'), { statusCode: 404 });
    }

    stopCallBillingTimer(session.consultationId);

    // Idempotent check if already finalized
    if (session.status === 'completed' || session.status === 'cancelled' || session.status === 'rejected') {
      await AstrologerAccount.findOneAndUpdate(
        {
          $or: [
            ...(/^[0-9a-fA-F]{24}$/.test(session.astrologerId) ? [{ _id: session.astrologerId }] : []),
            { name: session.astrologerName },
          ],
        },
        { $set: { isBusy: false, busySince: null } }
      ).catch(() => {});

      return {
        sessionId: session.consultationId,
        status: session.status,
        totalMinutes: session.totalMinutes || 0,
        totalBilled: session.totalBilled || 0,
      };
    }

    const hasStarted = Boolean(session.connectedAt || session.lastDeductionTime);

    if (!hasStarted) {
      // Never connected -> mark cancelled, 0 billing, dismiss incoming notification
      session.status = 'cancelled';
      session.endedAt = new Date();
      session.totalMinutes = 0;
      session.totalBilled = 0;
      session.callEndedReason = reason || 'caller_cancelled';
      await session.save();

      await AstrologerAccount.findOneAndUpdate(
        {
          $or: [
            ...(/^[0-9a-fA-F]{24}$/.test(session.astrologerId) ? [{ _id: session.astrologerId }] : []),
            { name: session.astrologerName },
          ],
        },
        { $set: { isBusy: false, busySince: null } }
      ).catch(() => {});

      PushService.sendPushNotification(session.astrologerId, {
        title: '',
        body: '',
        data: {
          type: 'call_cancelled',
          callId: session.consultationId,
          isMissed: reason === 'missed_timeout' ? 'true' : 'false',
        },
      }).catch(() => {});

      const endPayload = {
        type: 'call_ended',
        sessionId: session.consultationId,
        status: 'cancelled',
        totalMinutes: 0,
        totalBilled: 0,
      };
      await sseService.notifyUser(session.userId, endPayload);
      await sseService.notifyUser(session.astrologerId, endPayload);

      return endPayload;
    }

    // Connected call -> finalize ceiling minutes from connectedAt
    const endTime = new Date();
    const connectRef = session.connectedAt || session.lastDeductionTime || session.startedAt || endTime;
    const connectedMs = Math.max(0, endTime.getTime() - new Date(connectRef).getTime());
    const connectedMins = Math.max(1, Math.ceil(connectedMs / 60_000));
    const ratePerMin = Math.max(0, Number(session.ratePerMin || 0));
    const totalExpected = connectedMins * ratePerMin;

    const alreadyBilled = Math.max(0, Number(session.totalBilled || 0));
    const remainingToBill = Math.max(0, totalExpected - alreadyBilled);

    let actualFinalBilled = alreadyBilled;
    if (remainingToBill > 0) {
      const user = await UserProfile.findOne({ userId: session.userId });
      if (user) {
        const available = Math.max(0, Number(user.walletBalance || 0));
        const actualCharge = Math.min(available, remainingToBill);
        user.walletBalance = Math.max(0, available - actualCharge);
        await user.save();

        actualFinalBilled = alreadyBilled + actualCharge;

        if (actualCharge > 0) {
          const debitTxnId = `TXN_CALL_DEBIT_${session.consultationId}`;
          await WalletTransaction.findOneAndUpdate(
            { transactionId: debitTxnId },
            {
              $set: {
                transactionId: debitTxnId,
                userId: session.userId,
                type: 'debit',
                amount: actualFinalBilled,
                balanceAfter: user.walletBalance,
                title: `${session.channel === 'video' ? 'Video' : 'Audio'} Call: ${session.astrologerName}`,
                description: `${session.channel.toUpperCase()} consultation • ${connectedMins} min @ ₹${ratePerMin}/min`,
                category: 'consultation',
                status: 'completed',
                metadata: {
                  consultationId: session.consultationId,
                  sessionId: session.consultationId,
                  astrologerId: session.astrologerId,
                  astrologerName: session.astrologerName,
                  channel: session.channel,
                  minutes: connectedMins,
                  ratePerMin,
                },
              },
            },
            { upsert: true, new: true }
          );

          const astro = await findAstrologerByIdOrName(session.astrologerId);
          if (astro) {
            const newAstroBalance = (astro.walletBalance || 0) + actualCharge;
            astro.walletBalance = newAstroBalance;
            astro.totalEarnings = (astro.totalEarnings || 0) + actualCharge;
            astro.completedConsultations = (astro.completedConsultations || 0) + 1;
            await astro.save();

            const creditTxnId = `TXN_CALL_CREDIT_${session.consultationId}`;
            await WalletTransaction.findOneAndUpdate(
              { transactionId: creditTxnId },
              {
                $set: {
                  transactionId: creditTxnId,
                  userId: astro._id.toString(),
                  type: 'credit',
                  amount: actualFinalBilled,
                  balanceAfter: newAstroBalance,
                  title: `Consultation Dakshina: ${session.userName}`,
                  description: `${session.channel.toUpperCase()} consultation • ${connectedMins} min @ ₹${ratePerMin}/min`,
                  category: 'consultation',
                  status: 'completed',
                  metadata: {
                    consultationId: session.consultationId,
                    sessionId: session.consultationId,
                    devoteeId: session.userId,
                    devoteeName: session.userName,
                    channel: session.channel,
                    minutes: connectedMins,
                    ratePerMin,
                  },
                },
              },
              { upsert: true, new: true }
            );
          }
        }
      }
    } else {
      await AstrologerAccount.findOneAndUpdate(
        {
          $or: [
            ...(/^[0-9a-fA-F]{24}$/.test(session.astrologerId) ? [{ _id: session.astrologerId }] : []),
            { name: session.astrologerName },
          ],
        },
        { $inc: { completedConsultations: 1 }, $set: { isBusy: false, busySince: null } }
      ).catch(() => {});
    }

    await AstrologerAccount.findOneAndUpdate(
      {
        $or: [
          ...(/^[0-9a-fA-F]{24}$/.test(session.astrologerId) ? [{ _id: session.astrologerId }] : []),
          { name: session.astrologerName },
        ],
      },
      { $set: { isBusy: false, busySince: null } }
    ).catch(() => {});

    session.status = 'completed';
    session.endedAt = endTime;
    session.totalMinutes = connectedMins;
    session.totalBilled = actualFinalBilled;
    session.callEndedReason = reason || 'completed';
    await session.save();

    const endPayload = {
      type: 'call_ended',
      sessionId: session.consultationId,
      status: 'completed',
      totalMinutes: connectedMins,
      totalBilled: actualFinalBilled,
      endedAt: endTime,
    };

    const astroObj = await findAstrologerByIdOrName(session.astrologerId || session.astrologerName);
    const astroTargets = getAstroTargetIds(astroObj, session.astrologerId);
    const finalBalance = await CallService.getUserWalletBalance(session.userId);

    await sseService.notifyUser(session.userId, endPayload);
    await sseService.notifyUser(session.userId, {
      type: 'balance_updated',
      sessionId: session.consultationId,
      walletBalance: finalBalance,
      totalMinutes: connectedMins,
      totalBilled: actualFinalBilled,
    });
    await sseService.notifyUser(session.astrologerId, { ...endPayload, targetIds: astroTargets });

    return endPayload;
  },

  getSession: async (sessionId: string): Promise<IConsultationSession | null> => {
    return findSessionByAnyId(sessionId);
  },

  getAstrologerJoinCredentials: (session: IConsultationSession) => {
    const channelName = session.agoraChannel || session.consultationId;
    const creds = buildAgoraCredentials(channelName, ASTROLOGER_AGORA_UID);
    return {
      agoraAppId: creds.appId,
      agoraChannel: creds.channelName,
      agoraToken: creds.token,
      agoraUid: creds.uid,
    };
  },

  getDevoteeDetails: async (
    userId?: string
  ): Promise<{
    devoteeDetails: Record<string, any> | null;
    devoteeKundli: Record<string, any> | null;
  }> => {
    if (!userId) {
      return { devoteeDetails: null, devoteeKundli: null };
    }
    try {
      const userDoc = await findUserProfileByAnyId(userId);
      const candidateIds = Array.from(
        new Set(
          [
            String(userId).trim(),
            userDoc?.userId ? String(userDoc.userId).trim() : '',
            userDoc?._id ? userDoc._id.toString() : '',
          ].filter(Boolean)
        )
      );
      const kundliDoc = candidateIds.length
        ? await Kundli.findOne({ userId: { $in: candidateIds } })
            .sort({ updatedAt: -1, createdAt: -1 })
            .lean()
        : null;

      const devoteeDetails = userDoc
        ? {
            userId: userDoc.userId,
            fullName: userDoc.fullName || '',
            gender: userDoc.gender || '',
            preferredLanguage: userDoc.preferredLanguage || '',
            avatarUrl: sanitizeCrossDeviceAvatar(userDoc.avatarUrl),
            dateOfBirth: userDoc.dateOfBirth || '',
            birthTime: userDoc.birthTime || '',
            birthPeriod: userDoc.birthPeriod || '',
            birthPlace: userDoc.birthPlace || null,
            gotra: userDoc.gotra || '',
            maritalStatus: userDoc.maritalStatus || '',
            occupation: userDoc.occupation || '',
            primaryConcern: userDoc.primaryConcern || '',
            rashi: userDoc.rashi || '',
            nakshatra: userDoc.nakshatra || '',
            lagna: userDoc.lagna || '',
            manglikStatus: userDoc.manglikStatus || '',
          }
        : null;

      const devoteeKundli = kundliDoc
        ? {
            name: kundliDoc.name || '',
            dateOfBirth: kundliDoc.dateOfBirth || '',
            birthTime: kundliDoc.birthTime || '',
            birthPeriod: kundliDoc.birthPeriod || '',
            birthPlace: kundliDoc.birthPlace || null,
            lagna: kundliDoc.lagna || '',
            lagnaLord: kundliDoc.lagnaLord || '',
            rashi: kundliDoc.rashi || '',
            rashiLord: kundliDoc.rashiLord || '',
            nakshatra: kundliDoc.nakshatra || '',
            nakshatraLord: kundliDoc.nakshatraLord || '',
            charan: kundliDoc.charan,
            varna: kundliDoc.varna || '',
            vashya: kundliDoc.vashya || '',
            yoni: kundliDoc.yoni || '',
            gan: kundliDoc.gan || '',
            nadi: kundliDoc.nadi || '',
            manglik: kundliDoc.manglik || null,
            planets: Array.isArray(kundliDoc.planets) ? kundliDoc.planets : [],
          }
        : null;

      return { devoteeDetails, devoteeKundli };
    } catch {
      return { devoteeDetails: null, devoteeKundli: null };
    }
  },

  getUserWalletBalance: async (userId: string): Promise<number> => {
    const user = await findUserProfileByAnyId(userId);
    return Math.max(0, Number(user?.walletBalance || 0));
  },

  getActiveSession: async (userId: string) => {
    return ConsultationSession.findOne({
      $or: [{ userId }, { astrologerId: userId }],
      channel: { $in: ['audio', 'video'] },
      status: 'active',
    }).sort({ createdAt: -1 });
  },

  getActiveIncomingCall: async (astrologerId: string, astrologerName?: string) => {
    const cutoff = new Date(Date.now() - INCOMING_CALL_TTL_MS);
    const astro =
      (await findAstrologerByIdOrName(astrologerId)) ||
      (astrologerName ? await findAstrologerByIdOrName(astrologerName) : null);

    const ids = Array.from(
      new Set([astrologerId, ...(astro ? getAstroTargetIds(astro) : [])].filter(Boolean))
    );
    const nameClauses = [astrologerName, astro?.name, astro?.displayName]
      .filter(Boolean)
      .map((n) => ({
        astrologerName: new RegExp(`^${String(n).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
      }));

    const session = await ConsultationSession.findOne({
      $or: [
        ...(ids.length ? [{ astrologerId: { $in: ids } }] : []),
        ...nameClauses,
      ],
      channel: { $in: ['audio', 'video'] },
      status: 'pending',
      isAccepted: { $ne: true },
      createdAt: { $gte: cutoff },
    }).sort({ createdAt: -1 });

    if (!session) return null;

    const agoraAstro = buildAgoraCredentials(session.agoraChannel || session.consultationId, ASTROLOGER_AGORA_UID);
    const liveCallerPhoto = await resolveLiveUserAvatar(session.userId, session.userAvatar);

    return {
      callId: session.consultationId,
      sessionId: session.consultationId,
      roomId: session.roomId || session.consultationId,
      callerId: session.userId,
      callerName: session.userName,
      callerPhoto: liveCallerPhoto,
      callType: session.channel,
      ratePerMin: session.ratePerMin,
      topic: session.topic || '',
      agoraAppId: agoraAstro.appId,
      agoraChannel: agoraAstro.channelName,
      agoraToken: agoraAstro.token,
      agoraUid: agoraAstro.uid,
      createdAt: session.createdAt,
    };
  },
};

export default CallService;

