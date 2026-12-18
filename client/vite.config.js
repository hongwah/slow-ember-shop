import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // During development, requests to /api are passed on to the Express server.
    // The browser only talks to localhost:5173, so there is no CORS problem.
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
