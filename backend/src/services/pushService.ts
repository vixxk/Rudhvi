import UserProfile from '../models/userProfile.model';
import AstrologerAccount from '../models/astrologerAccount.model';
import { env } from '../config/env';

export interface PushNotificationPayload {
  title: string;
  body: string;
  data?: Record<string, any>;
  sound?: string;
  priority?: 'default' | 'normal' | 'high';
  channelId?: string;
}

let firebaseAdmin: any = null;
let firebaseInitialized = false;

function getFirebaseAdmin() {
  if (firebaseInitialized) return firebaseAdmin;
  firebaseInitialized = true;

  if (!env.FIREBASE_PROJECT_ID || !env.FIREBASE_CLIENT_EMAIL || !env.FIREBASE_PRIVATE_KEY) {
    return null;
  }

  try {
    // Dynamic require so backend runs cleanly even before firebase-admin is installed
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const admin = require('firebase-admin');
    let privateKey = env.FIREBASE_PRIVATE_KEY;
    if (
      (privateKey.startsWith('"') && privateKey.endsWith('"')) ||
      (privateKey.startsWith("'") && privateKey.endsWith("'"))
    ) {
      privateKey = privateKey.slice(1, -1);
    }
    privateKey = privateKey.replace(/\\n/g, '\n');

    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: env.FIREBASE_PROJECT_ID,
          clientEmail: env.FIREBASE_CLIENT_EMAIL,
          privateKey,
        }),
      });
      console.log('[PushService] Firebase Admin SDK initialized');
    }
    firebaseAdmin = admin;
  } catch (err: any) {
    console.warn('[PushService] Firebase Admin SDK unavailable:', err.message);
    firebaseAdmin = null;
  }
  return firebaseAdmin;
}

async function resolveTokensForRecipients(recipientIds: string[]): Promise<string[]> {
  if (!recipientIds.length) return [];
  const tokens = new Set<string>();

  try {
    const objectIds = recipientIds.filter((id) => /^[0-9a-fA-F]{24}$/.test(id));
    const astros = await AstrologerAccount.find({
      $or: [
        ...(objectIds.length ? [{ _id: { $in: objectIds } }] : []),
        { email: { $in: recipientIds } },
        { name: { $in: recipientIds } },
      ],
      pushToken: { $nin: [null, ''] },
    })
      .select('pushToken')
      .lean();

    for (const a of astros) {
      if (a.pushToken) tokens.add(a.pushToken);
    }

    const users = await UserProfile.find({
      userId: { $in: recipientIds },
      pushToken: { $nin: [null, ''] },
    })
      .select('pushToken')
      .lean();

    for (const u of users) {
      if (u.pushToken) tokens.add(u.pushToken);
    }
  } catch (err: any) {
    console.error('[PushService] Error resolving push tokens:', err.message);
  }

  return Array.from(tokens);
}

async function cleanupBadTokens(badTokens: string[]) {
  if (!badTokens.length) return;
  try {
    await UserProfile.updateMany({ pushToken: { $in: badTokens } }, { $set: { pushToken: '' } });
    await AstrologerAccount.updateMany({ pushToken: { $in: badTokens } }, { $set: { pushToken: '' } });
    console.log(`[PushService] Cleaned ${badTokens.length} invalid push token(s)`);
  } catch (err: any) {
    console.error('[PushService] Bad token cleanup error:', err.message);
  }
}

export const PushService = {
  registerPushToken: async (
    recipientId: string,
    role: 'user' | 'astrologer',
    pushToken: string
  ): Promise<boolean> => {
    if (!recipientId || !pushToken) return false;

    try {
      if (role === 'astrologer') {
        const res = await AstrologerAccount.findOneAndUpdate(
          {
            $or: [
              ...(recipientId.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: recipientId }] : []),
              { email: recipientId },
              { name: recipientId },
            ],
          },
          { $set: { pushToken } },
          { new: true }
        );
        return Boolean(res);
      } else {
        const res = await UserProfile.findOneAndUpdate(
          { userId: recipientId },
          { $set: { pushToken } },
          { new: true }
        );
        return Boolean(res);
      }
    } catch (err: any) {
      console.error('[PushService] registerPushToken error:', err.message);
      return false;
    }
  },

  /**
   * Channel 1: OneSignal REST API (targets external user IDs, matching Mingo).
   */
  sendNotificationToOneSignalByUserIds: async (
    userIds: string[],
    title: string,
    body: string,
    data: Record<string, any> = {}
  ): Promise<{ success: boolean; sent?: number; id?: string; error?: string }> => {
    const appId = env.ONESIGNAL_APP_ID;
    const apiKey = env.ONESIGNAL_REST_API_KEY;

    if (!appId || !apiKey || appId === 'your_onesignal_app_id' || apiKey === 'your_onesignal_rest_api_key') {
      return { success: false, error: 'OneSignal not configured' };
    }

    const cleanIds = [...new Set(userIds.filter(Boolean).map((id) => String(id)))];
    if (!cleanIds.length) return { success: true, sent: 0 };

    try {
      const payload: Record<string, any> = {
        app_id: appId,
        include_external_user_ids: cleanIds,
        channel_for_external_user_ids: 'push',
        headings: { en: title || 'Rudhvi' },
        contents: { en: body || 'Notification' },
        data,
        ios_badgeType: 'Increase',
        ios_badgeCount: 1,
        priority: 10,
        ...(data?.type === 'incoming_call'
          ? {
              android_sound: 'incoming_ringtone',
              ttl: 30,
            }
          : {}),
      };

      const response = await fetch('https://onesignal.com/api/v1/notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${apiKey}`,
        },
        body: JSON.stringify(payload),
      });

      const resData: any = await response.json().catch(() => ({}));
      if (!response.ok) {
        console.warn('[OneSignal] API error:', resData?.errors || response.status);
        return { success: false, error: `http_${response.status}` };
      }

      return { success: true, id: resData?.id, sent: cleanIds.length };
    } catch (err: any) {
      console.error('[OneSignal] Request failed:', err.message);
      return { success: false, error: err.message };
    }
  },

  /**
   * Channel 2: Send to Expo Push API and/or Firebase FCM tokens.
   */
  sendToDeviceToken: async (
    token: string,
    payload: PushNotificationPayload
  ): Promise<{ success: boolean; isBadToken?: boolean; error?: string }> => {
    if (!token) return { success: false, error: 'No token' };

    // Expo Push Token
    if (token.startsWith('ExponentPushToken') || token.includes('ExponentPushToken')) {
      try {
        const message: Record<string, any> = {
          to: token,
          data: payload.data || {},
          priority: payload.priority || 'high',
          channelId:
            payload.channelId ||
            (payload.data?.type === 'incoming_call' ? 'incoming_calls' : 'default'),
        };
        if (payload.title) message.title = payload.title;
        if (payload.body) message.body = payload.body;
        if (payload.sound !== undefined) message.sound = payload.sound;
        else if (payload.title || payload.body) message.sound = 'default';

        const response = await fetch('https://exp.host/--/api/v2/push/send', {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Accept-encoding': 'gzip, deflate',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(message),
        });

        const resData: any = await response.json().catch(() => ({}));
        if (resData?.data?.status === 'error') {
          return {
            success: false,
            error: resData.data.message || 'Expo push error',
            isBadToken: true,
          };
        }
        return { success: response.ok };
      } catch (err: any) {
        return { success: false, error: err.message };
      }
    }

    // Firebase FCM Token
    const admin = getFirebaseAdmin();
    if (!admin) {
      return { success: false, error: 'FCM not configured' };
    }

    try {
      const dataStrings: Record<string, string> = {};
      for (const [k, v] of Object.entries(payload.data || {})) {
        if (v !== undefined && v !== null) {
          dataStrings[k] = typeof v === 'string' ? v : String(v);
        }
      }

      await admin.messaging().send({
        notification: payload.title || payload.body ? { title: payload.title, body: payload.body } : undefined,
        data: dataStrings,
        token,
        android: {
          priority: 'high',
          notification:
            payload.title || payload.body
              ? {
                  title: payload.title,
                  body: payload.body,
                  sound: payload.data?.type === 'incoming_call' ? 'incoming_ringtone' : 'default',
                  channelId: payload.data?.type === 'incoming_call' ? 'incoming_calls' : 'default',
                }
              : undefined,
        },
        apns: {
          payload: {
            aps: {
              sound: payload.data?.type === 'incoming_call' ? 'incoming_ringtone.wav' : 'default',
            },
          },
        },
      });
      return { success: true };
    } catch (err: any) {
      const isBadToken =
        err.code === 'messaging/invalid-registration-token' ||
        err.code === 'messaging/registration-token-not-registered' ||
        String(err.message || '').includes('not-registered');
      return { success: false, error: err.message, isBadToken };
    }
  },

  sendPushToMultiple: async (
    recipientIds: string[],
    payload: PushNotificationPayload
  ): Promise<{ sent: boolean; channel?: string; sentCount: number }> => {
    const cleanIds = [...new Set(recipientIds.filter(Boolean).map((id) => String(id)))];
    if (!cleanIds.length) return { sent: false, sentCount: 0 };

    // 1. Try OneSignal first (Mingo pattern)
    const osResult = await PushService.sendNotificationToOneSignalByUserIds(
      cleanIds,
      payload.title,
      payload.body,
      payload.data || {}
    );

    if (osResult.success && (osResult.sent || 0) > 0) {
      return { sent: true, channel: 'onesignal', sentCount: osResult.sent || 0 };
    }

    // 2. Fallback / parallel dispatch via Expo & FCM device tokens
    const tokens = await resolveTokensForRecipients(cleanIds);
    if (!tokens.length) {
      return { sent: false, sentCount: 0 };
    }

    const badTokens: string[] = [];
    let sentCount = 0;

    for (const token of tokens) {
      const res = await PushService.sendToDeviceToken(token, payload);
      if (res.success) sentCount += 1;
      else if (res.isBadToken) badTokens.push(token);
    }

    if (badTokens.length) {
      await cleanupBadTokens(badTokens);
    }

    return { sent: sentCount > 0, channel: 'expo_fcm', sentCount };
  },

  sendPushNotification: async (
    recipientId: string,
    payload: PushNotificationPayload
  ): Promise<{ sent: boolean; reason?: string }> => {
    if (!recipientId) return { sent: false, reason: 'missing_recipient' };
    const result = await PushService.sendPushToMultiple([recipientId], payload);
    return { sent: result.sent, reason: result.sent ? undefined : 'no_channel_or_token' };
  },

  sendPaymentSuccessNotification: async (recipientId: string, amountRupees: number) =>
    PushService.sendPushNotification(recipientId, {
      title: 'Wallet Recharged',
      body: `₹${amountRupees} has been added to your Rudhvi wallet.`,
      data: { type: 'payment_success', actionRoute: 'recharge', amount: amountRupees },
    }),

  sendZeroBalanceNotification: async (recipientId: string) =>
    PushService.sendPushNotification(recipientId, {
      title: 'Low Wallet Balance',
      body: 'Your Rudhvi wallet balance is low. Recharge to continue consultations.',
      data: { type: 'zero_balance', actionRoute: 'recharge' },
    }),

  sendAstrologerApprovalNotification: async (astrologerId: string) =>
    PushService.sendPushNotification(astrologerId, {
      title: 'Application Approved',
      body: 'Your astrologer profile has been verified. You can now receive consultations!',
      data: { type: 'astrologer_approved', actionRoute: 'profile' },
    }),

  sendAstrologerRejectionNotification: async (astrologerId: string, reason?: string) =>
    PushService.sendPushNotification(astrologerId, {
      title: 'Application Update',
      body: reason || 'Your astrologer application requires updates. Please check your status.',
      data: { type: 'astrologer_rejected', actionRoute: 'profile' },
    }),
};

export default PushService;
