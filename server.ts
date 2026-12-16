import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import { SAMPLE_RPS_SISTEM_DIGITAL } from './src/data/sampleRps';
import type { RpsDocument } from './src/types/rps';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rpsStore = new Map<string, RpsDocument>();
rpsStore.set(SAMPLE_RPS_SISTEM_DIGITAL.id, structuredClone(SAMPLE_RPS_SISTEM_DIGITAL));

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', count: rpsStore.size });
  });

  app.get('/api/rps', (_req, res) => {
    const items = Array.from(rpsStore.values()).sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    );
    res.json(items);
  });

  app.get('/api/rps/:id', (req, res) => {
    const item = rpsStore.get(req.params.id);
    if (!item) {
      return res.status(404).json({ error: 'Dokumen RPS tidak ditemukan' });
    }
    return res.json(item);
  });

  app.post('/api/rps', (req, res) => {
    const body = req.body as RpsDocument | undefined;
    if (!body || !body.identitas?.namaMataKuliah) {
      return res.status(400).json({ error: 'Data RPS tidak lengkap: nama mata kuliah wajib diisi' });
    }
    const id = body.id && typeof body.id === 'string' ? body.id : `rps-${Date.now()}`;
    const doc: RpsDocument = {
      ...body,
      id,
      updatedAt: new Date().toISOString(),
    };
    rpsStore.set(id, doc);
    return res.status(201).json(doc);
  });

  app.put('/api/rps/:id', (req, res) => {
    const body = req.body as RpsDocument | undefined;
    if (!body || !body.identitas) {
      return res.status(400).json({ error: 'Payload RPS tidak valid' });
    }
    const id = req.params.id;
    const doc: RpsDocument = {
      ...body,
      id,
      updatedAt: new Date().toISOString(),
    };
    rpsStore.set(id, doc);
    return res.json(doc);
  });

  app.delete('/api/rps/:id', (req, res) => {
    const existed = rpsStore.delete(req.params.id);
    if (!existed) {
      return res.status(404).json({ error: 'Dokumen RPS tidak ditemukan' });
    }
    return res.json({ deleted: true, id: req.params.id });
  });

  app.get('/api/sample-pdf', (_req, res) => {
    const pdfPath = path.join(__dirname, 'rps-sample.pdf');
    if (!fs.existsSync(pdfPath)) {
      return res.status(404).json({ error: 'File rps-sample.pdf tidak tersedia' });
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="rps-sample.pdf"');
    return fs.createReadStream(pdfPath).pipe(res);
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`RPSKu server running at http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start RPSKu server:', err);
  process.exit(1);
});
