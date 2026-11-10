import { Router } from 'express';
import {
  startOrGetConsultation,
  getConsultationById,
  sendMessage,
  getUserConsultations,
  getAstrologerConsultations,
  endConsultation,
} from '../controllers/consultationChat.controller';

const router = Router();

router.post('/start', startOrGetConsultation);
router.get('/:id', getConsultationById);
router.post('/:id/message', sendMessage);
router.post('/:id/messages', sendMessage);
router.put('/:id/end', endConsultation);
router.post('/:id/end', endConsultation);
router.get('/user/:userId', getUserConsultations);
router.get('/astrologer/:astrologerName', getAstrologerConsultations);

export default router;
