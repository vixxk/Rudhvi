import { Router } from 'express';
import {
  syncCart,
  getCart,
  getAdminAbandonedCarts,
  markCartRecovered,
} from '../controllers/cart.controller';

const router = Router();

// Public / Mobile User Routes
router.post('/sync', syncCart);
router.get('/', getCart);

// Admin Routes for Abandoned Carts
router.get('/admin/abandoned', getAdminAbandonedCarts);
router.post('/admin/abandoned/:id/action', markCartRecovered);

export default router;

