import { Router } from 'express';
import {
  startCall,
  acceptCall,
  connectCall,
  rejectCall,
  endCall,
  getCallSession,
  getActiveCallSession,
  getActiveIncomingCall,
  registerPushToken,
} from '../controllers/call.controller';

const router = Router();

router.post('/start', startCall);
router.post('/accept', acceptCall);
router.post('/connect', connectCall);
router.post('/reject', rejectCall);
router.post('/end', endCall);
router.get('/session/:sessionId', getCallSession);
router.get('/active', getActiveCallSession);
router.get('/active-incoming', getActiveIncomingCall);
router.post('/push-token', registerPushToken);

export default router;

