import { Router } from 'express';
import {
  getAdminRashifalCronStatus,
  getAdminDailyRashifalList,
  getAdminUserRashifalList,
  deleteAdminUserRashifal,
  triggerAdminRashifalCron,
  getAdminKundliList,
  getAdminKundliById,
  deleteAdminKundli,
  getAdminKundliMatchList,
  deleteAdminKundliMatch,
  getAdminAiChatsList,
  getAdminAiChatById,
  deleteAdminAiChat,
  getAdminPalmReadingsList,
  getAdminPalmReadingById,
  deleteAdminPalmReading,
} from '../controllers/adminAstrology.controller';

const router = Router();

// Rashifal Cron & Predictions Management
router.get('/rashifal/cron-status', getAdminRashifalCronStatus);
router.get('/rashifal/list', getAdminDailyRashifalList);
router.get('/rashifal/users', getAdminUserRashifalList);
router.delete('/rashifal/users/:id', deleteAdminUserRashifal);
router.post('/rashifal/trigger', triggerAdminRashifalCron);

// User Generated Kundli & Matching Management
router.get('/kundli/list', getAdminKundliList);
router.get('/kundli/:id', getAdminKundliById);
router.delete('/kundli/:id', deleteAdminKundli);
router.get('/kundli-matches', getAdminKundliMatchList);
router.delete('/kundli-matches/:id', deleteAdminKundliMatch);

// AI Astrology Chats Management
router.get('/ai-chats', getAdminAiChatsList);
router.get('/ai-chats/:id', getAdminAiChatById);
router.delete('/ai-chats/:id', deleteAdminAiChat);

// Palm Reading Scans & Reports Management
router.get('/palm-readings', getAdminPalmReadingsList);
router.get('/palm-readings/:id', getAdminPalmReadingById);
router.delete('/palm-readings/:id', deleteAdminPalmReading);

export default router;
