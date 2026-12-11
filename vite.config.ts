import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile()],
  build: {
    target: ['es2018', 'safari12', 'chrome80'],
    cssTarget: ['safari12', 'chrome80'],
  },
  server: {
    port: 5173,
    host: true,
  },
});
