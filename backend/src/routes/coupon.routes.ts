import { Router } from 'express';
import {
  validateCouponEndpoint,
  listActiveCouponsPublic,
} from '../controllers/storeAndCoupon.controller';

const router = Router();

router.get('/active', listActiveCouponsPublic);
router.post('/validate', validateCouponEndpoint);

export default router;

