import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// The kit reads ../tokens.css (the scales shared with the landing page), so the dev server may serve one folder up.
// base './' and the hash router let the build open from any folder of a static server.
export default defineConfig({
  base: './',
  plugins: [react()],
  // Fixed address for the dev server; a Cloudflare quick tunnel (*.trycloudflare.com) may front it.
  server: { host: '127.0.0.1', port: 5173, strictPort: true, allowedHosts: ['.trycloudflare.com'], fs: { allow: ['..'] } },
  build: { outDir: 'dist', chunkSizeWarningLimit: 2000 },
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
  },
});
