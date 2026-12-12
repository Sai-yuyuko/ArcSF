import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Use VITE_BASE_PATH for GitHub Pages subpath deployments (e.g. "/ArcSF/")
const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process
  ?.env;
const base = env?.VITE_BASE_PATH || './';

export default defineConfig({
  base,
  plugins: [react(), tailwindcss()],
  optimizeDeps: {
    include: ['sql.js'],
  },
});
