import cron from 'node-cron';
import mongoose from 'mongoose';
import ConsultationSession from '../models/consultationChat.model';
import Notification from '../models/notification.model';
import PushService from '../services/pushService';
import sseService from '../services/sseService';

const THIRTY_MINUTES_MS = 30 * 60 * 1000;
const GRACE_PAST_MS = 5 * 60 * 1000;

let isChecking = false;

/**
 * Checks for scheduled consultations starting within the next 30 minutes
 * and dispatches both in-app and on-device push notifications to both
 * the devotee (user) and the astrologer.
 */
export async function runScheduleReminderCheck(): Promise<void> {
  if (isChecking || mongoose.connection.readyState !== 1) return;
  isChecking = true;

  try {
    const now = Date.now();
    const upperBound = new Date(now + THIRTY_MINUTES_MS);
    const lowerBound = new Date(now - GRACE_PAST_MS);

    const upcomingSessions = await ConsultationSession.find({
      status: 'scheduled',
      reminder30MinSent: { $ne: true },
      scheduledFor: { $gte: lowerBound, $lte: upperBound },
    }).lean();

    for (const session of upcomingSessions) {
      // Atomically claim this session so concurrent ticks never double-send
      const claimed = await ConsultationSession.findOneAndUpdate(
        { _id: session._id, reminder30MinSent: { $ne: true } },
        { $set: { reminder30MinSent: true, reminder30MinSentAt: new Date() } },
        { new: true }
      ).lean();

      if (!claimed) continue;

      const minsLeft = Math.max(
        1,
        Math.round((new Date(claimed.scheduledFor as Date).getTime() - now) / 60000)
      );
      const timeLabel = minsLeft >= 25 ? '30 minutes' : `${minsLeft} minute${minsLeft === 1 ? '' : 's'}`;
      const channelLabel = claimed.channel === 'video' ? 'video' : claimed.channel === 'audio' ? 'audio' : 'chat';
      const slotInfo = claimed.scheduledTimeSlot ? ` (${claimed.scheduledTimeSlot})` : '';
      const cleanPurpose = typeof claimed.topic === 'string' ? claimed.topic.trim() : '';
      const purposeSuffix = cleanPurpose ? ` • Purpose: ${cleanPurpose}` : '';
      const ts = Date.now();

      // 1. Notify Devotee (in-app + device push + SSE)
      if (claimed.userId) {
        const userTitle = 'Upcoming Consultation Reminder ⏰';
        const userMsg = `Your ${channelLabel} consultation with ${claimed.astrologerName} starts in ${timeLabel}${slotInfo}${purposeSuffix}.`;

        await Notification.create({
          notificationId: `NOTIF_REM_U_${ts}_${Math.floor(Math.random() * 1000)}`,
          userId: claimed.userId,
          title: userTitle,
          message: userMsg,
          type: 'consultation',
          isRead: false,
          actionRoute: 'consultation_chat',
          actionParams: { sessionId: claimed.consultationId, astrologerName: claimed.astrologerName },
          iconName: 'alarm-outline',
          iconColor: '#EA580C',
        }).catch(() => null);

        await PushService.sendPushNotification(claimed.userId, {
          title: userTitle,
          body: userMsg,
          priority: 'high',
          data: {
            type: 'schedule_reminder_30m',
            actionRoute: 'consultation_chat',
            consultationId: claimed.consultationId,
            sessionId: claimed.consultationId,
            astrologerId: claimed.astrologerId,
            astrologerName: claimed.astrologerName,
            channel: claimed.channel,
            role: 'user',
          },
        }).catch(() => null);

        await sseService.notifyUser(claimed.userId, {
          type: 'schedule_reminder_30m',
          consultationId: claimed.consultationId,
          title: userTitle,
          message: userMsg,
        }).catch(() => null);
      }

      // 2. Notify Astrologer (in-app + device push + SSE)
      if (claimed.astrologerId) {
        const astroTitle = 'Upcoming Consultation in 30 Mins ⏰';
        const astroMsg = `Your ${channelLabel} consultation with ${claimed.userName} starts in ${timeLabel}${slotInfo}${purposeSuffix}.`;

        await Notification.create({
          notificationId: `NOTIF_REM_A_${ts}_${Math.floor(Math.random() * 1000)}`,
          userId: claimed.astrologerId,
          title: astroTitle,
          message: astroMsg,
          type: 'consultation',
          isRead: false,
          actionRoute: 'sessions',
          actionParams: { sessionId: claimed.consultationId, devoteeName: claimed.userName },
          iconName: 'alarm-outline',
          iconColor: '#800000',
        }).catch(() => null);

        await PushService.sendPushNotification(claimed.astrologerId, {
          title: astroTitle,
          body: astroMsg,
          priority: 'high',
          data: {
            type: 'schedule_reminder_30m',
            actionRoute: 'sessions',
            consultationId: claimed.consultationId,
            sessionId: claimed.consultationId,
            devoteeName: claimed.userName,
            channel: claimed.channel,
            role: 'astrologer',
          },
        }).catch(() => null);

        await sseService.notifyUser(claimed.astrologerId, {
          type: 'schedule_reminder_30m',
          consultationId: claimed.consultationId,
          title: astroTitle,
          message: astroMsg,
        }).catch(() => null);
      }
    }
  } catch (err: any) {
    console.warn('[ScheduleReminderCron] Check error:', err?.message || err);
  } finally {
    isChecking = false;
  }
}

export function initScheduleReminderCron(): void {
  cron.schedule('* * * * *', () => {
    runScheduleReminderCheck().catch((err) => {
      console.error('[ScheduleReminderCron] Tick failed:', err?.message || err);
    });
  });

  // Initial check shortly after startup
  setTimeout(() => {
    runScheduleReminderCheck().catch(() => null);
  }, 10000);

  console.log('⏰ [ScheduleReminderCron] Initialized (runs every minute for 30-min prior reminders)');
}

