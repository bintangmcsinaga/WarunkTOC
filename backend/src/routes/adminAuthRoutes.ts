import { Router } from 'express';
import { adminLogin, adminLogout, adminMe } from '../controllers/authController.js';
import { requireAdminAuth } from '../middleware/auth.js';
import { loginRateLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.post('/login', loginRateLimiter, adminLogin);
router.post('/logout', adminLogout);
router.get('/me', requireAdminAuth, adminMe);

export default router;
