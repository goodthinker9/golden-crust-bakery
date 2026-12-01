import { Router } from 'express';
import { listCakes, getCake } from '../controllers/productController';

const router = Router();

router.get('/', listCakes);
router.get('/:slug', getCake);

export default router;
