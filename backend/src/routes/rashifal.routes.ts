import { Router } from 'express';
import {
  generateRashifal,
  getLatestRashifal,
  getRashifalBySign,
} from '../controllers/rashifal.controller';

const router = Router();

router.post('/generate', generateRashifal);
router.get('/latest', getLatestRashifal);
router.get('/sign/:sign', getRashifalBySign);

export default router;
