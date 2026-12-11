import { defineConfig } from 'vite';

/**
 * Static-site build: relative base so the game deploys on GitHub Pages subpaths
 * and on root domains unchanged. PWA is added in phase 6 (see plan).
 */
export default defineConfig({
  base: './',
  server: { open: true },
  build: { target: 'esnext', sourcemap: true },
});
