import { Router } from 'express';
import {
  getAiChatSession,
  sendChatMessage,
  unlockAiChatSession,
} from '../controllers/aiChat.controller';

const router = Router();

router.get('/session', getAiChatSession);
router.post('/message', sendChatMessage);
router.post('/unlock', unlockAiChatSession);

export default router;
