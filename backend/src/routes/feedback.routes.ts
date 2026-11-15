import { Router } from 'express';
import {
  submitFeedback,
  getAdminFeedbacks,
  updateAdminFeedbackStatus,
} from '../controllers/feedback.controller';

const router = Router();

// Public devotee feedback submission
router.post('/', submitFeedback);

// Admin feedback review & status management
router.get('/admin', getAdminFeedbacks);
router.patch('/admin/:id', updateAdminFeedbackStatus);

export default router;

