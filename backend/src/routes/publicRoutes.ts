import { Router } from 'express';
import {
  createPublicOrder,
  getPublicCategories,
  getPublicOrderStatus,
  getPublicProductDetail,
  getPublicProducts,
  getPublicSettings,
} from '../controllers/publicController.js';
import { orderRateLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.get('/categories', getPublicCategories);
router.get('/products', getPublicProducts);
router.get('/products/:id', getPublicProductDetail);
router.get('/settings', getPublicSettings);
router.post('/orders', orderRateLimiter, createPublicOrder);
router.get('/orders/:orderNumber', getPublicOrderStatus);

export default router;
