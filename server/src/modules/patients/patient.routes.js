import { Router } from 'express';
import { register } from './patient.controller.js';
import { validateRegistration } from './patient.validation.js';

const router = Router();

router.post('/register', validateRegistration, register);

export default router;
