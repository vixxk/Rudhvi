import { Router } from 'express';
import {
  getAstrologers,
  getAstrologerById,
  seedAstrologers,
} from '../controllers/astrologer.controller';

const router = Router();

router.get('/', getAstrologers);
router.get('/:id', getAstrologerById);
router.post('/seed', seedAstrologers);

export default router;
