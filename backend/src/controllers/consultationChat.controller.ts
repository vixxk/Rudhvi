import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { ConsultationSession, IConsultationSession } from '../models/consultationChat.model';
import { sendSuccess, sendError } from '../utils/apiResponse';

export const inMemoryConsultations = new Map<string, any>();

// Seed a sample active consultation for immediate live testing between Priya S. and Acharya Arjun
const demoConsultationId = 'CHAT-10482';
inMemoryConsultations.set(demoConsultationId, {
  consultationId: demoConsultationId,
  userId: 'user_priya_s',
  userName: 'Priya S.',
  astrologerId: 'astro_partner_arjun',
  astrologerName: 'Acharya Arjun',
  astrologerAvatar: '/assets/astrologers/verified_acharya.jpg',
  channel: 'chat',
  status: 'active',
  ratePerMin: 25,
  messages: [
    {
      id: 'msg-1',
      senderId: 'astro_partner_arjun',
      senderRole: 'astrologer',
      senderName: 'Acharya Arjun',
      text: 'Namaste Priya ji 🙏 I have analyzed your Janam Kundli and Dasha transitions. You are currently in an auspicious Jupiter sub-period.',
      time: '04:28 PM',
      timestamp: new Date(Date.now() - 1000 * 60 * 10),
    },
    {
      id: 'msg-2',
      senderId: 'user_priya_s',
      senderRole: 'user',
      senderName: 'Priya S.',
      text: 'Namaste Acharya ji. I wanted to understand if this is a favorable time for starting my new venture.',
      time: '04:30 PM',
      timestamp: new Date(Date.now() - 1000 * 60 * 8),
    },
    {
      id: 'msg-3',
      senderId: 'astro_partner_arjun',
      senderRole: 'astrologer',
      senderName: 'Acharya Arjun',
      text: 'Yes! The 10th house is well supported. The period after next Shukla Paksha (bright fortnight) is particularly blessed for sacred beginnings.',
      time: '04:31 PM',
      timestamp: new Date(Date.now() - 1000 * 60 * 6),
    },
  ],
  startedAt: new Date(Date.now() - 1000 * 60 * 15),
  totalMinutes: 15,
  totalBilled: 375,
  createdAt: new Date(),
});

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
      const consultationId = 'CHAT-' + Math.floor(10000 + Math.random() * 90000);
      const initialGreeting = {
        id: 'msg_' + Date.now(),
        senderId: astrologerId,
        senderRole: 'astrologer' as const,
        senderName: astrologerName,
        text: `Namaste ${userName} 🙏\nI am ${astrologerName}. I have your planetary details in front of me. What sacred question or guidance would you like to explore today?`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        timestamp: new Date(),
      };

      const newSessionPayload = {
        consultationId,
        userId,
        userName,
        astrologerId,
        astrologerName,
        astrologerAvatar: '/assets/astrologers/verified_acharya.jpg',
        channel,
        status: 'active',
        ratePerMin: Number(ratePerMin) || 25,
        messages: [initialGreeting],
        startedAt: new Date(),
        totalMinutes: 1,
        totalBilled: Number(ratePerMin) || 25,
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

    sendSuccess(res, 200, 'Consultation details retrieved', session);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch consultation');
  }
}

export async function sendMessage(req: Request, res: Response): Promise<void> {
  try {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : (req.params.id || '');
    const { senderId, senderRole, senderName, text } = req.body;

    if (!text || String(text).trim().length === 0) {
      sendError(res, 400, 'Message text is required');
      return;
    }

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newMsg = {
      id: 'msg_' + Date.now(),
      senderId: senderId || 'user_anon',
      senderRole: (senderRole === 'astrologer' ? 'astrologer' : 'user') as 'user' | 'astrologer',
      senderName: senderName || 'Devotee',
      text: String(text).trim(),
      time: timeStr,
      timestamp: now,
    };

    let session: any = null;

    if (mongoose.connection.readyState === 1) {
      try {
        session = await ConsultationSession.findOneAndUpdate(
          { $or: [{ consultationId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }] },
          { $push: { messages: newMsg } },
          { new: true }
        ).lean();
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
        inMemoryConsultations.set(session.consultationId, session);
      }
    }

    if (!session) {
      sendError(res, 404, 'Consultation session not found');
      return;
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
    const cleanName = decodeURIComponent(astrologerName || '');
    let list: any[] = [];

    if (mongoose.connection.readyState === 1) {
      try {
        list = await ConsultationSession.find({
          astrologerName: new RegExp(cleanName, 'i'),
        }).sort({ updatedAt: -1 }).lean();
      } catch {}
    }

    for (const val of inMemoryConsultations.values()) {
      if (
        val.astrologerName.toLowerCase().includes(cleanName.toLowerCase()) &&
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
    }

    if (session) {
      const start = new Date(session.startedAt || now).getTime();
      const elapsedMin = Math.max(1, Math.ceil((now.getTime() - start) / (1000 * 60)));
      const rate = session.ratePerMin || 25;
      const billed = elapsedMin * rate;

      session.status = 'completed';
      session.endedAt = now;
      session.totalMinutes = elapsedMin;
      session.totalBilled = billed;

      if (session.save) {
        await session.save().catch(() => null);
      }
      inMemoryConsultations.set(session.consultationId, session);
    }

    sendSuccess(res, 200, 'Consultation session concluded', session);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to end consultation');
  }
}
