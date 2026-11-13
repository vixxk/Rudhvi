import { Response } from 'express';
import ConsultationSession from '../models/consultationChat.model';

interface SSEClient {
  res: Response;
  userId: string;
}

const clients = new Map<string, Set<Response>>(); // userId -> Set<Response>

export async function buildUnreadData(userId: string): Promise<{
  unreadCount: number;
  unreadPeopleCount: number;
  hasIncoming: boolean;
  latestMessage?: any;
}> {
  try {
    const uidStr = String(userId || '').trim();
    const isAstrologerLookup =
      uidStr.includes('astro') ||
      uidStr.toLowerCase().includes('acharya') ||
      uidStr.toLowerCase().includes('partner') ||
      uidStr.match(/^[0-9a-fA-F]{24}$/);

    const orClauses: any[] = [
      { userId: uidStr },
      { astrologerId: uidStr },
      { astrologerName: new RegExp(`^${uidStr}$`, 'i') },
    ];

    const sessions = await ConsultationSession.find({
      $or: orClauses,
    }).sort({ updatedAt: -1 }).lean();

    let totalUnread = 0;
    let unreadPeople = 0;
    let latestMsg: any = null;

    for (const session of sessions) {
      const isAstroSession =
        isAstrologerLookup ||
        session.astrologerId === uidStr ||
        session.astrologerName?.toLowerCase() === uidStr.toLowerCase();
      const targetRoleToCount = isAstroSession ? 'user' : 'astrologer';

      // Find messages sent by the opposite party
      const oppositeMessages = (session.messages || []).filter(
        (m: any) => m.senderRole === targetRoleToCount && m.senderRole !== 'system'
      );

      // Unread count: count opposite-party messages that have not been marked read
      if (session.status === 'active' || session.status === 'pending' || session.status === 'scheduled') {
        const unreadInSession = oppositeMessages.filter((m: any) => m.isRead !== true).length;
        if (unreadInSession > 0) {
          totalUnread += unreadInSession;
          unreadPeople += 1;
        }
      }

      if (oppositeMessages.length > 0) {
        const last = oppositeMessages[oppositeMessages.length - 1];
        if (!latestMsg || new Date(last.timestamp || 0) > new Date(latestMsg.timestamp || 0)) {
          latestMsg = last;
        }
      }
    }

    return {
      unreadCount: totalUnread,
      unreadPeopleCount: unreadPeople,
      hasIncoming: totalUnread > 0,
      latestMessage: latestMsg,
    };
  } catch (err: any) {
    console.error('[SSEService] Error building unread data for', userId, err.message);
    return { unreadCount: 0, unreadPeopleCount: 0, hasIncoming: false };
  }
}

export const sseService = {
  addClient: (userId: string, res: Response) => {
    const key = userId.toString();
    if (!clients.has(key)) {
      clients.set(key, new Set());
    }
    clients.get(key)!.add(res);
  },

  removeClient: (userId: string, res: Response) => {
    const key = userId.toString();
    if (clients.has(key)) {
      const userClients = clients.get(key)!;
      userClients.delete(res);
      if (userClients.size === 0) {
        clients.delete(key);
      }
    }
  },

  sendUnreadCount: async (userId: string, res: Response) => {
    try {
      const data = await buildUnreadData(userId);
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    } catch (err: any) {
      console.error('[SSEService] Error sending unread count:', err.message);
    }
  },

  notifyUser: async (userId: string, extraPayload?: any) => {
    const key = userId.toString();
    const keyLower = key.toLowerCase();
    const isAstro =
      keyLower.includes('astro') ||
      keyLower.includes('acharya') ||
      keyLower.includes('partner') ||
      Boolean(key.match(/^[0-9a-fA-F]{24}$/)) ||
      extraPayload?.senderRole === 'user';

    // Notify targeted client and all astrologer sessions if key matches astrologer
    for (const [clientUserId, clientSet] of clients) {
      const clientLower = clientUserId.toLowerCase();
      const match =
        clientLower === keyLower ||
        (isAstro &&
          (clientLower.includes('astro') ||
            clientLower.includes('acharya') ||
            clientLower.includes('partner') ||
            Boolean(clientUserId.match(/^[0-9a-fA-F]{24}$/))));

      if (match && clientSet.size > 0) {
        try {
          const unreadData = await buildUnreadData(clientUserId);
          const payload = {
            ...unreadData,
            ...extraPayload,
            timestamp: new Date().toISOString(),
          };
          const dataStr = JSON.stringify(payload);
          for (const res of clientSet) {
            try {
              res.write(`data: ${dataStr}\n\n`);
            } catch (e) {}
          }
        } catch (err: any) {
          console.error('[SSEService] Error in notifyUser:', err.message);
        }
      }
    }
  },

  broadcastStatus: (payload: any) => {
    const dataStr = JSON.stringify(payload);
    for (const [, set] of clients) {
      for (const res of set) {
        try {
          res.write(`data: ${dataStr}\n\n`);
        } catch {}
      }
    }
  },
};

export default sseService;

