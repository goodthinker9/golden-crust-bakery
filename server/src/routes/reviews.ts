import { Router } from 'express';
import { listReviews } from '../controllers/reviewController';

const router = Router();

router.get('/', listReviews);

export default router;
