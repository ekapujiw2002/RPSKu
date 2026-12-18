import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { normalizeAppBasePath } from './src/server/env';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const { viteBase } = normalizeAppBasePath(
    env.APP_BASE_PATH ||
      env.VITE_BASE_PATH ||
      process.env.APP_BASE_PATH ||
      process.env.VITE_BASE_PATH,
  );

  return {
    base: viteBase,
    plugins: [react(), tailwindcss()],
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true,
      watch: {
        ignored: ['**/data/**', '**/*.sqlite*', '**/dist-electron/**', '**/release/**'],
      },
    },
  };
});
