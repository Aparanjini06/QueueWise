import mongoose from 'mongoose';

async function connectDatabase() {
  const { MONGODB_URI: uri } = process.env;

  if (!uri) {
    throw new Error('MONGODB_URI is required to start the API.');
  }

  await mongoose.connect(uri);
  console.log('Connected to MongoDB');
}

export default connectDatabase;
