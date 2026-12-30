import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:' + Number(process.env.MOMENTGRID_BACKEND_PORT || 5000)
    }
  }
});
