import { Router } from 'express';
import {
  getProfile,
  saveProfile,
  sendOtp,
  verifyOtp,
} from '../controllers/userProfile.controller';

const router = Router();

router.get('/', getProfile);
router.put('/', saveProfile);
router.post('/send-otp', sendOtp);
router.post('/verify-otp', verifyOtp);

export default router;
