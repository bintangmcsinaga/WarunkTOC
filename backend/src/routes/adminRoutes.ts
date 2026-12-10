import { Router } from 'express';
import { requireAdminAuth } from '../middleware/auth.js';
import { uploadImageMiddleware } from '../config/storage.js';
import { getAdminDashboard } from '../controllers/adminDashboardController.js';
import {
  createAdminProduct,
  deleteAdminProduct,
  getAdminProductDetail,
  getAdminProducts,
  updateAdminProduct,
} from '../controllers/adminProductController.js';
import {
  createAdminCategory,
  deleteAdminCategory,
  getAdminCategories,
  updateAdminCategory,
} from '../controllers/adminCategoryController.js';
import {
  getAdminStockList,
  getAdminStockLogs,
  postAdminStockAdjust,
} from '../controllers/adminStockController.js';
import {
  getAdminOrderDetail,
  getAdminOrders,
  patchAdminOrderStatus,
  postRetryOrderNotification,
} from '../controllers/adminOrderController.js';
import {
  getAdminSettings,
  retryNotificationLogById,
  updateAdminSettings,
} from '../controllers/adminSettingsController.js';

const router = Router();

router.use(requireAdminAuth);

// Dashboard
router.get('/dashboard', getAdminDashboard);

// Products
router.get('/products', getAdminProducts);
router.post('/products', uploadImageMiddleware.single('imageFile'), createAdminProduct);
router.get('/products/:id', getAdminProductDetail);
router.put('/products/:id', uploadImageMiddleware.single('imageFile'), updateAdminProduct);
router.delete('/products/:id', deleteAdminProduct);

// Categories
router.get('/categories', getAdminCategories);
router.post('/categories', createAdminCategory);
router.put('/categories/:id', updateAdminCategory);
router.delete('/categories/:id', deleteAdminCategory);

// Stock
router.get('/stock', getAdminStockList);
router.post('/stock/adjust', postAdminStockAdjust);
router.get('/stock/logs', getAdminStockLogs);

// Orders
router.get('/orders', getAdminOrders);
router.get('/orders/:id', getAdminOrderDetail);
router.patch('/orders/:id/status', patchAdminOrderStatus);
router.post('/orders/:id/retry-notification', postRetryOrderNotification);

// Settings & Notifications
router.get('/settings', getAdminSettings);
router.put('/settings', updateAdminSettings);
router.post('/notifications/:id/retry', retryNotificationLogById);

export default router;
