import { Router } from 'express';
import {
  getAdminRashifalCronStatus,
  getAdminDailyRashifalList,
  triggerAdminRashifalCron,
  getAdminKundliList,
  getAdminKundliById,
  deleteAdminKundli,
} from '../controllers/adminAstrology.controller';

const router = Router();

// Rashifal Cron & Predictions Management
router.get('/rashifal/cron-status', getAdminRashifalCronStatus);
router.get('/rashifal/list', getAdminDailyRashifalList);
router.post('/rashifal/trigger', triggerAdminRashifalCron);

// User Generated Kundli Management
router.get('/kundli/list', getAdminKundliList);
router.get('/kundli/:id', getAdminKundliById);
router.delete('/kundli/:id', deleteAdminKundli);

export default router;

