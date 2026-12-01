import { Router } from 'express';
import { listBranches, getBranch, getBranchToday } from '../controllers/branchController';

const router = Router();

router.get('/', listBranches);
router.get('/:slug/today', getBranchToday);
router.get('/:slug', getBranch);

export default router;
