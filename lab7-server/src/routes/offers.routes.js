import { Router } from 'express';
import { getOffers, getOfferById, createOffer, deleteOffer } from '../controllers/offers.controller.js';
import { authenticate, authorizeRole } from '../middleware/auth.js';

const router = Router();

router.get('/', getOffers);
router.get('/:id', getOfferById);
router.post('/', authenticate, authorizeRole('seller', 'admin'), createOffer);
router.delete('/:id', authenticate, deleteOffer);

export default router;
