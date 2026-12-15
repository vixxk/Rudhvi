import { Router } from 'express';
import {
  getUserSubscriptions,
  createSubscription,
  cancelSubscription,
  renewSubscription,
} from '../controllers/chadhavaSubscription.controller';

const router = Router();

router.get('/', getUserSubscriptions);
router.post('/', createSubscription);
router.patch('/:id/cancel', cancelSubscription);
router.post('/:id/renew', renewSubscription);

export default router;

