import { Router } from 'express';
import {
  generateRashifal,
  getLatestRashifal,
  getRashifalBySign,
  triggerDailyRashifalCron,
} from '../controllers/rashifal.controller';

const router = Router();

router.post('/generate', generateRashifal);
router.get('/latest', getLatestRashifal);
router.get('/sign/:sign', getRashifalBySign);
router.post('/trigger-cron', triggerDailyRashifalCron);

export default router;
