import { Request, Response, NextFunction } from 'express';
import * as reviewService from '../services/reviewService';
import { z } from 'zod';

const limitSchema = z.object({ limit: z.coerce.number().min(1).max(50).optional().default(8) });

export async function listReviews(req: Request, res: Response, next: NextFunction) {
  try {
    const { limit } = limitSchema.parse(req.query);
    const data = await reviewService.getApprovedReviews(limit);
    res.json({ data });
  } catch (err) {
    next(err);
  }
}
