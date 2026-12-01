import { Router } from 'express';
import { getGames, getGameBySlug } from '../controllers/games.controller.js';

const router = Router();

router.get('/', getGames);
router.get('/:slug', getGameBySlug);

export default router;
