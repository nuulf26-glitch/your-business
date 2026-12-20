import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
export default defineConfig({
  root: path.resolve('tests/design-qa'), base: '/qa-design/', publicDir: false,
  plugins: [react()],
  build: { outDir: path.resolve('dist/qa-design'), emptyOutDir: true }
});
