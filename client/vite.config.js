import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: process.env.GITHUB_PAGES === 'true' ? '/Curiosity-driven-Learning-Ecosystem/' : '/',
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(root, 'src')
    }
  },
  server: {
    proxy: {
      '/api': 'http://localhost:3001'
    }
  }
});
