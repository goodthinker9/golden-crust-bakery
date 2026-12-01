import { Router } from 'express';
import { listBranches, getBranch } from '../controllers/branchController';

const router = Router();

router.get('/', listBranches);
router.get('/:slug', getBranch);

export default router;
