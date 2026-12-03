import { Router } from 'express';
import {
  generateRashifal,
  getLatestRashifal,
  getUserRashifalList,
  getRashifalBySign,
  triggerDailyRashifalCron,
} from '../controllers/rashifal.controller';

const router = Router();

router.post('/generate', generateRashifal);
router.get('/latest', getLatestRashifal);
router.get('/list', getUserRashifalList);
router.get('/sign/:sign', getRashifalBySign);
router.post('/trigger-cron', triggerDailyRashifalCron);

export default router;
