import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';

import * as adminService from '../services/adminService';
import * as inventoryService from '../services/adminInventoryService';
import * as catalogService from '../services/adminCatalogService';
import * as teamService from '../services/adminTeamService';
import * as contentService from '../services/adminContentService';
import * as reportService from '../services/adminReportService';
import * as auditService from '../services/auditService';
import { assertBranchAccess, resolveBranchScope } from '../services/adminAccess';
import { todayInBakeryTz } from '../services/orderService';
import type { Role } from '../types/database';

// ─────────────────────────────────────────────────────────────
// Shared schemas
// ─────────────────────────────────────────────────────────────
const uuid = z.string().uuid();
const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD');
const timeString = z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'Expected HH:MM');
const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
};
const orderEnum = z.enum(['pending', 'confirmed', 'ready', 'collected', 'cancelled']);

function actor(req: Request) {
  return { actorId: req.user!.id, role: req.userRole as Role };
}

async function scopeFor(req: Request, branchId?: string) {
  const { actorId, role } = actor(req);
  return resolveBranchScope(actorId, role, branchId);
}

function csv(res: Response, filename: string, body: string) {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(body);
}

// ─────────────────────────────────────────────────────────────
// Overview
// ─────────────────────────────────────────────────────────────
const overviewQuerySchema = z.object({ branch_id: uuid.optional() });

export async function overview(req: Request, res: Response, next: NextFunction) {
  try {
    const query = overviewQuerySchema.parse(req.query);
    const branchIds = await scopeFor(req, query.branch_id);
    const data = await adminService.getOverview({
      branchIds,
      branchId: query.branch_id,
    });
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// Orders
// ─────────────────────────────────────────────────────────────
const ordersQuerySchema = z.object({
  ...pagination,
  branch_id: uuid.optional(),
  status: orderEnum.optional(),
  type: z.enum(['preorder', 'cake', 'catering']).optional(),
  date: dateString.optional(),
  from: dateString.optional(),
  to: dateString.optional(),
  q: z.string().max(100).optional(),
  sort: z.enum(['created_at', 'pickup_time', 'total', 'status']).default('created_at'),
  order: z.enum(['asc', 'desc']).default('desc'),
});

export async function listOrders(req: Request, res: Response, next: NextFunction) {
  try {
    const query = ordersQuerySchema.parse(req.query);
    const branchIds = await scopeFor(req, query.branch_id);

    const result = await adminService.listOrders({
      ...query,
      branchIds,
      branchId: query.branch_id,
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function getOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuid.parse(req.params.id);
    const branchIds = await scopeFor(req);
    const data = await adminService.getOrderDetail(id, branchIds, actor(req));
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

const statusBodySchema = z.object({ status: orderEnum });

export async function setOrderStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuid.parse(req.params.id);
    const body = statusBodySchema.parse(req.body);
    const { actorId, role } = actor(req);
    const branchIds = await scopeFor(req);

    const data = await adminService.setOrderStatus({
      orderId: id,
      status: body.status,
      actorId,
      role,
      branchIds,
    });

    res.json({ data });
  } catch (err) {
    next(err);
  }
}

export async function cancelOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuid.parse(req.params.id);
    const { actorId, role } = actor(req);
    const branchIds = await scopeFor(req);

    const data = await adminService.cancelOrderAsStaff({
      orderId: id,
      actorId,
      role,
      branchIds,
    });

    res.json({ data });
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// Inventory / daily bake
// ─────────────────────────────────────────────────────────────
const inventoryQuerySchema = z.object({
  branch_id: uuid,
  date: dateString.default(todayInBakeryTz()),
});

export async function getInventory(req: Request, res: Response, next: NextFunction) {
  try {
    const query = inventoryQuerySchema.parse(req.query);
    await scopeFor(req, query.branch_id);

    const data = await inventoryService.getBakePlan(query.branch_id, query.date);
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

const planItemSchema = z.object({
  product_id: uuid,
  qty_baked: z.number().int().min(0).max(10000),
  ready_at: z.string().datetime({ offset: true }).nullable().optional(),
});

const planBodySchema = z.object({
  branch_id: uuid,
  date: dateString,
  items: z.array(planItemSchema).min(1).max(200),
});

export async function savePlan(req: Request, res: Response, next: NextFunction) {
  try {
    const body = planBodySchema.parse(req.body);
    const { actorId, role } = actor(req);

    const data = await inventoryService.saveBakePlan({
      branchId: body.branch_id,
      date: body.date,
      items: body.items,
      actorId,
      role,
    });

    res.json({ data });
  } catch (err) {
    next(err);
  }
}

const decrementBodySchema = z.object({ qty: z.number().int().min(1).max(1000) });

export async function decrementStock(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuid.parse(req.params.id);
    const body = decrementBodySchema.parse(req.body);
    const { actorId, role } = actor(req);

    // Decrementing is branch-scoped: resolve the row's branch first.
    const branchId = await inventoryService.getInventoryBranch(id);
    await assertBranchAccess(actorId, role, branchId);

    const data = await inventoryService.decrementStock({
      inventoryId: id,
      qty: body.qty,
      actorId,
    });

    res.json({ data });
  } catch (err) {
    next(err);
  }
}

const soldOutBodySchema = z.object({ sold_out: z.boolean() });

export async function setSoldOut(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuid.parse(req.params.id);
    const body = soldOutBodySchema.parse(req.body);
    const { actorId, role } = actor(req);

    const data = await inventoryService.setSoldOut({
      inventoryId: id,
      soldOut: body.sold_out,
      actorId,
      role,
    });

    res.json({ data });
  } catch (err) {
    next(err);
  }
}

const dayBodySchema = z.object({
  branch_id: uuid,
  date: dateString,
});

export async function copyYesterday(req: Request, res: Response, next: NextFunction) {
  try {
    const body = dayBodySchema.parse(req.body);
    const { actorId, role } = actor(req);

    const data = await inventoryService.copyPreviousDay({
      branchId: body.branch_id,
      date: body.date,
      actorId,
      role,
    });

    res.json({ data });
  } catch (err) {
    next(err);
  }
}

export async function planDay(req: Request, res: Response, next: NextFunction) {
  try {
    const body = dayBodySchema.parse(req.body);
    const { actorId, role } = actor(req);

    const data = await inventoryService.planDay({
      branchId: body.branch_id,
      date: body.date,
      actorId,
      role,
    });

    res.json({ data });
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// Products
// ─────────────────────────────────────────────────────────────
const cakeOptionsSchema = z
  .object({
    sizes: z
      .array(
        z.object({
          label: z.string().min(1).max(40),
          price_addition: z.number().min(0).max(10000),
        })
      )
      .max(20),
    flavours: z
      .array(
        z.object({ label: z.string().min(1).max(60), available: z.boolean() })
      )
      .max(40),
    lead_time_hours: z.number().int().min(0).max(720),
  })
  .nullable();

const productBodySchema = z.object({
  category_id: uuid,
  name: z.string().min(2).max(120),
  slug: z.string().max(120).optional(),
  description: z.string().max(2000).nullable().optional(),
  price: z.number().min(0).max(100000),
  image_url: z.string().url().max(500).nullable().optional(),
  allergens: z.array(z.string().max(40)).max(30).optional(),
  tags: z.array(z.string().max(40)).max(30).optional(),
  is_vegan: z.boolean().optional(),
  is_active: z.boolean().optional(),
  cake_options: cakeOptionsSchema.optional(),
});

const productUpdateSchema = productBodySchema.partial();

const productsQuerySchema = z.object({
  ...pagination,
  q: z.string().max(100).optional(),
  category: uuid.optional(),
  branch_id: uuid.optional(),
  sort: z.enum(['name', 'price', 'created_at']).default('name'),
  order: z.enum(['asc', 'desc']).default('asc'),
});

export async function listProducts(req: Request, res: Response, next: NextFunction) {
  try {
    const query = productsQuerySchema.parse(req.query);
    if (query.branch_id) await scopeFor(req, query.branch_id);

    const result = await catalogService.listProducts({
      ...query,
      branchId: query.branch_id,
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function createProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const body = productBodySchema.parse(req.body);
    const data = await catalogService.createProduct(body, actor(req).actorId);
    res.status(201).json({ data });
  } catch (err) {
    next(err);
  }
}

export async function updateProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuid.parse(req.params.id);
    const body = productUpdateSchema.parse(req.body);
    const data = await catalogService.updateProduct(id, body, actor(req).actorId);
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

export async function deleteProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuid.parse(req.params.id);
    const data = await catalogService.deleteProduct(id, actor(req).actorId);
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

export async function uploadImage(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuid.parse(req.params.id);
    const buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);

    const data = await catalogService.uploadProductImage({
      productId: id,
      buffer,
      declaredType: req.headers['content-type'],
      actorId: actor(req).actorId,
    });

    res.status(201).json({ data });
  } catch (err) {
    next(err);
  }
}

const availabilityBodySchema = z.object({
  branch_id: uuid,
  is_available: z.boolean(),
});

export async function setAvailability(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuid.parse(req.params.id);
    const body = availabilityBodySchema.parse(req.body);
    const { actorId, role } = actor(req);

    const data = await catalogService.setProductAvailability({
      branchId: body.branch_id,
      productId: id,
      isAvailable: body.is_available,
      actorId,
      role,
    });

    res.json({ data });
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// Categories
// ─────────────────────────────────────────────────────────────
const categoryBodySchema = z.object({
  name: z.string().min(2).max(80),
  slug: z.string().max(80).optional(),
  description: z.string().max(500).nullable().optional(),
  display_order: z.number().int().min(0).max(999).optional(),
});

export async function listCategories(_req: Request, res: Response, next: NextFunction) {
  try {
    res.json({ data: await catalogService.listCategories() });
  } catch (err) {
    next(err);
  }
}

export async function createCategory(req: Request, res: Response, next: NextFunction) {
  try {
    const body = categoryBodySchema.parse(req.body);
    const data = await catalogService.createCategory(body, actor(req).actorId);
    res.status(201).json({ data });
  } catch (err) {
    next(err);
  }
}

export async function updateCategory(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuid.parse(req.params.id);
    const body = categoryBodySchema.partial().parse(req.body);
    const data = await catalogService.updateCategory(id, body, actor(req).actorId);
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

export async function deleteCategory(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuid.parse(req.params.id);
    const data = await catalogService.deleteCategory(id, actor(req).actorId);
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// Branches
// ─────────────────────────────────────────────────────────────
const branchBodySchema = z.object({
  name: z.string().min(2).max(120).optional(),
  slug: z.string().max(120).optional(),
  address: z.string().min(4).max(300).optional(),
  phone: z.string().max(40).nullable().optional(),
  opens_at: timeString.optional(),
  closes_at: timeString.optional(),
  features: z.array(z.string().max(40)).max(20).optional(),
  image_url: z.string().url().max(500).nullable().optional(),
  is_active: z.boolean().optional(),
});

const branchCreateSchema = branchBodySchema.extend({
  name: z.string().min(2).max(120),
  address: z.string().min(4).max(300),
});

export async function listBranches(req: Request, res: Response, next: NextFunction) {
  try {
    const all = await catalogService.listBranches();
    const branchIds = await scopeFor(req);

    const data =
      branchIds === null
        ? all
        : (all as Array<{ id: string }>).filter((b) => branchIds.includes(b.id));

    res.json({ data });
  } catch (err) {
    next(err);
  }
}

export async function createBranch(req: Request, res: Response, next: NextFunction) {
  try {
    const body = branchCreateSchema.parse(req.body);
    const data = await catalogService.createBranch(body, actor(req).actorId);
    res.status(201).json({ data });
  } catch (err) {
    next(err);
  }
}

export async function updateBranch(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuid.parse(req.params.id);
    const body = branchBodySchema.parse(req.body);
    const { actorId, role } = actor(req);

    const data = await catalogService.updateBranch({
      branchId: id,
      input: body,
      actorId,
      role,
    });

    res.json({ data });
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// Team
// ─────────────────────────────────────────────────────────────
const teamQuerySchema = z.object({
  ...pagination,
  q: z.string().max(100).optional(),
  role: z.enum(['super_admin', 'branch_manager', 'staff', 'customer']).optional(),
});

export async function listTeam(req: Request, res: Response, next: NextFunction) {
  try {
    const query = teamQuerySchema.parse(req.query);
    res.json(await teamService.listTeam(query));
  } catch (err) {
    next(err);
  }
}

const roleBodySchema = z.object({
  role: z.enum(['super_admin', 'branch_manager', 'staff', 'customer']),
});

export async function changeRole(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuid.parse(req.params.id);
    const body = roleBodySchema.parse(req.body);

    const data = await teamService.changeRole({
      actorId: actor(req).actorId,
      userId: id,
      role: body.role,
    });

    res.json({ data });
  } catch (err) {
    next(err);
  }
}

const assignmentBodySchema = z.object({ user_id: uuid, branch_id: uuid });

export async function addAssignment(req: Request, res: Response, next: NextFunction) {
  try {
    const body = assignmentBodySchema.parse(req.body);
    const data = await teamService.assignBranch({
      actorId: actor(req).actorId,
      userId: body.user_id,
      branchId: body.branch_id,
    });
    res.status(201).json({ data });
  } catch (err) {
    next(err);
  }
}

export async function removeAssignment(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = uuid.parse(req.params.userId);
    const branchId = uuid.parse(req.params.branchId);

    const data = await teamService.removeAssignment({
      actorId: actor(req).actorId,
      userId,
      branchId,
    });

    res.json({ data });
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// Moderation
// ─────────────────────────────────────────────────────────────
const reviewQuerySchema = z.object({
  ...pagination,
  status: z.enum(['pending', 'approved']).optional(),
});

export async function listReviews(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await contentService.listReviews(reviewQuerySchema.parse(req.query)));
  } catch (err) {
    next(err);
  }
}

const reviewBodySchema = z.object({ is_approved: z.boolean() });

export async function moderateReview(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuid.parse(req.params.id);
    const body = reviewBodySchema.parse(req.body);

    const data = await contentService.moderateReview({
      reviewId: id,
      isApproved: body.is_approved,
      actorId: actor(req).actorId,
    });

    res.json({ data });
  } catch (err) {
    next(err);
  }
}

const messageQuerySchema = z.object({
  ...pagination,
  archived: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
});

export async function listMessages(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await contentService.listMessages(messageQuerySchema.parse(req.query)));
  } catch (err) {
    next(err);
  }
}

const archiveBodySchema = z.object({ archived: z.boolean() });

export async function archiveMessage(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuid.parse(req.params.id);
    const body = archiveBodySchema.parse(req.body);

    const data = await contentService.archiveMessage({
      messageId: id,
      archived: body.archived,
      actorId: actor(req).actorId,
    });

    res.json({ data });
  } catch (err) {
    next(err);
  }
}

const subscriberQuerySchema = z.object({ ...pagination, q: z.string().max(200).optional() });

export async function listSubscribers(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await contentService.listSubscribers(subscriberQuerySchema.parse(req.query)));
  } catch (err) {
    next(err);
  }
}

export async function subscribersCsv(_req: Request, res: Response, next: NextFunction) {
  try {
    csv(res, 'newsletter-subscribers.csv', await contentService.subscribersCsv());
  } catch (err) {
    next(err);
  }
}

const journalQuerySchema = z.object({
  ...pagination,
  q: z.string().max(200).optional(),
  status: z.enum(['draft', 'published']).optional(),
});

export async function listJournal(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await contentService.listJournalPosts(journalQuerySchema.parse(req.query)));
  } catch (err) {
    next(err);
  }
}

export async function getJournal(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuid.parse(req.params.id);
    res.json({ data: await contentService.getJournalPost(id) });
  } catch (err) {
    next(err);
  }
}

const journalBodySchema = z.object({
  title: z.string().min(2).max(200).optional(),
  slug: z.string().max(200).optional(),
  excerpt: z.string().max(500).nullable().optional(),
  body: z.string().max(50000).optional(),
  cover_url: z.string().url().max(500).nullable().optional(),
  tags: z.array(z.string().max(40)).max(20).optional(),
  is_published: z.boolean().optional(),
});

const journalCreateSchema = journalBodySchema.extend({
  title: z.string().min(2).max(200),
  body: z.string().min(1).max(50000),
});

export async function createJournal(req: Request, res: Response, next: NextFunction) {
  try {
    const body = journalCreateSchema.parse(req.body);
    const data = await contentService.createJournalPost(body, actor(req).actorId);
    res.status(201).json({ data });
  } catch (err) {
    next(err);
  }
}

export async function updateJournal(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuid.parse(req.params.id);
    const body = journalBodySchema.parse(req.body);
    const data = await contentService.updateJournalPost(id, body, actor(req).actorId);
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

export async function deleteJournal(req: Request, res: Response, next: NextFunction) {
  try {
    const id = uuid.parse(req.params.id);
    res.json({ data: await contentService.deleteJournalPost(id, actor(req).actorId) });
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// Reports
// ─────────────────────────────────────────────────────────────
const reportQuerySchema = z.object({
  from: dateString,
  to: dateString,
  branch_id: uuid.optional(),
});

function reportScoped(req: Request, branchId?: string) {
  return scopeFor(req, branchId);
}

export async function getReport(req: Request, res: Response, next: NextFunction) {
  try {
    const query = reportQuerySchema.parse(req.query);
    const branchIds = await reportScoped(req, query.branch_id);

    const data = await reportService.buildReport({
      from: query.from,
      to: query.to,
      branchIds,
      branchId: query.branch_id,
    });

    res.json({ data });
  } catch (err) {
    next(err);
  }
}

export async function getReportCsv(req: Request, res: Response, next: NextFunction) {
  try {
    const query = reportQuerySchema.parse(req.query);
    const branchIds = await reportScoped(req, query.branch_id);

    const report = await reportService.buildReport({
      from: query.from,
      to: query.to,
      branchIds,
      branchId: query.branch_id,
    });

    csv(res, `sales-${query.from}-to-${query.to}.csv`, reportService.reportToCsv(report));
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────────────────────
// Audit log
// ─────────────────────────────────────────────────────────────
const auditQuerySchema = z.object({
  ...pagination,
  actor: uuid.optional(),
  entity: z.string().max(60).optional(),
  action: z.string().max(60).optional(),
  from: dateString.optional(),
  to: dateString.optional(),
});

export async function listAudit(req: Request, res: Response, next: NextFunction) {
  try {
    res.json(await auditService.listAuditLog(auditQuerySchema.parse(req.query)));
  } catch (err) {
    next(err);
  }
}
