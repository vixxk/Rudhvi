import { Router } from 'express';
import {
  getUserNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  createNotification,
} from '../controllers/notification.controller';

const router = Router();

router.get('/', getUserNotifications);
router.post('/', createNotification);
router.put('/:id/read', markNotificationRead);
router.post('/mark-all-read', markAllNotificationsRead);
router.delete('/:id', deleteNotification);

export default router;

