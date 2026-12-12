import mongoose from 'mongoose';

export function getHealth(_request, response) {
  const isDatabaseConnected = mongoose.connection.readyState === 1;

  response.status(isDatabaseConnected ? 200 : 503).json({
    status: isDatabaseConnected ? 'ok' : 'unavailable',
    database: isDatabaseConnected ? 'connected' : 'disconnected',
  });
}
