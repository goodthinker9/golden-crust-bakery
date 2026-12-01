import { Request, Response, NextFunction } from 'express';
import * as branchService from '../services/branchService';

export async function listBranches(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await branchService.getAllBranches();
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

export async function getBranch(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await branchService.getBranchBySlug(req.params.slug as string);
    if (!data) return res.status(404).json({ error: 'Branch not found' });
    res.json({ data });
  } catch (err) {
    next(err);
  }
}
