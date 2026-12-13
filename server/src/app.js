import express from 'express';
import authRoutes from './modules/auth/auth.routes.js';
import dashboardRoutes from './modules/dashboard/dashboard.routes.js';
import healthRoutes from './modules/health/health.routes.js';
import patientRoutes from './modules/patients/patient.routes.js';
import queueRoutes from './modules/queue/queue.routes.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';

const app = express();

app.use(express.json({ limit: '16kb' }));
app.use('/api/v1/health', healthRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/patients', patientRoutes);
app.use('/api/v1/queue', queueRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
