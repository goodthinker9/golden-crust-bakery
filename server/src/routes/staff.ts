import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import { listStaffOrders, updateOrderStatus, staffCancelOrder } from '../controllers/orderController';

const router = Router();

router.use(authenticate);
router.use(requireRole('super_admin', 'branch_manager', 'staff'));

router.get('/orders', listStaffOrders);
router.patch('/orders/:id/status', updateOrderStatus);
router.post('/orders/:id/cancel', staffCancelOrder);

export default router;
