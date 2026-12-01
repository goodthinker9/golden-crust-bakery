import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import * as productService from '../services/productService';

const productQuerySchema = z.object({
  category: z.string().optional(),
  branch: z.string().uuid().optional(),
  vegan: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
});

export async function listProducts(req: Request, res: Response, next: NextFunction) {
  try {
    const query = productQuerySchema.parse(req.query);
    const data = await productService.getProducts(query);
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

export async function getProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await productService.getProductBySlug(req.params.slug as string);
    if (!data) return res.status(404).json({ error: 'Product not found' });
    res.json({ data });
  } catch (err) {
    next(err);
  }
}
