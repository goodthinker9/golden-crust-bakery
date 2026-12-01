import { Request, Response, NextFunction } from 'express';
import * as inventoryService from '../services/inventoryService';

export async function getBranchToday(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await inventoryService.getTodayBake(req.params.id as string);
    res.json({ data });
  } catch (err) {
    next(err);
  }
}
