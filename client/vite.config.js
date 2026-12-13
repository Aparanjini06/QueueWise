import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [react()],
  // The API sends no CORS headers, so /api is proxied (dev and preview).
  server: { proxy: { '/api': 'http://localhost:5000' } },
});
