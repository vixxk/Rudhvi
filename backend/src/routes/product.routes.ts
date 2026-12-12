import { Router } from 'express';
import {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  addProductReview,
} from '../controllers/product.controller';
import {
  checkPincodeServiceability,
  getStoreSettingsEndpoint,
} from '../controllers/storeAndCoupon.controller';
import { getPublicStoreCategories } from '../controllers/storeCategory.controller';

const router = Router();

router.get('/check-pincode', checkPincodeServiceability);
router.get('/store-settings', getStoreSettingsEndpoint);
router.get('/categories', getPublicStoreCategories);
router.get('/', getProducts);
router.get('/:id', getProductById);
router.post('/', createProduct);
router.put('/:id', updateProduct);
router.delete('/:id', deleteProduct);
router.post('/:id/reviews', addProductReview);

export default router;
