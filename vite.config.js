import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  server: {
    host: '127.0.0.1',
    port: 3001,
    proxy: {
      '/api': 'http://127.0.0.1:4000',
    },
  },
  plugins: [react()],
});
