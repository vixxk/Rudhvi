import { Router } from 'express';
import {
  getAstrologers,
  getAstrologerById,
} from '../controllers/astrologer.controller';

const router = Router();

router.get('/', getAstrologers);
router.get('/:id', getAstrologerById);

export default router;
