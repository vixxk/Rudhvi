import { Router } from 'express';
import {
  loginAstrologer,
  sendAstrologerOtp,
  loginAstrologerOtp,
  getAstrologerMe,
  updateAstrologerAvailability,
  updateAstrologerProfile,
  forgotPassword,
  applyAstrologer,
  getAstrologerApplicationStatus,
  getAstrologerPayouts,
  requestAstrologerPayout,
} from '../controllers/astrologerAuth.controller';

const router = Router();

router.post('/login', loginAstrologer);
router.post('/send-otp', sendAstrologerOtp);
router.post('/login-otp', loginAstrologerOtp);
router.get('/me', getAstrologerMe);
router.put('/availability', updateAstrologerAvailability);
router.put('/profile', updateAstrologerProfile);
router.post('/forgot-password', forgotPassword);
router.post('/apply', applyAstrologer);
router.get('/status', getAstrologerApplicationStatus);
router.get('/payouts', getAstrologerPayouts);
router.post('/payouts/request', requestAstrologerPayout);

export default router;
