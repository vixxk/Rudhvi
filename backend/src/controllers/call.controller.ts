import { Request, Response } from 'express';
import CallService from '../services/callService';
import PushService from '../services/pushService';
import { sendSuccess, sendError } from '../utils/apiResponse';

export async function startCall(req: Request, res: Response): Promise<void> {
  try {
    const { userId, astrologerId, callType = 'audio', topic, userName, userAvatar } = req.body;
    const forwardedProto = req.get('x-forwarded-proto');
    const protocol = (forwardedProto ? forwardedProto.split(',')[0].trim() : req.protocol) || 'https';
    const host = req.get('host');
    const apiBaseUrl = host ? `${protocol}://${host}` : '';

    const data = await CallService.startCall({
      userId,
      astrologerId,
      callType: callType === 'video' ? 'video' : 'audio',
      topic,
      userName,
      userAvatar,
      apiBaseUrl,
    });

    sendSuccess(res, 201, 'Call initiated successfully', data);
  } catch (err: any) {
    sendError(res, err.statusCode || 500, err.message || 'Failed to start call');
  }
}

export async function acceptCall(req: Request, res: Response): Promise<void> {
  try {
    const { sessionId, astrologerId } = req.body;
    if (!sessionId) {
      sendError(res, 400, 'sessionId is required');
      return;
    }

    const data = await CallService.acceptCall(sessionId, astrologerId);
    sendSuccess(res, 200, 'Call accepted', data);
  } catch (err: any) {
    sendError(res, err.statusCode || 500, err.message || 'Failed to accept call');
  }
}

export async function connectCall(req: Request, res: Response): Promise<void> {
  try {
    const sessionId = req.body.sessionId || req.body.callId;
    if (!sessionId) {
      sendError(res, 400, 'sessionId is required');
      return;
    }

    const data = await CallService.connectCall(sessionId);
    sendSuccess(res, 200, 'Call connected', data);
  } catch (err: any) {
    sendError(res, err.statusCode || 500, err.message || 'Failed to mark call connected');
  }
}

export async function rejectCall(req: Request, res: Response): Promise<void> {
  try {
    const sessionId = req.body.sessionId || req.body.callId;
    const reason = req.body.reason;
    if (!sessionId) {
      sendError(res, 400, 'sessionId is required');
      return;
    }

    const data = await CallService.rejectCall(sessionId, reason);
    sendSuccess(res, 200, 'Call rejected', data);
  } catch (err: any) {
    sendError(res, err.statusCode || 500, err.message || 'Failed to reject call');
  }
}

export async function endCall(req: Request, res: Response): Promise<void> {
  try {
    const sessionId = req.body.sessionId || req.body.consultationId;
    const reason = req.body.reason;
    if (!sessionId) {
      sendError(res, 400, 'sessionId is required');
      return;
    }

    const data = await CallService.endCall(sessionId, reason);
    sendSuccess(res, 200, 'Call ended', data);
  } catch (err: any) {
    sendError(res, err.statusCode || 500, err.message || 'Failed to end call');
  }
}

export async function getCallSession(req: Request, res: Response): Promise<void> {
  try {
    const sessionId = String(req.params.sessionId || '');
    const session = await CallService.getSession(sessionId);
    if (!session) {
      sendError(res, 404, 'Call session not found');
      return;
    }
    const [{ devoteeDetails, devoteeKundli }, userWalletBalance] = await Promise.all([
      CallService.getDevoteeDetails(session.userId),
      CallService.getUserWalletBalance(session.userId),
    ]);
    const plain = typeof (session as any).toObject === 'function' ? (session as any).toObject() : session;
    const isLiveCall =
      (plain.channel === 'audio' || plain.channel === 'video') &&
      (plain.status === 'pending' || plain.status === 'active');
    const joinCreds = isLiveCall ? CallService.getAstrologerJoinCredentials(session) : {};
    sendSuccess(res, 200, 'Call session fetched', {
      session: {
        ...plain,
        ...joinCreds,
        userAvatar: devoteeDetails?.avatarUrl || plain.userAvatar || '',
        userWalletBalance,
        devoteeDetails,
        devoteeKundli,
      },
      devoteeDetails,
      devoteeKundli,
    });
  } catch (err: any) {
    sendError(res, err.statusCode || 500, err.message || 'Failed to fetch call session');
  }
}

export async function getActiveCallSession(req: Request, res: Response): Promise<void> {
  try {
    const userId = String(req.query.userId || req.params.userId || '');
    if (!userId) {
      sendError(res, 400, 'userId is required');
      return;
    }
    const session = await CallService.getActiveSession(userId);
    sendSuccess(res, 200, 'Active call session fetched', { session: session || null });
  } catch (err: any) {
    sendError(res, err.statusCode || 500, err.message || 'Failed to fetch active call');
  }
}

export async function getActiveIncomingCall(req: Request, res: Response): Promise<void> {
  try {
    const astrologerId = String(req.query.astrologerId || req.params.astrologerId || '');
    const astrologerName = String(req.query.astrologerName || '');
    if (!astrologerId && !astrologerName) {
      sendError(res, 400, 'astrologerId or astrologerName is required');
      return;
    }
    const incoming = await CallService.getActiveIncomingCall(astrologerId, astrologerName || undefined);
    sendSuccess(res, 200, 'Active incoming call checked', { call: incoming });
  } catch (err: any) {
    sendError(res, err.statusCode || 500, err.message || 'Failed to check active incoming call');
  }
}

export async function registerPushToken(req: Request, res: Response): Promise<void> {
  try {
    const { recipientId, role = 'user', pushToken } = req.body;
    if (!recipientId || !pushToken) {
      sendError(res, 400, 'recipientId and pushToken are required');
      return;
    }

    const updated = await PushService.registerPushToken(
      recipientId,
      role === 'astrologer' ? 'astrologer' : 'user',
      pushToken
    );

    sendSuccess(res, 200, 'Push token registered', { registered: updated });
  } catch (err: any) {
    sendError(res, err.statusCode || 500, err.message || 'Failed to register push token');
  }
}

