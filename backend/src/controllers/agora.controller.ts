import { Request, Response } from 'express';
import { RtcTokenBuilder, RtcRole } from 'agora-token';
import { env } from '../config/env';
import { sendSuccess, sendError } from '../utils/apiResponse';

export async function generateAgoraToken(req: Request, res: Response): Promise<void> {
  try {
    const {
      channelName: inputChannel,
      uid: inputUid,
      role = 'publisher',
      callType = 'audio',
      consultationId,
    } = { ...req.query, ...req.body };

    const appId = env.AGORA_APP_ID || '8834c7bd129d4aba90bc322fdba03b4b';
    const appCertificate = env.AGORA_APP_CERTIFICATE || '160786f9a6d543a2ab8d2399cb33bbf7';

    // Channel name defaults to consultationId or a clean sacred room name
    const channelName = String(
      inputChannel || consultationId || `rudhvi_call_${Date.now()}`
    ).trim();

    // Support numeric UID or random positive integer
    const isNumericUid = !isNaN(Number(inputUid)) && Number(inputUid) > 0;
    const uid = isNumericUid ? Number(inputUid) : Math.floor(100000 + Math.random() * 900000);
    const userAccount = typeof inputUid === 'string' && !isNumericUid ? inputUid.trim() : String(uid);

    // Role mapping
    const rtcRole =
      String(role).toLowerCase() === 'subscriber'
        ? RtcRole.SUBSCRIBER
        : RtcRole.PUBLISHER;

    // Token expiration: 24 hours (86400 seconds)
    const tokenExpirationInSeconds = 86400;
    const privilegeExpirationInSeconds = 86400;
    const currentTimestamp = Math.floor(Date.now() / 1000);

    let token = '';

    if (appCertificate && appCertificate.trim().length > 0) {
      if (isNumericUid || !inputUid) {
        token = RtcTokenBuilder.buildTokenWithUid(
          appId,
          appCertificate,
          channelName,
          uid,
          rtcRole,
          tokenExpirationInSeconds,
          privilegeExpirationInSeconds
        );
      } else {
        token = RtcTokenBuilder.buildTokenWithUserAccount(
          appId,
          appCertificate,
          channelName,
          userAccount,
          rtcRole,
          tokenExpirationInSeconds,
          privilegeExpirationInSeconds
        );
      }
    } else {
      // In Agora test mode with no certificate, App ID alone connects or we create a signature token
      token = `rudhvi_agora_${Buffer.from(
        JSON.stringify({
          appId,
          channelName,
          uid,
          callType,
          expiresAt: Date.now() + tokenExpirationInSeconds * 1000,
        })
      ).toString('base64url')}`;
    }

    sendSuccess(res, 200, 'Agora RTC token generated successfully', {
      appId,
      channelName,
      token,
      uid,
      userAccount,
      role: rtcRole === RtcRole.PUBLISHER ? 'publisher' : 'subscriber',
      callType: callType === 'video' ? 'video' : 'audio',
      expiresIn: tokenExpirationInSeconds,
      expiresAt: new Date((currentTimestamp + tokenExpirationInSeconds) * 1000).toISOString(),
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to generate Agora token');
  }
}

export async function getAgoraConfig(req: Request, res: Response): Promise<void> {
  try {
    const appId = env.AGORA_APP_ID || 'e336b9c9f0ef460ba8c9197e415f3cb1';
    sendSuccess(res, 200, 'Agora configuration retrieved', {
      appId,
      hasCertificate: Boolean(env.AGORA_APP_CERTIFICATE),
      supportedChannels: ['audio', 'video'],
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to get Agora config');
  }
}

