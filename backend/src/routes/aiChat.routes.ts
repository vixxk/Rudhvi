import { Router } from 'express';
import {
  getAiChatSession,
  sendChatMessage,
  unlockAiChatSession,
  syncAiChatTrial,
  startPaidAiChatSession,
  deductAiChatMinute,
  endAiChatSession,
  clearAiChatSession,
} from '../controllers/aiChat.controller';

const router = Router();

router.get('/session', getAiChatSession);
router.post('/message', sendChatMessage);
router.post('/unlock', unlockAiChatSession);
router.post('/trial-progress', syncAiChatTrial);
router.post('/start-paid', startPaidAiChatSession);
router.post('/deduct-minute', deductAiChatMinute);
router.post('/end', endAiChatSession);
router.post('/clear', clearAiChatSession);

export default router;
