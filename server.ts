import express from 'express';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import {
  createBackupSnapshot,
  deleteRpsFromDb,
  getDb,
  getDbStats,
  getRpsByIdFromDb,
  listRpsFromDb,
  saveRpsToDb,
} from './src/db/sqlite';
import { buildEvaluasiKetercapaianXlsxBuffer } from './src/utils/evaluasiXlsxServer';
import type { RpsDocument } from './src/types/rps';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  // Initialize SQLite schema and seed sample RPS if empty
  getDb();

  const app = express();
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req, res) => {
    try {
      const stats = getDbStats();
      return res.json({ status: 'ok', count: stats.rpsCount, database: stats });
    } catch (err) {
      console.error('Health check error:', err);
      return res.status(500).json({ status: 'error', error: 'Database SQLite bermasalah' });
    }
  });

  app.get('/api/db/info', (_req, res) => {
    try {
      return res.json(getDbStats());
    } catch (err) {
      console.error('DB info error:', err);
      return res.status(500).json({ error: 'Gagal membaca informasi database SQLite' });
    }
  });

  app.get('/api/db/backup', (_req, res) => {
    const tmpFile = path.join(os.tmpdir(), `rpsku-backup-${Date.now()}.sqlite`);
    try {
      createBackupSnapshot(tmpFile);
      res.setHeader('Content-Type', 'application/x-sqlite3');
      res.setHeader('Content-Disposition', 'attachment; filename="rpsku-backup.sqlite"');
      const stream = fs.createReadStream(tmpFile);
      stream.on('close', () => {
        if (fs.existsSync(tmpFile)) {
          fs.unlink(tmpFile, () => {});
        }
      });
      stream.on('error', () => {
        if (fs.existsSync(tmpFile)) {
          fs.unlink(tmpFile, () => {});
        }
      });
      return stream.pipe(res);
    } catch (err) {
      if (fs.existsSync(tmpFile)) {
        fs.unlinkSync(tmpFile);
      }
      console.error('DB backup error:', err);
      return res.status(500).json({ error: 'Gagal membuat cadangan database SQLite' });
    }
  });

  app.get('/api/rps', (_req, res) => {
    try {
      return res.json(listRpsFromDb());
    } catch (err) {
      console.error('Failed to list RPS:', err);
      return res.status(500).json({ error: 'Gagal mengambil daftar RPS dari SQLite' });
    }
  });

  app.get('/api/rps/:id', (req, res) => {
    try {
      const item = getRpsByIdFromDb(req.params.id);
      if (!item) {
        return res.status(404).json({ error: 'Dokumen RPS tidak ditemukan' });
      }
      return res.json(item);
    } catch (err) {
      console.error('Failed to get RPS:', err);
      return res.status(500).json({ error: 'Gagal mengambil dokumen RPS dari SQLite' });
    }
  });

  app.post('/api/rps', (req, res) => {
    const body = req.body as RpsDocument | undefined;
    if (!body || !body.identitas?.namaMataKuliah) {
      return res.status(400).json({ error: 'Data RPS tidak lengkap: nama mata kuliah wajib diisi' });
    }
    try {
      const id = body.id && typeof body.id === 'string' ? body.id : `rps-${Date.now()}`;
      const doc: RpsDocument = {
        ...body,
        id,
        updatedAt: new Date().toISOString(),
      };
      const saved = saveRpsToDb(doc);
      return res.status(201).json(saved);
    } catch (err) {
      console.error('Failed to create RPS:', err);
      return res.status(500).json({ error: 'Gagal menyimpan dokumen RPS ke SQLite' });
    }
  });

  app.put('/api/rps/:id', (req, res) => {
    const body = req.body as RpsDocument | undefined;
    if (!body || !body.identitas) {
      return res.status(400).json({ error: 'Payload RPS tidak valid' });
    }
    try {
      const doc: RpsDocument = {
        ...body,
        id: req.params.id,
        updatedAt: new Date().toISOString(),
      };
      const saved = saveRpsToDb(doc);
      return res.json(saved);
    } catch (err) {
      console.error('Failed to update RPS:', err);
      return res.status(500).json({ error: 'Gagal memperbarui dokumen RPS di SQLite' });
    }
  });

  app.delete('/api/rps/:id', (req, res) => {
    try {
      const existed = deleteRpsFromDb(req.params.id);
      if (!existed) {
        return res.status(404).json({ error: 'Dokumen RPS tidak ditemukan' });
      }
      return res.json({ deleted: true, id: req.params.id });
    } catch (err) {
      console.error('Failed to delete RPS:', err);
      return res.status(500).json({ error: 'Gagal menghapus dokumen RPS dari SQLite' });
    }
  });

  app.post('/api/rps/evaluasi-xlsx', async (req, res) => {
    const body = req.body as RpsDocument | undefined;
    if (!body || !body.identitas) {
      return res.status(400).json({ error: 'Payload RPS tidak valid' });
    }
    try {
      const buf = await buildEvaluasiKetercapaianXlsxBuffer(body);
      const slug = (body.identitas.kodeMataKuliah || 'rps')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-');
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="evaluasi-ketercapaian-${slug}.xlsx"`,
      );
      return res.send(buf);
    } catch (err) {
      console.error('Failed to generate evaluasi xlsx:', err);
      return res.status(500).json({ error: 'Gagal membuat file evaluasi ketercapaian XLSX' });
    }
  });

  app.get('/api/rps/:id/evaluasi-xlsx', async (req, res) => {
    try {
      const doc = getRpsByIdFromDb(req.params.id);
      if (!doc) {
        return res.status(404).json({ error: 'Dokumen RPS tidak ditemukan' });
      }
      const buf = await buildEvaluasiKetercapaianXlsxBuffer(doc);
      const slug = (doc.identitas.kodeMataKuliah || 'rps')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-');
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="evaluasi-ketercapaian-${slug}.xlsx"`,
      );
      return res.send(buf);
    } catch (err) {
      console.error('Failed to generate evaluasi xlsx by id:', err);
      return res.status(500).json({ error: 'Gagal membuat file evaluasi ketercapaian XLSX' });
    }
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
