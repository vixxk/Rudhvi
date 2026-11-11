import { Router } from 'express';
import {
  createPujaBooking,
  getUserPujaBookings,
  getPujaBookingById,
} from '../controllers/pujaBooking.controller';

const router = Router();

router.post('/', createPujaBooking);
router.get('/', getUserPujaBookings);
router.get('/:id', getPujaBookingById);

export default router;
