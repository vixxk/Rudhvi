import { Request, Response } from 'express';
import { AiChatSession } from '../models/aiChatSession.model';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { formatISTTime } from '../utils/timeUtils';

const INITIAL_MESSAGES = [
  {
    id: 'm1',
    sender: 'ai' as const,
    text: 'Namaste 🙏\nI am Rishi Vedant, your Vedic AI guide. How may I assist you on your spiritual path today?',
    time: '09:40',
    timestamp: new Date(),
  },
  {
    id: 'm2',
    sender: 'user' as const,
    text: 'Namaste. I would like some guidance about my career and relationships.',
    time: '09:40',
    timestamp: new Date(),
  },
  {
    id: 'm3',
    sender: 'ai' as const,
    text: 'Certainly. Brihaspati (Jupiter) and Shukra (Venus) illuminate your 10th and 7th quadrants. What specific challenge is on your mind?',
    time: '09:41',
    timestamp: new Date(),
  },
];

function generateAstroResponse(userQuery: string): string {
  const query = userQuery.toLowerCase();

  if (query.includes('career') || query.includes('job') || query.includes('business') || query.includes('promotion')) {
    return 'According to planetary transits in your 10th house of Karma, Jupiter casts an auspicious trine. Focus on disciplined effort, chant the Gayatri Mantra at dawn, and avoid impulsive career shifts until the upcoming Shukla Paksha.';
  }

  if (query.includes('love') || query.includes('marriage') || query.includes('relationship') || query.includes('partner')) {
    return 'Venus sits harmoniously in your astrological chart, indicating emotional clarity. Sincere communication will dissolve doubts. Lighting a pure cow-ghee lamp on Fridays brings sacred alignment to your relationship.';
  }

  if (query.includes('health') || query.includes('peace') || query.includes('stress') || query.includes('mind')) {
    return 'Chandra (Moon) governance is strong in your chart. Engage in 10 minutes of daily morning Pranayama and meditate on Lord Shiva (Om Namah Shivaya) to pacify the mind and preserve physical vitality.';
  }

  if (query.includes('kundli') || query.includes('dosha') || query.includes('manglik')) {
    return 'Your Janam Kundli reveals a resilient planetary constitution. The current Dasha period encourages spiritual growth and virtuous deeds (Sat-karma). Regular Hanuman Chalisa recitation offers powerful protection.';
  }

  return 'The sacred Vedic scriptures teach that right action (Dharma) aligns the cosmic forces in your favor. With your planetary transits moving towards an auspicious phase, stay steadfast in prayer and positive intention.';
}

export async function getAiChatSession(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req.query.userId as string) || 'default_user';

    let session: any = null;
    try {
      session = await AiChatSession.findOne({ userId }).lean();
      if (!session) {
        session = await AiChatSession.create({
          userId,
          astrologerName: 'Rishi Vedant',
          freeTrialDurationSeconds: 120,
          secondsUsed: 0,
          isUnlocked: false,
          unlockPrice: 19,
          messages: INITIAL_MESSAGES,
        });
      }
    } catch {
      session = {
        userId,
        astrologerName: 'Rishi Vedant',
        freeTrialDurationSeconds: 120,
        secondsUsed: 0,
        isUnlocked: false,
        unlockPrice: 19,
        messages: INITIAL_MESSAGES,
      };
    }

    sendSuccess(res, 200, 'AI Chat session retrieved', session);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch AI chat session');
  }
}

export async function sendChatMessage(req: Request, res: Response): Promise<void> {
  try {
    const { message, userId = 'default_user' } = req.body;

    if (!message || String(message).trim().length === 0) {
      sendError(res, 400, 'Message cannot be empty');
      return;
    }

    let session: any = null;
    try {
      session = await AiChatSession.findOne({ userId });
    } catch {}

    if (!session) {
      session = new AiChatSession({
        userId,
        astrologerName: 'Rishi Vedant',
        freeTrialDurationSeconds: 120,
        secondsUsed: 0,
        isUnlocked: false,
        unlockPrice: 19,
        messages: INITIAL_MESSAGES,
      });
    }

    const now = new Date();
    const timeStr = formatISTTime(now);

    // Check trial expiration
    const trialExpired = !session.isUnlocked && session.secondsUsed >= session.freeTrialDurationSeconds;
    if (trialExpired) {
      sendSuccess(res, 200, 'Free trial has ended. Please unlock session.', {
        session,
        trialExpired: true,
        reply: 'Your sacred 2-minute trial has ended. Please unlock unlimited AI consultations for ₹19 to continue receiving astrological wisdom.',
      });
      return;
    }

    // Append user message
    const userMsg = {
      id: 'm_' + Date.now(),
      sender: 'user' as const,
      text: String(message).trim(),
      time: timeStr,
      timestamp: now,
    };
    session.messages.push(userMsg);

    // Generate Vedic response
    const replyText = generateAstroResponse(message);
    const aiMsg = {
      id: 'm_' + (Date.now() + 1),
      sender: 'ai' as const,
      text: replyText,
      time: timeStr,
      timestamp: new Date(Date.now() + 500),
    };
    session.messages.push(aiMsg);

    // Increase seconds used (e.g., +25 seconds per exchange if not unlocked)
    if (!session.isUnlocked) {
      session.secondsUsed = Math.min(session.freeTrialDurationSeconds, session.secondsUsed + 25);
    }

    await session.save().catch(() => null);

    sendSuccess(res, 200, 'Message sent successfully', {
      session,
      reply: aiMsg,
      trialExpired: !session.isUnlocked && session.secondsUsed >= session.freeTrialDurationSeconds,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to send message');
  }
}

export async function unlockAiChatSession(req: Request, res: Response): Promise<void> {
  try {
    const { userId = 'default_user' } = req.body;

    let session: any = null;
    try {
      session = await AiChatSession.findOneAndUpdate(
        { userId },
        { isUnlocked: true, secondsUsed: 0 },
        { upsert: true, new: true }
      );
    } catch {
      session = { userId, isUnlocked: true, unlockPrice: 19 };
    }

    sendSuccess(res, 200, 'AI Chat session unlocked successfully', {
      isUnlocked: true,
      unlockPrice: 19,
      session,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to unlock AI chat session');
  }
}
