import { Router } from 'express';
import {
  analyzePalmReading,
  getPalmReadingHistory,
  getLatestPalmReading,
  getPalmReadingById,
} from '../controllers/palmReading.controller';

const router = Router();

router.post('/analyze', analyzePalmReading);
router.get('/history', getPalmReadingHistory);
router.get('/latest', getLatestPalmReading);
router.get('/:id', getPalmReadingById);

export default router;

