import { Router } from 'express';
import { login, register } from '../controllers/auth.controller';

const router = Router();

/**
 * POST /auth/login
 * Login with email and password, returns JWT token
 */
router.post('/login', login);

/**
 * POST /auth/register
 * Register new user, returns JWT token
 */
router.post('/register', register);

export default router;
