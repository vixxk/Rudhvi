import { Router } from 'express';
import {
  getUserSubscriptions,
  createSubscription,
  cancelSubscription,
} from '../controllers/chadhavaSubscription.controller';

const router = Router();

router.get('/', getUserSubscriptions);
router.post('/', createSubscription);
router.patch('/:id/cancel', cancelSubscription);

export default router;

