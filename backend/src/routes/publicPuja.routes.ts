import { Router } from 'express';
import { getPublicPujas, getPublicPujaById } from '../controllers/publicPuja.controller';
import { getPublicModuleMeta } from '../controllers/pujaCatalog.controller';

const router = Router();

router.get('/meta', (req, res) => {
  if (req.baseUrl && req.baseUrl.includes('chadhava') && !req.query.moduleType) {
    (req.query as any).moduleType = 'chadhava';
  }
  return getPublicModuleMeta(req, res);
});
router.get('/', getPublicPujas);
router.get('/:id', getPublicPujaById);

export default router;
