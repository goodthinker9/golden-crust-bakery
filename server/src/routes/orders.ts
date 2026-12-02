import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate, requireRole } from '../middleware/auth';
import {
  createOrder,
  listMyOrders,
  getMyOrder,
  cancelOrder,
  listStaffOrders,
  updateOrderStatus,
} from '../controllers/orderController';

const router = Router();

// Per-user order creation rate limit: 10 orders per 10 minutes
const orderCreateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10,
  keyGenerator: (req) => req.user?.id ?? req.ip ?? 'unknown',
  message: { error: 'Too many orders placed. Please wait before trying again.' },
  skip: (req) => !req.user, // skip if unauthenticated (auth middleware will reject anyway)
});

// ─── Customer routes (require auth) ──────────────────────────
router.use(authenticate);

router.post('/', orderCreateLimiter, createOrder);
router.get('/', listMyOrders);
router.get('/:id', getMyOrder);
router.post('/:id/cancel', cancelOrder);

export default router;
