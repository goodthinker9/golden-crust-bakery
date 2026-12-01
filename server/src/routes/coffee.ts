import { Router } from 'express';
import { listCoffee, getCoffeeItem } from '../controllers/productController';

const router = Router();

router.get('/', listCoffee);
router.get('/:slug', getCoffeeItem);

export default router;
