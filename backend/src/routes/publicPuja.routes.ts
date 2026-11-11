import { Router } from 'express';
import { getPublicPujas, getPublicPujaById } from '../controllers/publicPuja.controller';

const router = Router();

router.get('/', getPublicPujas);
router.get('/:id', getPublicPujaById);

export default router;

