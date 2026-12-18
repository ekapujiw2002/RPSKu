import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { loadEnvFile, normalizeAppBasePath } from './src/server/env';
import { createRpsApp } from './src/server/createApp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  loadEnvFile(process.cwd());

  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.join(__dirname, 'dist');
  const samplePdfPath = path.join(__dirname, 'rps-sample.pdf');
  const { expressMountPath, viteBase } = normalizeAppBasePath(
    process.env.APP_BASE_PATH || process.env.VITE_BASE_PATH,
  );

  const app = createRpsApp({
    distDir,
    samplePdfPath,
    serveStatic: isProd,
    basePath: expressMountPath,
  });

  if (!isProd) {
    if (expressMountPath) {
      app.get('/', (_req, res) => res.redirect(302, viteBase));
    }
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`RPSKu server running at http://0.0.0.0:${port}${viteBase}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start RPSKu server:', err);
  process.exit(1);
});
