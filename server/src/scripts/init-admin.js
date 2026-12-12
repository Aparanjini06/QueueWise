import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { initializeAdmin } from '../modules/auth/admin-bootstrap.js';

async function main() {
  dotenv.config();

  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required to initialize the admin.');
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI);
  } catch {
    throw new Error(
      'Could not connect to MongoDB. Verify MONGODB_URI and database availability.',
    );
  }
  try {
    const result = await initializeAdmin();
    console.log(
      result.created ? 'Initial admin created.' : 'Admin already initialized.',
    );
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error('Admin initialization failed:', error.message);
  process.exitCode = 1;
});
