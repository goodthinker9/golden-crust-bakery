import express, { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import * as admin from '../controllers/adminController';

const router = Router();

// Every admin endpoint requires a valid session and an operational role.
router.use(authenticate);
router.use(requireRole('super_admin', 'branch_manager', 'staff'));

const managerOnly = requireRole('super_admin', 'branch_manager');
const adminOnly = requireRole('super_admin');

// ─── Overview ────────────────────────────────────────────────
router.get('/overview', admin.overview);

// ─── Orders ──────────────────────────────────────────────────
router.get('/orders', admin.listOrders);
router.get('/orders/:id', admin.getOrder);
router.patch('/orders/:id/status', admin.setOrderStatus);
router.post('/orders/:id/cancel', admin.cancelOrder);

// ─── Daily bake / inventory ──────────────────────────────────
router.get('/inventory', admin.getInventory);
router.put('/inventory/plan', managerOnly, admin.savePlan);
router.post('/inventory/:id/decrement', admin.decrementStock);
router.patch('/inventory/:id/sold-out', managerOnly, admin.setSoldOut);
router.post('/inventory/copy-yesterday', managerOnly, admin.copyYesterday);
router.post('/inventory/plan-day', managerOnly, admin.planDay);

// ─── Products ────────────────────────────────────────────────
router.get('/products', admin.listProducts);
router.post('/products', adminOnly, admin.createProduct);
router.patch('/products/:id', adminOnly, admin.updateProduct);
router.delete('/products/:id', adminOnly, admin.deleteProduct);

// Binary upload: express.raw bypasses the JSON parser for image/* bodies.
router.put(
  '/products/:id/image',
  adminOnly,
  express.raw({
    type: ['image/jpeg', 'image/png', 'image/webp'],
    limit: '3mb',
  }),
  admin.uploadImage
);

router.patch('/products/:id/availability', managerOnly, admin.setAvailability);

// ─── Categories ──────────────────────────────────────────────
router.get('/categories', adminOnly, admin.listCategories);
router.post('/categories', adminOnly, admin.createCategory);
router.patch('/categories/:id', adminOnly, admin.updateCategory);
router.delete('/categories/:id', adminOnly, admin.deleteCategory);

// ─── Branches ────────────────────────────────────────────────
router.get('/branches', admin.listBranches);
router.post('/branches', adminOnly, admin.createBranch);
router.patch('/branches/:id', managerOnly, admin.updateBranch);

// ─── Team ────────────────────────────────────────────────────
router.get('/team', adminOnly, admin.listTeam);
router.patch('/team/:id/role', adminOnly, admin.changeRole);
router.post('/team/assignments', adminOnly, admin.addAssignment);
router.delete('/team/assignments/:userId/:branchId', adminOnly, admin.removeAssignment);

// ─── Moderation ──────────────────────────────────────────────
router.get('/reviews', adminOnly, admin.listReviews);
router.patch('/reviews/:id', adminOnly, admin.moderateReview);
router.get('/messages', adminOnly, admin.listMessages);
router.patch('/messages/:id', adminOnly, admin.archiveMessage);
router.get('/newsletter', adminOnly, admin.listSubscribers);
router.get('/newsletter.csv', adminOnly, admin.subscribersCsv);
router.get('/journal', adminOnly, admin.listJournal);
router.get('/journal/:id', adminOnly, admin.getJournal);
router.post('/journal', adminOnly, admin.createJournal);
router.patch('/journal/:id', adminOnly, admin.updateJournal);
router.delete('/journal/:id', adminOnly, admin.deleteJournal);

// ─── Reports ─────────────────────────────────────────────────
router.get('/reports', admin.getReport);
router.get('/reports.csv', admin.getReportCsv);

// ─── Audit log ───────────────────────────────────────────────
router.get('/audit', adminOnly, admin.listAudit);

export default router;
