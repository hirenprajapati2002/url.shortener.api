import { Router } from 'express';
import { createLink, getUserLinks, getLinkStats } from '../controllers/url.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

/**
 * POST /links
 * Create a new shortened link (authentication required)
 */
router.post('/', authMiddleware, createLink);

/**
 * GET /links/my
 * Get all links created by authenticated user
 */
router.get('/my', authMiddleware, getUserLinks);

/**
 * GET /links/stats/:code
 * Get statistics for a specific link (public endpoint)
 */
router.get('/stats/:code', getLinkStats);

export default router;

