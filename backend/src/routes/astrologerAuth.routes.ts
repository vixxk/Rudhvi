import { Router } from 'express';
import {
  loginAstrologer,
  sendAstrologerOtp,
  loginAstrologerOtp,
  getAstrologerMe,
  updateAstrologerAvailability,
  forgotPassword,
  applyAstrologer,
} from '../controllers/astrologerAuth.controller';

const router = Router();

router.post('/login', loginAstrologer);
router.post('/send-otp', sendAstrologerOtp);
router.post('/login-otp', loginAstrologerOtp);
router.get('/me', getAstrologerMe);
router.put('/availability', updateAstrologerAvailability);
router.post('/forgot-password', forgotPassword);
router.post('/apply', applyAstrologer);

export default router;
