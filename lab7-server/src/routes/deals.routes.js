import { Router } from 'express';
import { getDeals, createDeal, confirmDeal } from '../controllers/deals.controller.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticate, getDeals);
router.post('/', authenticate, createDeal);
router.patch('/:id/confirm', authenticate, confirmDeal);

export default router;
