import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { ConsultationSession, IConsultationSession } from '../models/consultationChat.model';
import UserProfile from '../models/userProfile.model';
import { Kundli } from '../models/kundli.model';
import WalletTransaction from '../models/walletTransaction.model';
import Notification from '../models/notification.model';
import AstrologerAccount from '../models/astrologerAccount.model';
import { sendSuccess, sendError } from '../utils/apiResponse';
import sseService from '../services/sseService';
import PushService from '../services/pushService';
import { formatISTTime, getISTDateKey } from '../utils/timeUtils';
import { buildDateFieldFilter, matchesDateRange, parseDateRangeQuery } from '../utils/dateQuery';

const ACTIVE_CHAT_VIEWER_TTL_MS = 12_000;
const activeChatViewers = new Map<string, { userLastActiveAt?: number; astroLastActiveAt?: number }>();

function setChatViewerPresence(sessionId: string, viewerRole: 'user' | 'astrologer', active: boolean) {
  const key = String(sessionId || '').trim();
  if (!key) return;
  const entry = activeChatViewers.get(key) || {};
  const ts = active ? Date.now() : 0;
  if (viewerRole === 'astrologer') {
    entry.astroLastActiveAt = ts;
  } else {
    entry.userLastActiveAt = ts;
  }
  activeChatViewers.set(key, entry);
}

function isRecipientCurrentlyViewingChat(sessionId: string, recipientRole: 'user' | 'astrologer'): boolean {
  const key = String(sessionId || '').trim();
  if (!key) return false;
  const entry = activeChatViewers.get(key);
  if (!entry) return false;
  const lastActive = recipientRole === 'astrologer' ? entry.astroLastActiveAt : entry.userLastActiveAt;
  return Boolean(lastActive && Date.now() - lastActive <= ACTIVE_CHAT_VIEWER_TTL_MS);
}

async function markSessionMessagesRead(
  sessionId: string,
  viewerRole: 'user' | 'astrologer'
): Promise<boolean> {
  const key = String(sessionId || '').trim();
  if (!key) return false;
  const oppositeRole: 'user' | 'astrologer' = viewerRole === 'astrologer' ? 'user' : 'astrologer';
  let modified = false;
  let sessionRef: any = null;

  if (mongoose.connection.readyState === 1) {
    try {
      const isObjId = /^[0-9a-fA-F]{24}$/.test(key);
      const query = {
        $or: [{ consultationId: key }, ...(isObjId ? [{ _id: key }] : [])],
      };
      const updateRes = await ConsultationSession.updateOne(
        query,
        { $set: { 'messages.$[m].isRead': true } },
        { arrayFilters: [{ 'm.senderRole': oppositeRole, 'm.isRead': { $ne: true } }] }
      );
      if ((updateRes as any)?.modifiedCount > 0) {
        modified = true;
      }
      sessionRef = await ConsultationSession.findOne(query)
        .select('consultationId userId astrologerId astrologerName')
        .lean();
    } catch {}
  }

  // Also update in-memory session store if present
  const memTarget = inMemoryConsultations.get(key) ||
    Array.from(inMemoryConsultations.values()).find((v) => v.consultationId === key || v._id === key);
  if (memTarget && Array.isArray(memTarget.messages)) {
    memTarget.messages.forEach((m: any) => {
      if (m.senderRole === oppositeRole && m.isRead !== true) {
        m.isRead = true;
        modified = true;
      }
    });
    if (!sessionRef) sessionRef = memTarget;
  }

  if (modified && sessionRef) {
    const resolvedId = sessionRef.consultationId || key;
    if (viewerRole === 'astrologer') {
      if (sessionRef.astrologerId) {
        sseService.notifyUser(sessionRef.astrologerId, { type: 'messages_read', sessionId: resolvedId }).catch(() => null);
      }
      if (sessionRef.astrologerName && sessionRef.astrologerName !== sessionRef.astrologerId) {
        sseService.notifyUser(sessionRef.astrologerName, { type: 'messages_read', sessionId: resolvedId }).catch(() => null);
      }
    } else if (sessionRef.userId) {
      sseService.notifyUser(sessionRef.userId, { type: 'messages_read', sessionId: resolvedId }).catch(() => null);
    }
  }

  return modified;
}

export async function updateChatPresence(req: Request, res: Response): Promise<void> {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : (req.params.id || '');
    const { role, active } = req.body || {};
    const viewerRole: 'user' | 'astrologer' = role === 'astrologer' ? 'astrologer' : 'user';
    const isActive = Boolean(active);
    setChatViewerPresence(id, viewerRole, isActive);
    if (isActive) {
      await markSessionMessagesRead(id, viewerRole);
    }
    sendSuccess(res, 200, 'Chat presence updated', { sessionId: id, role: viewerRole, active: isActive });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to update chat presence');
  }
}

export async function markConsultationRead(req: Request, res: Response): Promise<void> {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : (req.params.id || '');
    const { role } = req.body || {};
    const viewerRole: 'user' | 'astrologer' = role === 'astrologer' ? 'astrologer' : 'user';
    const marked = await markSessionMessagesRead(id, viewerRole);
    sendSuccess(res, 200, 'Consultation messages marked as read', { sessionId: id, role: viewerRole, marked });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to mark consultation as read');
  }
}

/**
 * Parses a YYYY-MM-DD date and a time slot string (e.g. "10:00 AM - 10:30 AM")
 * into a UTC Date representing the slot's start time. Defaults to IST (+05:30)
 * when timezoneOffsetMinutes is not provided.
 */
function parseScheduledStartTime(
  scheduledDate: string,
  scheduledTimeSlot: string,
  timezoneOffsetMinutes?: number
): Date {
  try {
    const [yearStr, monthStr, dayStr] = String(scheduledDate || '').split('-');
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10);
    const day = parseInt(dayStr, 10);
    if (!year || !month || !day) return new Date();

    const startPart = String(scheduledTimeSlot || '').split('-')[0].trim();
    const match = startPart.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    let hours = 10;
    let minutes = 0;
    if (match) {
      hours = parseInt(match[1], 10);
      minutes = parseInt(match[2], 10);
      const meridiem = match[3].toUpperCase();
      if (meridiem === 'PM' && hours < 12) hours += 12;
      if (meridiem === 'AM' && hours === 12) hours = 0;
    }

    // getTimezoneOffset() returns (UTC - local) in minutes, e.g. -330 for IST (+05:30)
    const offsetMins =
      typeof timezoneOffsetMinutes === 'number' && !Number.isNaN(timezoneOffsetMinutes)
        ? timezoneOffsetMinutes
        : -330;
    const utcMs = Date.UTC(year, month - 1, day, hours, minutes, 0, 0) + offsetMins * 60 * 1000;
    return new Date(utcMs);
  } catch {
    return new Date();
  }
}

export const inMemoryConsultations = new Map<string, any>();

export async function startOrGetConsultation(req: Request, res: Response): Promise<void> {
  try {
    const { userId = 'default_user', userName = 'Devotee', astrologerId = 'astro_partner_default', astrologerName = 'Acharya Arjun', channel = 'chat', ratePerMin = 25 } = req.body;

    let session: any = null;

    if (mongoose.connection.readyState === 1) {
      try {
        session = await ConsultationSession.findOne({
          userId,
          astrologerName,
          status: 'active',
        }).sort({ createdAt: -1 }).lean();
      } catch {}
    }

    if (!session) {
      for (const val of inMemoryConsultations.values()) {
        if (val.userId === userId && val.astrologerName === astrologerName && val.status === 'active') {
          session = val;
          break;
        }
      }
    }

    if (!session) {
      // Resolve authoritative rate and avatar set by the astrologer for this channel
      let resolvedRate = Number(ratePerMin) || (channel === 'video' ? 50 : channel === 'audio' ? 35 : 25);
      let resolvedAstroAvatar = '/assets/astrologers/verified_acharya.jpg';
      if (mongoose.connection.readyState === 1) {
        try {
          const isObjId = astrologerId && String(astrologerId).match(/^[0-9a-fA-F]{24}$/);
          const astroAcc = await AstrologerAccount.findOne({
            $or: [
              ...(isObjId ? [{ _id: astrologerId }] : []),
              ...(astrologerName ? [{ name: new RegExp(`^${astrologerName}$`, 'i') }, { displayName: new RegExp(`^${astrologerName}$`, 'i') }] : []),
            ],
          }).lean();
          if (astroAcc?.profilePhoto || astroAcc?.avatarUrl) {
            resolvedAstroAvatar = astroAcc.profilePhoto || astroAcc.avatarUrl || resolvedAstroAvatar;
          }
          if (astroAcc?.pricing) {
            const channelPrice =
              channel === 'video'
                ? astroAcc.pricing.videoRate
                : channel === 'audio'
                ? astroAcc.pricing.callRate
                : astroAcc.pricing.chatRate;
            if (Number(channelPrice) > 0) {
              resolvedRate = Number(channelPrice);
            }
          }
        } catch {}
      }

      const minCredits = resolvedRate;

      // Devotee profile verification & completeness check
      let devoteeProfile: any = null;
      if (mongoose.connection.readyState === 1 && userId) {
        try {
          devoteeProfile = await UserProfile.findOne({ userId }).lean();
        } catch {}
      }

      const hasFullName = Boolean(devoteeProfile?.fullName && devoteeProfile.fullName.trim());
      const hasGender = Boolean(devoteeProfile?.gender && devoteeProfile.gender.trim());
      const hasDob = Boolean(devoteeProfile?.dateOfBirth && devoteeProfile.dateOfBirth.trim());
      const hasBirthTime = Boolean(devoteeProfile?.birthTime && devoteeProfile.birthTime.trim());
      const hasBirthCity = Boolean(devoteeProfile?.birthPlace?.city && devoteeProfile.birthPlace.city.trim());

      if (!hasFullName || !hasGender || !hasDob || !hasBirthTime || !hasBirthCity) {
        sendError(
          res,
          422,
          'Please complete your profile details (Full Name, Gender, Date of Birth, Birth Time, and Birth Place) before starting a consultation so the astrologer can prepare your Janam Kundli.',
          {
            code: 'PROFILE_INCOMPLETE',
            missing: {
              fullName: !hasFullName,
              gender: !hasGender,
              dateOfBirth: !hasDob,
              birthTime: !hasBirthTime,
              birthPlaceCity: !hasBirthCity,
            },
          }
        );
        return;
      }

      // Devotee credit balance pre-check (Mingo credit logic)
      if (devoteeProfile && (devoteeProfile.walletBalance || 0) < minCredits) {
        sendError(
          res,
          402,
          `Insufficient credits (${devoteeProfile.walletBalance || 0} credits available). Minimum ${minCredits} credits required to start this consultation. Please recharge.`,
          { minCreditsRequired: minCredits, currentCredits: devoteeProfile.walletBalance || 0 }
        );
        return;
      }

      const consultationId = 'CHAT-' + Math.floor(10000 + Math.random() * 90000);
      const initialNotice = {
        id: 'sys_' + Date.now(),
        senderId: 'system',
        senderRole: 'system' as any,
        senderName: 'System',
        text: `Consultation session connected with ${astrologerName}. Ask your question below — timer and billing will begin once ${astrologerName} sends the first reply.`,
        time: formatISTTime(),
        timestamp: new Date(),
      };

      const newSessionPayload = {
        consultationId,
        userId,
        userName: devoteeProfile.fullName || userName,
        userAvatar: devoteeProfile.avatarUrl || '',
        devoteeDetails: devoteeProfile,
        astrologerId,
        astrologerName,
        astrologerAvatar: resolvedAstroAvatar,
        channel,
        status: 'active',
        ratePerMin: resolvedRate,
        messages: [initialNotice],
        startedAt: new Date(),
        totalMinutes: 0,
        totalBilled: 0,
        astrologerRepliedAt: undefined,
        createdAt: new Date(),
      };

      if (mongoose.connection.readyState === 1) {
        try {
          session = await ConsultationSession.create(newSessionPayload);
        } catch {}
      }

      if (!session) {
        session = newSessionPayload;
      }

      inMemoryConsultations.set(consultationId, session);
    }

    sendSuccess(res, 200, 'Consultation chat session active', session);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to start consultation session');
  }
}

export async function requestConsultation(req: Request, res: Response): Promise<void> {
  try {
    const {
      userId = 'default_user',
      userName = 'Devotee',
      userAvatar = '',
      astrologerId = 'astro_partner_default',
      astrologerName = 'Acharya Arjun',
      astrologerAvatar = '/assets/astrologers/verified_acharya.jpg',
      channel = 'chat',
      ratePerMin = 25,
      topic = 'General Janam Kundli Guidance',
    } = req.body;

    const rate = Number(ratePerMin) || 25;

    // Devotee profile verification & completeness check
    let devoteeProfile: any = null;
    if (mongoose.connection.readyState === 1 && userId) {
      try {
        devoteeProfile = await UserProfile.findOne({ userId }).lean();
      } catch {}
    }

    const hasFullName = Boolean(devoteeProfile?.fullName && devoteeProfile.fullName.trim());
    const hasGender = Boolean(devoteeProfile?.gender && devoteeProfile.gender.trim());
    const hasDob = Boolean(devoteeProfile?.dateOfBirth && devoteeProfile.dateOfBirth.trim());
    const hasBirthTime = Boolean(devoteeProfile?.birthTime && devoteeProfile.birthTime.trim());
    const hasBirthCity = Boolean(devoteeProfile?.birthPlace?.city && devoteeProfile.birthPlace.city.trim());

    if (!hasFullName || !hasGender || !hasDob || !hasBirthTime || !hasBirthCity) {
      sendError(
        res,
        422,
        'Please complete your profile details (Full Name, Gender, Date of Birth, Birth Time, and Birth Place) before starting a consultation so the astrologer can prepare your Janam Kundli.',
        {
          code: 'PROFILE_INCOMPLETE',
          missing: {
            fullName: !hasFullName,
            gender: !hasGender,
            dateOfBirth: !hasDob,
            birthTime: !hasBirthTime,
            birthPlaceCity: !hasBirthCity,
          },
        }
      );
      return;
    }

    // Devotee credit balance pre-check (Mingo credit logic)
    if (devoteeProfile && (devoteeProfile.walletBalance || 0) < rate) {
      sendError(
        res,
        402,
        `Insufficient credits (${devoteeProfile.walletBalance || 0} credits available). Minimum ${rate} credits required to request consultation. Please recharge.`,
        { minCreditsRequired: rate, currentCredits: devoteeProfile.walletBalance || 0 }
      );
      return;
    }

    const consultationId = 'REQ-' + Math.floor(10000 + Math.random() * 90000);
    const initialMessage = {
      id: 'msg_' + Date.now(),
      senderId: userId,
      senderRole: 'user' as const,
      senderName: devoteeProfile.fullName || userName,
      text: `Namaste Acharya ji 🙏\nI have requested a ${channel} consultation on "${topic}". Please accept to begin.`,
      time: formatISTTime(),
      timestamp: new Date(),
    };

    const newSessionPayload = {
      consultationId,
      userId,
      userName: devoteeProfile.fullName || userName,
      userAvatar: devoteeProfile.avatarUrl || userAvatar,
      devoteeDetails: devoteeProfile,
      astrologerId,
      astrologerName,
      astrologerAvatar,
      channel,
      status: 'pending',
      topic,
      ratePerMin: rate,
      messages: [initialMessage],
      startedAt: undefined,
      totalMinutes: 0,
      totalBilled: 0,
      createdAt: new Date(),
    };

    let session: any = null;
    if (mongoose.connection.readyState === 1) {
      try {
        session = await ConsultationSession.create(newSessionPayload);
        // Dispatch in-app notification to astrologer
        await Notification.create({
          notificationId: `NOTIF_REQ_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          userId: astrologerId,
          title: `New Consultation Request 🌟`,
          message: `${userName} has requested a ${channel} consultation${topic ? ` on: "${topic}"` : ''} (₹${rate}/min).`,
          type: 'consultation',
          isRead: false,
          actionRoute: 'astrologer_dashboard',
          iconName: 'chatbubble-ellipses-outline',
          iconColor: '#D4AF37',
        }).catch(() => null);
      } catch {}
    }

    if (!session) {
      session = newSessionPayload;
    }

    inMemoryConsultations.set(consultationId, session);

    // Notify astrologer on device + in real time via SSE
    PushService.sendPushNotification(astrologerId, {
      title: 'New Consultation Request 🌟',
      body: `${userName} has requested a ${channel} consultation${topic ? ` (${topic})` : ''}.`,
      priority: 'high',
      data: {
        type: 'incoming_request',
        consultationId,
        channel,
        role: 'astrologer',
      },
    }).catch(() => null);

    sseService.notifyUser(astrologerId, {
      type: 'incoming_request',
      consultationId,
      userName,
      channel,
      topic,
      ratePerMin: rate,
    }).catch(() => null);

    sendSuccess(res, 201, 'Consultation request sent to astrologer', session);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to submit consultation request');
  }
}

export async function scheduleConsultation(req: Request, res: Response): Promise<void> {
  try {
    const {
      userId = 'default_user',
      userName = 'Devotee',
      userAvatar = '',
      astrologerId = 'astro_partner_default',
      astrologerName = 'Acharya Arjun',
      astrologerAvatar = '/assets/astrologers/verified_acharya.jpg',
      channel = 'chat',
      ratePerMin = 25,
      topic = '',
      scheduledDate,
      scheduledTimeSlot,
      timezoneOffsetMinutes,
    } = req.body;

    // Devotee profile verification
    let devoteeProfile: any = null;
    if (mongoose.connection.readyState === 1 && userId) {
      try {
        devoteeProfile = await UserProfile.findOne({ userId }).lean();
      } catch {}
    }

    const hasFullName = Boolean(devoteeProfile?.fullName && devoteeProfile.fullName.trim());
    const hasGender = Boolean(devoteeProfile?.gender && devoteeProfile.gender.trim());
    const hasDob = Boolean(devoteeProfile?.dateOfBirth && devoteeProfile.dateOfBirth.trim());
    const hasBirthTime = Boolean(devoteeProfile?.birthTime && devoteeProfile.birthTime.trim());
    const hasBirthCity = Boolean(devoteeProfile?.birthPlace?.city && devoteeProfile.birthPlace.city.trim());

    if (!hasFullName || !hasGender || !hasDob || !hasBirthTime || !hasBirthCity) {
      sendError(
        res,
        422,
        'Please complete your profile details (Full Name, Gender, Date of Birth, Birth Time, and Birth Place) before scheduling a consultation so the astrologer can prepare your Janam Kundli.',
        {
          code: 'PROFILE_INCOMPLETE',
          missing: {
            fullName: !hasFullName,
            gender: !hasGender,
            dateOfBirth: !hasDob,
            birthTime: !hasBirthTime,
            birthPlaceCity: !hasBirthCity,
          },
        }
      );
      return;
    }

    const consultationId = 'SCHED-' + Math.floor(10000 + Math.random() * 90000);
    const resolvedDate = scheduledDate || getISTDateKey();
    const resolvedSlot = scheduledTimeSlot || '10:00 AM - 10:30 AM';
    const cleanTopic = typeof topic === 'string' ? topic.trim() : '';
    const resolvedUserName = devoteeProfile.fullName || userName;
    const scheduledStart = parseScheduledStartTime(resolvedDate, resolvedSlot, timezoneOffsetMinutes);

    const scheduledPayload = {
      consultationId,
      userId,
      userName: resolvedUserName,
      userAvatar: devoteeProfile.avatarUrl || userAvatar,
      devoteeDetails: devoteeProfile,
      astrologerId,
      astrologerName,
      astrologerAvatar,
      channel,
      status: 'scheduled' as const,
      topic: cleanTopic,
      ratePerMin: Number(ratePerMin) || 25,
      scheduledDate: resolvedDate,
      scheduledTimeSlot: resolvedSlot,
      scheduledFor: scheduledStart,
      reminder30MinSent: false,
      messages: [
        {
          id: 'msg_' + Date.now(),
          senderId: 'system',
          senderRole: 'astrologer' as const,
          senderName: 'System',
          text: `Sacred ${channel} consultation successfully scheduled for ${resolvedDate} at ${resolvedSlot}.${cleanTopic ? ` Purpose: ${cleanTopic}` : ''}`,
          time: formatISTTime(),
          timestamp: new Date(),
        },
      ],
      startedAt: undefined,
      totalMinutes: 0,
      totalBilled: 0,
      createdAt: new Date(),
    };

    const purposeSuffix = cleanTopic ? ` • Purpose: ${cleanTopic}` : '';
    const astroTitle = `New Scheduled Consultation 📅`;
    const astroMessage = `${resolvedUserName} scheduled a ${channel} consultation on ${resolvedDate} (${resolvedSlot})${purposeSuffix}.`;
    const userTitle = `Consultation Scheduled 📅`;
    const userMessage = `Your ${channel} consultation with ${astrologerName} is scheduled for ${resolvedDate} (${resolvedSlot})${purposeSuffix}.`;

    let session: any = null;
    if (mongoose.connection.readyState === 1) {
      try {
        session = await ConsultationSession.create(scheduledPayload);
        const ts = Date.now();
        // Create in-app notifications for BOTH astrologer and user
        await Promise.all([
          Notification.create({
            notificationId: `NOTIF_SCHED_A_${ts}_${Math.floor(Math.random() * 1000)}`,
            userId: astrologerId,
            title: astroTitle,
            message: astroMessage,
            type: 'consultation',
            isRead: false,
            actionRoute: 'sessions',
            actionParams: { sessionId: consultationId, devoteeName: resolvedUserName },
            iconName: 'calendar-outline',
            iconColor: '#D4AF37',
          }).catch(() => null),
          Notification.create({
            notificationId: `NOTIF_SCHED_U_${ts}_${Math.floor(Math.random() * 1000)}`,
            userId,
            title: userTitle,
            message: userMessage,
            type: 'consultation',
            isRead: false,
            actionRoute: 'verified_astrologers',
            actionParams: { sessionId: consultationId, astrologerName },
            iconName: 'calendar-outline',
            iconColor: '#800000',
          }).catch(() => null),
        ]);
      } catch {}
    }

    if (!session) {
      session = scheduledPayload;
    }
    inMemoryConsultations.set(consultationId, session);

    // Send on-device push notifications to BOTH astrologer and user
    PushService.sendPushNotification(astrologerId, {
      title: astroTitle,
      body: astroMessage,
      priority: 'high',
      data: {
        type: 'scheduled_consultation',
        consultationId,
        scheduledDate: resolvedDate,
        scheduledTimeSlot: resolvedSlot,
        role: 'astrologer',
      },
    }).catch(() => null);

    PushService.sendPushNotification(userId, {
      title: userTitle,
      body: userMessage,
      priority: 'high',
      data: {
        type: 'scheduled_consultation',
        consultationId,
        scheduledDate: resolvedDate,
        scheduledTimeSlot: resolvedSlot,
        role: 'user',
      },
    }).catch(() => null);

    // Real-time SSE notifications to BOTH astrologer and user
    sseService.notifyUser(astrologerId, {
      type: 'scheduled_consultation',
      consultationId,
      userName: resolvedUserName,
      scheduledDate: resolvedDate,
      scheduledTimeSlot: resolvedSlot,
      topic: cleanTopic,
    }).catch(() => null);

    sseService.notifyUser(userId, {
      type: 'scheduled_consultation',
      consultationId,
      astrologerName,
      scheduledDate: resolvedDate,
      scheduledTimeSlot: resolvedSlot,
      topic: cleanTopic,
    }).catch(() => null);

    sendSuccess(res, 201, 'Consultation session scheduled successfully', session);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to schedule consultation');
  }
}

export async function respondToConsultation(req: Request, res: Response): Promise<void> {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : (req.params.id || '');
    const { decision, reason = '' } = req.body; // 'accepted' | 'rejected'

    if (!['accepted', 'rejected'].includes(decision)) {
      sendError(res, 400, 'Invalid decision. Must be "accepted" or "rejected"');
      return;
    }

    let session: any = null;
    if (mongoose.connection.readyState === 1) {
      try {
        session = await ConsultationSession.findOne({
          $or: [{ consultationId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
        });
      } catch {}
    }

    if (!session) {
      session = inMemoryConsultations.get(id);
      if (!session) {
        for (const val of inMemoryConsultations.values()) {
          if (val.consultationId === id) {
            session = val;
            break;
          }
        }
      }
    }

    if (!session) {
      sendError(res, 404, 'Consultation session not found');
      return;
    }

    const now = new Date();
    const timeStr = formatISTTime(now);

    if (decision === 'accepted') {
      session.status = 'active';
      session.isAccepted = true;
      session.startedAt = session.startedAt || now;
      session.connectedAt = session.connectedAt || now;

      const welcomeMsg = {
        id: 'msg_' + Date.now(),
        senderId: session.astrologerId,
        senderRole: 'astrologer' as const,
        senderName: session.astrologerName,
        text: `Namaste ${session.userName} 🙏\nI have accepted your consultation on "${session.topic || 'Vedic Guidance'}". Your chart is open in front of me. How may I guide you?`,
        time: timeStr,
        timestamp: now,
      };

      if (!session.messages) session.messages = [];
      session.messages.push(welcomeMsg);

      if (mongoose.connection.readyState === 1) {
        await Notification.create({
          notificationId: `NOTIF_ACC_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          userId: session.userId,
          title: `Consultation Accepted! 🌟`,
          message: `${session.astrologerName} has accepted your request. Your live consultation is now active.`,
          type: 'consultation',
          isRead: false,
          actionRoute: 'consultation_chat',
          actionParams: {
            sessionId: session.consultationId,
            astrologerId: session.astrologerId,
            astrologerName: session.astrologerName,
          },
          iconName: 'chatbubbles-outline',
          iconColor: '#2E7D32',
        }).catch(() => null);
      }
      if (session.userId) {
        PushService.sendPushNotification(session.userId, {
          title: 'Consultation Accepted! 🌟',
          body: `${session.astrologerName} has accepted your request. Your live consultation is now active.`,
          priority: 'high',
          data: {
            type: 'consultation_accepted',
            actionRoute: 'consultation_chat',
            consultationId: session.consultationId,
            sessionId: session.consultationId,
            astrologerId: session.astrologerId,
            astrologerName: session.astrologerName,
            channel: session.channel,
          },
        }).catch(() => null);
      }
    } else {
      session.status = 'rejected';
      session.rejectionReason = reason || 'Acharya is currently occupied in rituals. Please try again shortly.';
      session.endedAt = now;

      if (mongoose.connection.readyState === 1) {
        await Notification.create({
          notificationId: `NOTIF_REJ_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          userId: session.userId,
          title: `Consultation Declined`,
          message: `${session.astrologerName} was unable to accept your request at this time: ${session.rejectionReason}`,
          type: 'consultation',
          isRead: false,
          actionRoute: 'verified_astrologers',
          actionParams: {
            astrologerId: session.astrologerId,
            astrologerName: session.astrologerName,
          },
          iconName: 'close-circle-outline',
          iconColor: '#C62828',
        }).catch(() => null);
      }
      if (session.userId) {
        PushService.sendPushNotification(session.userId, {
          title: 'Consultation Declined',
          body: `${session.astrologerName} was unable to accept your request: ${session.rejectionReason}`,
          data: {
            type: 'consultation_rejected',
            actionRoute: 'verified_astrologers',
            consultationId: session.consultationId,
            astrologerId: session.astrologerId,
            astrologerName: session.astrologerName,
          },
        }).catch(() => null);
      }
    }

    if (session.save) {
      await session.save().catch(() => null);
    }
    inMemoryConsultations.set(session.consultationId, session);

    // Real-time SSE alert to devotee
    sseService.notifyUser(session.userId, {
      type: 'consultation_response',
      decision,
      consultationId: session.consultationId,
      astrologerName: session.astrologerName,
      channel: session.channel,
    }).catch(() => null);

    sendSuccess(res, 200, `Consultation ${decision} successfully`, session);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to update consultation response');
  }
}

export async function getConsultationById(req: Request, res: Response): Promise<void> {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : (req.params.id || '');
    let session: any = null;

    if (mongoose.connection.readyState === 1) {
      try {
        session = await ConsultationSession.findOne({
          $or: [{ consultationId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
        }).lean();
      } catch {}
    }

    if (!session) {
      session = inMemoryConsultations.get(id);
    }

    if (!session) {
      // Look up in memory values
      for (const val of inMemoryConsultations.values()) {
        if (val.consultationId === id || val._id === id) {
          session = val;
          break;
        }
      }
    }

    if (!session) {
      sendError(res, 404, 'Consultation session not found');
      return;
    }

    session = { ...session };
    const viewerRoleQuery = String(req.query.viewerRole || '').trim();
    if (viewerRoleQuery === 'user' || viewerRoleQuery === 'astrologer') {
      const targetId = session.consultationId || id;
      setChatViewerPresence(targetId, viewerRoleQuery, true);
      await markSessionMessagesRead(targetId, viewerRoleQuery);
      const oppositeRole = viewerRoleQuery === 'astrologer' ? 'user' : 'astrologer';
      if (Array.isArray(session.messages)) {
        session.messages = session.messages.map((m: any) =>
          m.senderRole === oppositeRole ? { ...m, isRead: true } : m
        );
      }
    }
    if (session.userId) {
      try {
        if (mongoose.connection.readyState === 1) {
          const userProfile = await UserProfile.findOne({ userId: session.userId }).lean();
          if (userProfile) {
            session.userAvatar = session.userAvatar || userProfile.avatarUrl || '';
            session.devoteeDetails = userProfile;
          }
          const kundli = await Kundli.findOne({ userId: session.userId }).lean();
          if (kundli) {
            session.devoteeKundli = kundli;
          }
        }
      } catch {}
    }

    sendSuccess(res, 200, 'Consultation details retrieved', session);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch consultation');
  }
}

export async function sendMessage(req: Request, res: Response): Promise<void> {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : (req.params.id || '');
    const { senderId, senderRole, senderName, text, imageUrl } = req.body;

    if ((!text || String(text).trim().length === 0) && !imageUrl) {
      sendError(res, 400, 'Message text or image is required');
      return;
    }

    const now = new Date();
    const timeStr = formatISTTime(now);

    const newMsg = {
      id: 'msg_' + Date.now(),
      senderId: senderId || 'user_anon',
      senderRole: (senderRole === 'astrologer' ? 'astrologer' : 'user') as 'user' | 'astrologer',
      senderName: senderName || 'Devotee',
      text: String(text || '').trim(),
      imageUrl: imageUrl || '',
      time: timeStr,
      timestamp: now,
      isRead: false,
    };

    let session: any = null;

    const updateDoc: any = { $push: { messages: newMsg } };
    if (senderRole === 'astrologer') {
      updateDoc.$setOnInsert = { astrologerRepliedAt: now };
    }

    if (mongoose.connection.readyState === 1) {
      try {
        session = await ConsultationSession.findOneAndUpdate(
          { $or: [{ consultationId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }] },
          updateDoc,
          { new: true }
        ).lean();

        if (session && senderRole === 'astrologer' && !session.astrologerRepliedAt) {
          session = await ConsultationSession.findOneAndUpdate(
            { consultationId: session.consultationId },
            { $set: { astrologerRepliedAt: now } },
            { new: true }
          ).lean();
        }
      } catch {}
    }

    if (!session) {
      session = inMemoryConsultations.get(id);
      if (!session) {
        for (const val of inMemoryConsultations.values()) {
          if (val.consultationId === id) {
            session = val;
            break;
          }
        }
      }

      if (session) {
        if (!Array.isArray(session.messages)) session.messages = [];
        session.messages.push(newMsg);
        if (senderRole === 'astrologer' && !session.astrologerRepliedAt) {
          session.astrologerRepliedAt = now;
        }
        inMemoryConsultations.set(session.consultationId, session);
      }
    }

    if (!session) {
      // Auto-create session so messages are never dropped
      const autoSession = {
        consultationId: id,
        userId: senderRole === 'user' ? (senderId || 'default_user') : 'default_user',
        userName: senderRole === 'user' ? (senderName || 'Devotee') : 'Devotee',
        astrologerId: senderRole === 'astrologer' ? (senderId || 'astro_partner_default') : 'astro_partner_default',
        astrologerName: senderRole === 'astrologer' ? (senderName || 'Acharya') : 'Acharya Arjun',
        channel: 'chat' as const,
        status: 'active' as const,
        ratePerMin: 25,
        messages: [newMsg],
        startedAt: now,
        totalMinutes: 0,
        totalBilled: 0,
        astrologerRepliedAt: senderRole === 'astrologer' ? now : undefined,
      };
      if (mongoose.connection.readyState === 1) {
        try {
          session = await ConsultationSession.create(autoSession);
        } catch {}
      }
      if (!session) {
        session = autoSession;
      }
      inMemoryConsultations.set(id, session);
    }

    // Real-time SSE alert to both parties so neither side ever misses a message
    const notificationPayload = {
      type: 'new_message',
      sessionId: session.consultationId,
      senderId: newMsg.senderId,
      senderName: newMsg.senderName,
      senderRole: newMsg.senderRole,
      text: newMsg.text,
      imageUrl: newMsg.imageUrl,
      time: newMsg.time,
      channel: session.channel,
    };

    if (session.userId) {
      sseService.notifyUser(session.userId, notificationPayload).catch(() => null);
    }
    if (session.astrologerId) {
      sseService.notifyUser(session.astrologerId, notificationPayload).catch(() => null);
    }
    if (session.astrologerName && session.astrologerName !== session.astrologerId) {
      sseService.notifyUser(session.astrologerName, notificationPayload).catch(() => null);
    }

    // On-device push notification to the opposite party for new chat messages
    const recipientId = newMsg.senderRole === 'user' ? session.astrologerId : session.userId;
    const recipientRole: 'user' | 'astrologer' = newMsg.senderRole === 'user' ? 'astrologer' : 'user';
    const isViewingThisChat =
      isRecipientCurrentlyViewingChat(session.consultationId, recipientRole) ||
      isRecipientCurrentlyViewingChat(id, recipientRole);
    if (recipientId && !isViewingThisChat) {
      const preview = newMsg.text ? newMsg.text.slice(0, 100) : 'Sent an image';
      PushService.sendPushNotification(recipientId, {
        title: `New message from ${newMsg.senderName}`,
        body: preview,
        priority: 'high',
        data: {
          type: 'new_message',
          sessionId: session.consultationId,
          senderId: newMsg.senderId,
          senderRole: newMsg.senderRole,
        },
      }).catch(() => null);
    }

    sendSuccess(res, 200, 'Message sent successfully', {
      message: newMsg,
      session,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to send message');
  }
}

export async function getUserConsultations(req: Request, res: Response): Promise<void> {
  try {
    const userId = Array.isArray(req.params.userId) ? req.params.userId[0] : (req.params.userId || '');
    let list: any[] = [];

    if (mongoose.connection.readyState === 1) {
      try {
        list = await ConsultationSession.find({ userId }).sort({ updatedAt: -1 }).lean();
      } catch {}
    }

    for (const val of inMemoryConsultations.values()) {
      if (val.userId === userId && !list.some((it) => it.consultationId === val.consultationId)) {
        list.push(val);
      }
    }

    sendSuccess(res, 200, 'User consultations retrieved', list);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch user consultations');
  }
}

export async function getAstrologerConsultations(req: Request, res: Response): Promise<void> {
  try {
    const astrologerName = Array.isArray(req.params.astrologerName) ? req.params.astrologerName[0] : (req.params.astrologerName || '');
    const cleanName = decodeURIComponent(astrologerName || '').trim();
    let list: any[] = [];

    const nameTerms = new Set<string>();
    const idTerms = new Set<string>();
    if (cleanName) {
      nameTerms.add(cleanName);
      idTerms.add(cleanName);
    }

    if (mongoose.connection.readyState === 1) {
      try {
        const escaped = cleanName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const isObjId = /^[0-9a-fA-F]{24}$/.test(cleanName);
        const acc = await AstrologerAccount.findOne({
          $or: [
            ...(isObjId ? [{ _id: cleanName }] : []),
            { email: cleanName },
            { name: new RegExp(`^${escaped}$`, 'i') },
            { displayName: new RegExp(`^${escaped}$`, 'i') },
          ],
        }).lean();

        if (acc) {
          idTerms.add(String(acc._id));
          if (acc.email) idTerms.add(acc.email);
          if (acc.name) nameTerms.add(acc.name);
          if (acc.displayName) nameTerms.add(acc.displayName);
        }

        const orClauses: any[] = [];
        for (const idT of idTerms) {
          orClauses.push({ astrologerId: idT });
        }
        for (const nT of nameTerms) {
          const esc = nT.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          orClauses.push({ astrologerName: new RegExp(esc, 'i') });
        }

        list = await ConsultationSession.find(
          orClauses.length ? { $or: orClauses } : {}
        ).sort({ updatedAt: -1 }).lean();
      } catch {}
    }

    const lowerNames = Array.from(nameTerms).map((s) => s.toLowerCase());
    const lowerIds = Array.from(idTerms).map((s) => s.toLowerCase());
    for (const val of inMemoryConsultations.values()) {
      const matchesMem =
        lowerIds.includes(String(val.astrologerId || '').toLowerCase()) ||
        lowerNames.some((n) => String(val.astrologerName || '').toLowerCase().includes(n));
      if (
        matchesMem &&
        !list.some((it) => it.consultationId === val.consultationId)
      ) {
        list.push(val);
      }
    }

    sendSuccess(res, 200, 'Astrologer consultations retrieved', list);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch astrologer consultations');
  }
}

export async function endConsultation(req: Request, res: Response): Promise<void> {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : (req.params.id || '');
    const now = new Date();

    let session: any = null;
    if (mongoose.connection.readyState === 1) {
      try {
        session = await ConsultationSession.findOne({
          $or: [{ consultationId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
        });
      } catch {}
    }

    if (!session) {
      session = inMemoryConsultations.get(id);
      if (!session) {
        for (const val of inMemoryConsultations.values()) {
          if (val.consultationId === id) {
            session = val;
            break;
          }
        }
      }
    }

    if (!session) {
      sendError(res, 404, 'Consultation session not found');
      return;
    }

    if (session.status === 'completed') {
      sendSuccess(res, 200, 'Consultation session was already concluded', session);
      return;
    }

    let elapsedMin = 0;
    let totalSessionCost = 0;
    const rate = Number(session.ratePerMin) || 25;

    if (session.channel === 'chat') {
      if (session.astrologerRepliedAt) {
        const start = new Date(session.astrologerRepliedAt).getTime();
        const elapsedSec = Math.max(0, Math.floor((now.getTime() - start) / 1000));
        elapsedMin = elapsedSec > 0 ? Math.max(1, Math.ceil(elapsedSec / 60)) : 1;
        totalSessionCost = elapsedMin * rate;
      } else {
        // Astrologer NEVER replied! 0 minutes, 0 billed.
        elapsedMin = 0;
        totalSessionCost = 0;
      }
    } else {
      const start = new Date(session.startedAt || now).getTime();
      const elapsedSec = Math.max(0, Math.floor((now.getTime() - start) / 1000));
      elapsedMin = elapsedSec > 0 ? Math.max(1, Math.ceil(elapsedSec / 60)) : 1;
      totalSessionCost = elapsedMin * rate;
    }

    // Only bill the remaining unbilled amount (avoid double-billing minutes already deducted via deductConsultationMinute)
    const alreadyBilled = Math.max(0, Number(session.totalBilled) || 0);
    const remainingToBill = Math.max(0, totalSessionCost - alreadyBilled);
    let actualRemainingDebit = remainingToBill;

    session.status = 'completed';
    session.endedAt = now;
    session.totalMinutes = elapsedMin;

    // 1. Cut remaining unbilled amount from devotee wallet ONLY if remainingToBill > 0 (never negative)
    if (remainingToBill > 0 && mongoose.connection.readyState === 1 && session.userId) {
      try {
        const currentUser = await UserProfile.findOne({ userId: session.userId }).lean();
        const availableBal = Math.max(0, Number(currentUser?.walletBalance) || 0);
        actualRemainingDebit = Math.min(remainingToBill, availableBal);

        if (actualRemainingDebit > 0) {
          const user = await UserProfile.findOneAndUpdate(
            { userId: session.userId, walletBalance: { $gte: actualRemainingDebit } },
            { $inc: { walletBalance: -actualRemainingDebit } },
            { new: true }
          );

          const finalBal = Math.max(0, user?.walletBalance ?? (availableBal - actualRemainingDebit));
          const debitTxnId = `TXN_CONSULT_DEBIT_${session.consultationId}`;
          const finalTotalBilled = alreadyBilled + actualRemainingDebit;
          await WalletTransaction.findOneAndUpdate(
            { transactionId: debitTxnId },
            {
              $set: {
                transactionId: debitTxnId,
                userId: session.userId,
                type: 'debit',
                amount: finalTotalBilled,
                balanceAfter: finalBal,
                title: `Consultation Fee: ${session.astrologerName}`,
                description: `${session.channel || 'Chat'} consultation • ${elapsedMin} min @ ₹${rate}/min`,
                category: 'consultation',
                status: 'completed',
                metadata: {
                  consultationId: session.consultationId,
                  sessionId: session.consultationId,
                  astrologerName: session.astrologerName,
                  channel: session.channel,
                  minutes: elapsedMin,
                  ratePerMin: rate,
                },
              },
            },
            { upsert: true, new: true }
          ).catch(() => null);
        }
      } catch (err) {
        console.warn('Devotee debit error:', err);
      }
    } else if (mongoose.connection.readyState !== 1) {
      actualRemainingDebit = remainingToBill;
    }

    const billed = alreadyBilled + actualRemainingDebit;
    session.totalBilled = billed;

    if (billed > 0 && mongoose.connection.readyState === 1 && session.userId) {
      await Notification.create({
        notificationId: `NOTIF_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        userId: session.userId,
        title: 'Consultation Complete & Billed 🙏',
        message: `₹${billed} debited for your ${elapsedMin}-minute consultation with ${session.astrologerName}.`,
        type: 'consultation',
        isRead: false,
        actionRoute: 'recharge',
        iconName: 'wallet-outline',
        iconColor: '#7B1FA2',
      }).catch(() => null);

      PushService.sendPushNotification(session.userId, {
        title: 'Consultation Complete & Billed 🙏',
        body: `₹${billed} debited for your ${elapsedMin}-minute consultation with ${session.astrologerName}.`,
        data: { type: 'consultation_ended', consultationId: session.consultationId },
      }).catch(() => null);
    }

    // 2. Credit remaining unbilled amount to astrologer & record earnings transaction
    if (billed > 0 && mongoose.connection.readyState === 1) {
      try {
        const updatedAstro = await AstrologerAccount.findOneAndUpdate(
          {
            $or: [
              { _id: session.astrologerId?.match(/^[0-9a-fA-F]{24}$/) ? session.astrologerId : null },
              { name: new RegExp(session.astrologerName, 'i') },
              { displayName: new RegExp(session.astrologerName, 'i') },
            ],
          },
          {
            $inc: {
              walletBalance: actualRemainingDebit,
              totalEarnings: actualRemainingDebit,
              completedConsultations: 1,
            },
          },
          { new: true }
        ).catch(() => null);

        // Upsert full session credit transaction for astrologer (single ledger row per session)
        const creditTxnId = `TXN_CONSULT_CREDIT_${session.consultationId}`;
        const astroUserId = session.astrologerId || session.astrologerName;
        await WalletTransaction.findOneAndUpdate(
          { transactionId: creditTxnId },
          {
            $set: {
              transactionId: creditTxnId,
              userId: astroUserId,
              type: 'credit',
              amount: billed,
              balanceAfter: updatedAstro?.walletBalance || billed,
              title: `Consultation Dakshina: ${session.userName}`,
              description: `${(session.channel || 'Chat').toUpperCase()} consultation • ${elapsedMin} min @ ₹${rate}/min`,
              category: 'consultation',
              status: 'completed',
              metadata: {
                consultationId: session.consultationId,
                sessionId: session.consultationId,
                devoteeName: session.userName,
                channel: session.channel,
                minutes: elapsedMin,
                ratePerMin: rate,
              },
            },
          },
          { upsert: true, new: true }
        ).catch(() => null);

        await Notification.create({
          notificationId: `NOTIF_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          userId: session.astrologerId,
          title: 'Earnings Credited! 💰',
          message: `₹${billed} has been credited to your payout wallet for consultation with ${session.userName}.`,
          type: 'consultation',
          isRead: false,
          actionRoute: 'astrologer_dashboard',
          iconName: 'cash-outline',
          iconColor: '#2E7D32',
        }).catch(() => null);

        if (session.astrologerId) {
          PushService.sendPushNotification(session.astrologerId, {
            title: 'Earnings Credited! 💰',
            body: `₹${billed} has been credited to your payout wallet for consultation with ${session.userName}.`,
            data: { type: 'earnings_credited', consultationId: session.consultationId },
          }).catch(() => null);
        }
      } catch (err) {
        console.warn('Astrologer credit error:', err);
      }
    }

    if (session.save) {
      await session.save().catch(() => null);
    }
    inMemoryConsultations.set(session.consultationId, session);

    sendSuccess(res, 200, 'Consultation session concluded, amount debited from devotee and credited to astrologer', {
      session,
      billingSummary: {
        totalMinutes: elapsedMin,
        ratePerMin: rate,
        totalBilled: billed,
        debitedFromDevotee: billed,
        creditedToAstrologer: billed,
      },
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to end consultation');
  }
}

export async function getAllConsultationsAdmin(req: Request, res: Response): Promise<void> {
  try {
    const { channel, status, search, astrologerName } = req.query;
    const dateRange = parseDateRangeQuery(req.query);
    const createdAtFilter = buildDateFieldFilter(dateRange);
    let list: any[] = [];

    if (mongoose.connection.readyState === 1) {
      const query: any = {};
      if (channel && channel !== 'all') {
        query.channel = channel;
      }
      if (status && status !== 'all') {
        query.status = status;
      }
      if (astrologerName) {
        query.astrologerName = new RegExp(String(astrologerName), 'i');
      }
      if (createdAtFilter) {
        query.$or = [{ startedAt: createdAtFilter }, { createdAt: createdAtFilter }];
      }
      list = await ConsultationSession.find(query).sort({ createdAt: -1 }).lean();
    } else {
      sendError(res, 503, 'Database unavailable');
      return;
    }

    // Apply in-memory filters
    if (dateRange.hasFilter) {
      list = list.filter((it) => matchesDateRange(it.startedAt || it.createdAt, dateRange));
    }
    if (channel && channel !== 'all') {
      list = list.filter((it) => it.channel === channel);
    }
    if (status && status !== 'all') {
      list = list.filter((it) => it.status === status);
    }
    if (astrologerName) {
      const an = String(astrologerName).toLowerCase();
      list = list.filter((it) => it.astrologerName && it.astrologerName.toLowerCase().includes(an));
    }
    if (search) {
      const q = String(search).toLowerCase();
      list = list.filter(
        (it) =>
          (it.consultationId && it.consultationId.toLowerCase().includes(q)) ||
          (it.userName && it.userName.toLowerCase().includes(q)) ||
          (it.astrologerName && it.astrologerName.toLowerCase().includes(q)) ||
          (it.topic && it.topic.toLowerCase().includes(q)) ||
          (Array.isArray(it.messages) && it.messages.some((m: any) => m.text && m.text.toLowerCase().includes(q)))
      );
    }

    // Sort newest first
    list.sort(
      (a, b) =>
        new Date(b.createdAt || b.startedAt || 0).getTime() -
        new Date(a.createdAt || a.startedAt || 0).getTime()
    );

    const metrics = {
      totalConsultations: list.length,
      activeSessions: list.filter((c) => c.status === 'active').length,
      totalChats: list.filter((c) => c.channel === 'chat').length,
      totalAudioCalls: list.filter((c) => c.channel === 'audio').length,
      totalVideoCalls: list.filter((c) => c.channel === 'video').length,
      totalMinutes: list.reduce((acc, curr) => acc + (Number(curr.totalMinutes) || 0), 0),
      totalBilled: list.reduce((acc, curr) => acc + (Number(curr.totalBilled) || 0), 0),
    };

    sendSuccess(res, 200, 'Consultations retrieved successfully for admin portal', {
      metrics,
      consultations: list,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch admin consultations');
  }
}

/**
 * Real-time call / chat minute deduction (Mingo inspired billing logic)
 * Deducts ratePerMin credits from devotee and credits to astrologer account.
 * Auto-ends session if devotee credits deplete.
 */
export async function deductConsultationMinute(req: Request, res: Response): Promise<void> {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : (req.params.id || '');
    let session: any = null;

    if (mongoose.connection.readyState === 1) {
      try {
        session = await ConsultationSession.findOne({
          $or: [{ consultationId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
        });
      } catch {}
    }

    if (!session) {
      session = inMemoryConsultations.get(id);
      if (!session) {
        for (const val of inMemoryConsultations.values()) {
          if (val.consultationId === id) {
            session = val;
            break;
          }
        }
      }
    }

    if (!session || session.status !== 'active') {
      sendError(res, 400, 'Session is not active for minute credit debit');
      return;
    }

    // Chat timing & billing only starts after first reply from astrologer
    if (session.channel === 'chat' && !session.astrologerRepliedAt) {
      sendSuccess(res, 200, 'Astrologer has not replied yet; timing and billing paused', {
        status: 'waiting_for_reply',
        totalMinutes: session.totalMinutes || 0,
        totalBilled: session.totalBilled || 0,
      });
      return;
    }

    const rate =
      Number(session.ratePerMin) ||
      (session.channel === 'video' ? 50 : session.channel === 'audio' ? 35 : 25);

    let devoteeBal = 0;

    if (mongoose.connection.readyState === 1 && session.userId) {
      try {
        const user = await UserProfile.findOne({ userId: session.userId });
        devoteeBal = user?.walletBalance || 0;

        if (devoteeBal < rate) {
          // Devotee ran out of credits - terminate session
          session.status = 'completed';
          session.endedAt = new Date();
          if (session.save) await session.save().catch(() => null);
          inMemoryConsultations.set(session.consultationId, session);

          sseService.notifyUser(session.userId, {
            type: 'insufficient_credits',
            reason: 'call_ended',
            sessionId: session.consultationId,
          }).catch(() => null);

          sseService.notifyUser(session.astrologerId, {
            type: 'call_ended',
            reason: 'devotee_credits_depleted',
            sessionId: session.consultationId,
          }).catch(() => null);

          sendError(res, 402, 'Devotee credits depleted. Session auto-concluded.', {
            status: 'completed',
            sessionId: session.consultationId,
          });
          return;
        }

        // Atomically deduct rate from devotee ONLY if walletBalance >= rate (never negative)
        const updatedDevotee = await UserProfile.findOneAndUpdate(
          { userId: session.userId, walletBalance: { $gte: rate } },
          { $inc: { walletBalance: -rate } },
          { new: true }
        );
        if (!updatedDevotee) {
          session.status = 'completed';
          session.endedAt = new Date();
          if (session.save) await session.save().catch(() => null);
          inMemoryConsultations.set(session.consultationId, session);
          sendError(res, 402, 'Devotee credits depleted. Session auto-concluded.', {
            status: 'completed',
            sessionId: session.consultationId,
          });
          return;
        }
        devoteeBal = Math.max(0, updatedDevotee.walletBalance || 0);

        const nextMinutes = (session.totalMinutes || 0) + 1;
        const nextTotalBilled = (session.totalBilled || 0) + rate;
        const debitTxnId = `TXN_CONSULT_DEBIT_${session.consultationId}`;

        // Upsert single cumulative debit transaction per consultation session
        await WalletTransaction.findOneAndUpdate(
          { transactionId: debitTxnId },
          {
            $set: {
              transactionId: debitTxnId,
              userId: session.userId,
              type: 'debit',
              amount: nextTotalBilled,
              balanceAfter: devoteeBal,
              title: `Consultation Fee: ${session.astrologerName}`,
              description: `${(session.channel || 'chat').toUpperCase()} consultation • ${nextMinutes} min @ ₹${rate}/min`,
              category: 'consultation',
              status: 'completed',
              metadata: {
                consultationId: session.consultationId,
                sessionId: session.consultationId,
                astrologerName: session.astrologerName,
                channel: session.channel,
                minutes: nextMinutes,
                ratePerMin: rate,
              },
            },
          },
          { upsert: true, new: true }
        ).catch(() => null);

        // Credit astrologer earnings
        const updatedAstroMin = await AstrologerAccount.findOneAndUpdate(
          {
            $or: [
              { _id: session.astrologerId?.match(/^[0-9a-fA-F]{24}$/) ? session.astrologerId : null },
              { name: new RegExp(session.astrologerName, 'i') },
              { displayName: new RegExp(session.astrologerName, 'i') },
            ],
          },
          { $inc: { walletBalance: rate, totalEarnings: rate } },
          { new: true }
        ).catch(() => null);

        const creditTxnId = `TXN_CONSULT_CREDIT_${session.consultationId}`;
        const astroUserId = session.astrologerId || session.astrologerName;
        await WalletTransaction.findOneAndUpdate(
          { transactionId: creditTxnId },
          {
            $set: {
              transactionId: creditTxnId,
              userId: astroUserId,
              type: 'credit',
              amount: nextTotalBilled,
              balanceAfter: updatedAstroMin?.walletBalance || nextTotalBilled,
              title: `Consultation Dakshina: ${session.userName}`,
              description: `${(session.channel || 'chat').toUpperCase()} consultation • ${nextMinutes} min @ ₹${rate}/min`,
              category: 'consultation',
              status: 'completed',
              metadata: {
                consultationId: session.consultationId,
                sessionId: session.consultationId,
                devoteeName: session.userName,
                channel: session.channel,
                minutes: nextMinutes,
                ratePerMin: rate,
              },
            },
          },
          { upsert: true, new: true }
        ).catch(() => null);
      } catch (err) {
        console.warn('[ConsultationBilling] Debit/Credit error:', err);
      }
    }

    session.totalMinutes = (session.totalMinutes || 0) + 1;
    session.totalBilled = (session.totalBilled || 0) + rate;

    if (session.save) {
      await session.save().catch(() => null);
    }
    inMemoryConsultations.set(session.consultationId, session);

    // Notify low balance warning if devotee has 1 or fewer minutes left
    if (devoteeBal <= rate) {
      sseService.notifyUser(session.userId, {
        type: 'low_balance_warning',
        sessionId: session.consultationId,
        remainingCredits: devoteeBal,
        creditsPerMin: rate,
      }).catch(() => null);
    }

    sendSuccess(res, 200, 'Consultation minute debited successfully', {
      deducted: rate,
      totalMinutes: session.totalMinutes,
      totalBilled: session.totalBilled,
      remainingCredits: devoteeBal,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to debit consultation minute');
  }
}

/**
 * Server-Sent Events (SSE) endpoint for real-time unread messages & incoming consultation alerts
 */
export async function sseUnreadCount(req: Request, res: Response): Promise<void> {
  try {
    const userId =
      (req.query.userId as string) ||
      (req.headers['x-user-id'] as string) ||
      'default_user';

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    sseService.addClient(userId, res);
    await sseService.sendUnreadCount(userId, res);

    const keepAlive = setInterval(() => {
      try {
        res.write(': keep-alive\n\n');
      } catch {
        clearInterval(keepAlive);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseService.removeClient(userId, res);
      res.end();
    });
  } catch (err: any) {
    console.error('[SSE] Endpoint error:', err);
    if (!res.headersSent) {
      sendError(res, 500, 'SSE stream error');
    }
  }
}

export async function getUnreadCountRest(req: Request, res: Response): Promise<void> {
  try {
    const userId =
      (req.query.userId as string) ||
      (req.headers['x-user-id'] as string) ||
      'default_user';
    const data = await import('../services/sseService').then(m => m.buildUnreadData(userId));
    sendSuccess(res, 200, 'Unread count fetched successfully', data);
  } catch (err: any) {
    sendError(res, 500, err.message || 'Failed to fetch unread count');
  }
}
