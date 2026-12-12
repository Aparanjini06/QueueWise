import dotenv from 'dotenv';
import app from './app.js';
import connectDatabase from './config/database.js';

dotenv.config();

const port = Number(process.env.PORT) || 5000;

async function startServer() {
  await connectDatabase();

  app.listen(port, () => {
    console.log(`QueueWise API listening on port ${port}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start QueueWise API:', error.message);
  process.exitCode = 1;
});
