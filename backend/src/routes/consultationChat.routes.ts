import { Router } from 'express';
import {
  startOrGetConsultation,
  requestConsultation,
  respondToConsultation,
  getConsultationById,
  sendMessage,
  getUserConsultations,
  getAstrologerConsultations,
  endConsultation,
  getAllConsultationsAdmin,
  deductConsultationMinute,
  sseUnreadCount,
  scheduleConsultation,
  getUnreadCountRest,
  updateChatPresence,
  markConsultationRead,
} from '../controllers/consultationChat.controller';

const router = Router();

// Admin All Consultations & Call/Chat Logs (before /:id parameter)
router.get('/admin/all', getAllConsultationsAdmin);

// Unread count endpoints (SSE stream and REST fallback)
router.get('/unread-count/sse', sseUnreadCount);
router.get('/unread-count', getUnreadCountRest);

router.post('/start', startOrGetConsultation);
router.post('/request', requestConsultation);
router.post('/schedule', scheduleConsultation);
router.put('/:id/respond', respondToConsultation);
router.post('/:id/respond', respondToConsultation);
router.post('/:id/deduct-minute', deductConsultationMinute);
router.put('/:id/deduct-minute', deductConsultationMinute);
router.post('/:id/presence', updateChatPresence);
router.post('/:id/read', markConsultationRead);
router.get('/:id', getConsultationById);
router.post('/:id/message', sendMessage);
router.post('/:id/messages', sendMessage);
router.put('/:id/end', endConsultation);
router.post('/:id/end', endConsultation);
router.get('/user/:userId', getUserConsultations);
router.get('/astrologer/:astrologerName', getAstrologerConsultations);

export default router;
