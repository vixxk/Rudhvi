import { Router } from 'express';
import { generateAgoraToken, getAgoraConfig } from '../controllers/agora.controller';

const router = Router();

// Route: Generate Agora RTC Token for audio/video call
router.all('/token', generateAgoraToken);

// Route: Get Agora Configuration (App ID & capabilities)
router.get('/config', getAgoraConfig);

export default router;

