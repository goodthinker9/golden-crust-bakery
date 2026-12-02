import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import { listStaffOrders, updateOrderStatus } from '../controllers/orderController';

const router = Router();

// All staff routes require authentication + a staff-level role
router.use(authenticate);
router.use(requireRole('super_admin', 'branch_manager', 'staff'));

router.get('/orders', listStaffOrders);
router.patch('/orders/:id/status', updateOrderStatus);

export default router;
