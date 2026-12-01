import { Request, Response, NextFunction } from 'express';
import * as categoryService from '../services/categoryService';

export async function listCategories(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await categoryService.getAllCategories();
    res.json({ data });
  } catch (err) {
    next(err);
  }
}
