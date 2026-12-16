import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { createRpsApp } from './src/server/createApp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.join(__dirname, 'dist');
  const samplePdfPath = path.join(__dirname, 'rps-sample.pdf');

  const app = createRpsApp({
    distDir,
    samplePdfPath,
    serveStatic: isProd,
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`RPSKu server running at http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start RPSKu server:', err);
  process.exit(1);
});
