import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { getStats } from './dashboard.controller.js';

const router = Router();

router.get('/stats', authenticate, getStats);

export default router;
