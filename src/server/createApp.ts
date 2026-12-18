import express, { type Express } from 'express';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  createBackupSnapshot,
  deleteRpsFromDb,
  getDb,
  getDbStats,
  getRpsByIdFromDb,
  listRpsFromDb,
  saveRpsToDb,
} from '../db/sqlite';
import { buildEvaluasiKetercapaianXlsxBuffer } from '../utils/evaluasiXlsxServer';
import { normalizeAppBasePath } from './env';
import type { RpsDocument } from '../types/rps';

export interface CreateRpsAppOptions {
  /** Path ke direktori dist/ frontend saat mode produksi / Electron */
  distDir?: string;
  /** Path eksplisit ke rps-sample.pdf */
  samplePdfPath?: string;
  /** Jika true, pasang static file serving dari distDir + SPA fallback */
  serveStatic?: boolean;
  /** Subpath aplikasi (mis. '/rpsku' atau '/' untuk root) */
  basePath?: string;
}

function detectBasePathFromDist(distDir?: string): string {
  if (!distDir) return '';
  const indexPath = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexPath)) return '';
  try {
    const html = fs.readFileSync(indexPath, 'utf-8');
    const match = /src="(\/[^"]+)\/assets\//i.exec(html);
    if (match?.[1]) {
      return normalizeAppBasePath(match[1]).expressMountPath;
    }
  } catch {
    // Abaikan jika gagal membaca index.html
  }
  return '';
}

export function createRpsApp(options: CreateRpsAppOptions = {}): Express {
  // Initialize SQLite schema and seed sample RPS if empty
  getDb();

  const app = express();
  app.use(express.json({ limit: '5mb' }));

  const router = express.Router();

  router.get('/api/health', (_req, res) => {
    try {
      const stats = getDbStats();
      return res.json({ status: 'ok', count: stats.rpsCount, database: stats });
    } catch (err) {
      console.error('Health check error:', err);
      return res.status(500).json({ status: 'error', error: 'Database SQLite bermasalah' });
    }
  });

  router.get('/api/db/info', (_req, res) => {
    try {
      return res.json(getDbStats());
    } catch (err) {
      console.error('DB info error:', err);
      return res.status(500).json({ error: 'Gagal membaca informasi database SQLite' });
    }
  });

  router.get('/api/db/backup', (_req, res) => {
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

  router.get('/api/rps', (_req, res) => {
    try {
      return res.json(listRpsFromDb());
    } catch (err) {
      console.error('Failed to list RPS:', err);
      return res.status(500).json({ error: 'Gagal mengambil daftar RPS dari SQLite' });
    }
  });

  router.get('/api/rps/:id', (req, res) => {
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

  router.post('/api/rps', (req, res) => {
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

  router.put('/api/rps/:id', (req, res) => {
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

  router.delete('/api/rps/:id', (req, res) => {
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

  router.post('/api/rps/evaluasi-xlsx', async (req, res) => {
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

  router.get('/api/rps/:id/evaluasi-xlsx', async (req, res) => {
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

  router.get('/api/sample-pdf', (_req, res) => {
    const pdfPath =
      options.samplePdfPath || path.resolve(process.cwd(), 'rps-sample.pdf');
    if (!fs.existsSync(pdfPath)) {
      return res.status(404).json({ error: 'File rps-sample.pdf tidak tersedia' });
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="rps-sample.pdf"');
    return fs.createReadStream(pdfPath).pipe(res);
  });

  router.use('/api', (_req, res) => {
    return res.status(404).json({ error: 'Endpoint API tidak ditemukan' });
  });

  if (options.serveStatic && options.distDir) {
    const distDir = options.distDir;
    router.use(express.static(distDir));
    router.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const envMountPath = normalizeAppBasePath(
    options.basePath ?? (process.env.APP_BASE_PATH || process.env.VITE_BASE_PATH),
  ).expressMountPath;
  const detectedDistMountPath = options.serveStatic ? detectBasePathFromDist(options.distDir) : '';
  const mountPath = envMountPath || detectedDistMountPath;

  if (mountPath) {
    app.use(mountPath, router);
  }
  app.use('/', router);

  return app;
}
