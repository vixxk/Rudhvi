import { Router } from 'express';
import {
  sendUserOtp,
  loginUserWithOtp,
  signupUserWithOtp,
} from '../controllers/userAuth.controller';

const router = Router();

router.post('/send-otp', sendUserOtp);
router.post('/login', loginUserWithOtp);
router.post('/signup', signupUserWithOtp);

export default router;

