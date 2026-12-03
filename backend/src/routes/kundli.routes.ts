import { Router } from 'express';
import {
  generateKundli,
  getLatestKundli,
  getUserKundliList,
  matchKundli,
  getUserKundliMatches,
  deleteUserKundli,
} from '../controllers/kundli.controller';

const router = Router();

router.post('/generate', generateKundli);
router.get('/latest', getLatestKundli);
router.get('/list', getUserKundliList);
router.post('/match', matchKundli);
router.get('/matches', getUserKundliMatches);
router.delete('/:id', deleteUserKundli);

export default router;
