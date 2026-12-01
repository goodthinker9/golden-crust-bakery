import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import * as productService from '../services/productService';

const productQuerySchema = z.object({
  category: z.string().optional(),
  branch:   z.string().uuid().optional(),
  q:        z.string().max(100).optional(),
  vegan:    z.string().optional().transform((v) => v === 'true'),
  page:     z.coerce.number().min(1).optional().default(1),
  pageSize: z.coerce.number().min(1).max(100).optional().default(50),
});

export async function listProducts(req: Request, res: Response, next: NextFunction) {
  try {
    const query = productQuerySchema.parse(req.query);
    const result = await productService.getProducts(query);
    res.json(result);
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

/** Returns only celebration cakes (category slug = 'cakes') with cake_options */
export async function listCakes(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await productService.getProducts({ category: 'cakes' });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function getCake(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await productService.getProductBySlug(req.params.slug as string);
    if (!data) return res.status(404).json({ error: 'Cake not found' });
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

/** Returns only coffee & drinks (category slug = 'coffee') */
export async function listCoffee(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await productService.getProducts({ category: 'coffee' });
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export async function getCoffeeItem(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await productService.getProductBySlug(req.params.slug as string);
    if (!data) return res.status(404).json({ error: 'Item not found' });
    res.json({ data });
  } catch (err) {
    next(err);
  }
}
