import dotenv from 'dotenv';
import app from './app.js';
import { getAuthConfig } from './config/auth.js';
import connectDatabase from './config/database.js';
import { getAverageConsultationMinutes } from './config/queue.js';

dotenv.config();

const port = Number(process.env.PORT) || 5000;

async function startServer() {
  getAuthConfig();
  getAverageConsultationMinutes();
  await connectDatabase();

  app.listen(port, () => {
    console.log(`QueueWise API listening on port ${port}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start QueueWise API:', error.message);
  process.exitCode = 1;
});
