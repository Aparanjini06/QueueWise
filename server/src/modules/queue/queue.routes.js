import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import {
  callNext,
  complete,
  getStatus,
  getToday,
  skip,
} from './queue.controller.js';
import {
  validateTicketId,
  validateTrackingId,
} from './queue.validation.js';

const router = Router();

router.get('/status/:trackingId', validateTrackingId, getStatus);
router.get('/today', authenticate, getToday);
router.post('/call-next', authenticate, callNext);
router.patch('/:id/complete', authenticate, validateTicketId, complete);
router.patch('/:id/skip', authenticate, validateTicketId, skip);

export default router;
