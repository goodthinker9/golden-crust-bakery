import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import * as orderService from '../services/orderService';
import type { Role } from '../types/database';

// ─────────────────────────────────────────────────────────────
// Zod schemas
// ─────────────────────────────────────────────────────────────
const orderItemSchema = z.object({
  product_id:    z.string().uuid(),
  quantity:      z.number().int().min(1).max(20),
  customisation: z.record(z.unknown()).optional(),
});

const createOrderSchema = z.object({
  branch_id:   z.string().uuid(),
  type:        z.enum(['preorder', 'cake']),
  pickup_time: z.string().datetime({ offset: true }),
  notes:       z.string().max(500).optional(),
  items:       z.array(orderItemSchema).min(1).max(50),
});

const statusSchema = z.object({
  // Validate against the full set of valid target statuses
  status: z.enum(['confirmed', 'ready', 'collected', 'cancelled']),
});

const staffQuerySchema = z.object({
  branch: z.string().uuid().optional(),
  // Validate status query param as an enum too
  status: z.enum(['pending', 'confirmed', 'ready', 'collected', 'cancelled']).optional(),
  date:   z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

// ─────────────────────────────────────────────────────────────
// Customer controllers
// ─────────────────────────────────────────────────────────────
export async function createOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const body = createOrderSchema.parse(req.body);
    const userId = req.user!.id;

    const orderId = await orderService.createOrder({
      userId,
      branchId:   body.branch_id,
      type:       body.type,
      pickupTime: body.pickup_time,
      notes:      body.notes,
      items:      body.items,
    });

    res.status(201).json({ data: { id: orderId } });
  } catch (err) {
    next(err);
  }
}

export async function listMyOrders(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await orderService.getMyOrders(req.user!.id);
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

export async function getMyOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await orderService.getMyOrderById(req.params.id as string, req.user!.id);
    if (!data) return res.status(404).json({ error: 'Order not found' });
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

export async function cancelOrder(req: Request, res: Response, next: NextFunction) {
  try {
    await orderService.cancelOrder(req.params.id as string, req.user!.id);
    res.json({ message: 'Order cancelled' });
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// Staff controllers
// ─────────────────────────────────────────────────────────────
export async function listStaffOrders(req: Request, res: Response, next: NextFunction) {
  try {
    const { branch, status, date } = staffQuerySchema.parse(req.query);
    const role = req.userRole as Role;

    // super_admin sees everything; staff/manager limited to their branches
    let branchIds: string[] | null = null;
    if (role !== 'super_admin') {
      branchIds = await orderService.getStaffBranchIds(req.user!.id);
    }

    const data = await orderService.getStaffOrders({
      branchIds,
      branchFilter: branch,
      status,
      date,
    });

    res.json({ data });
  } catch (err) {
    next(err);
  }
}

export async function updateOrderStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const { status } = statusSchema.parse(req.body);
    const role = req.userRole as Role;

    let branchIds: string[] | null = null;
    if (role !== 'super_admin') {
      branchIds = await orderService.getStaffBranchIds(req.user!.id);
    }

    await orderService.advanceOrderStatus(req.params.id as string, status, branchIds);
    res.json({ message: 'Status updated' });
  } catch (err) {
    next(err);
  }
}

export async function staffCancelOrder(req: Request, res: Response, next: NextFunction) {
  try {
    await orderService.staffCancelOrder(req.params.id as string, req.user!.id);
    res.json({ message: 'Order cancelled' });
  } catch (err) {
    next(err);
  }
}
