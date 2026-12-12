import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate } from '../../middleware/authenticate.js';
import { getCurrentStaff, login } from './auth.controller.js';
import { validateLogin } from './auth.validation.js';

const windowMs = 15 * 60 * 1000;
const limitResponse = (_request, response) =>
  response.status(429).json({
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many login attempts. Please try again later.',
    },
  });

const loginIpLimiter = rateLimit({
  windowMs,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: limitResponse,
});

const loginAccountLimiter = rateLimit({
  windowMs,
  limit: 10,
  keyGenerator: (request) => request.validatedBody.email,
  standardHeaders: true,
  legacyHeaders: false,
  handler: limitResponse,
});

const router = Router();

router.post('/login', loginIpLimiter, validateLogin, loginAccountLimiter, login);
router.get('/me', authenticate, getCurrentStaff);

export default router;
