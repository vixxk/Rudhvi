import { Router } from 'express';
import { generateKundli, getLatestKundli, matchKundli } from '../controllers/kundli.controller';

const router = Router();

router.post('/generate', generateKundli);
router.get('/latest', getLatestKundli);
router.post('/match', matchKundli);

export default router;
