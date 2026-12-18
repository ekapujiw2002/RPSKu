import fs from 'node:fs';
import path from 'node:path';

export interface NormalizedBasePath {
  /** Base path untuk Vite build & client BASE_URL, selalu diakhiri '/' (mis. '/' atau '/rpsku/') */
  viteBase: string;
  /** Mount path untuk Express router tanpa trailing slash ('' untuk root, atau '/rpsku') */
  expressMountPath: string;
}

/**
 * Muat variabel environment dari berkas .env (dan .env.local jika ada)
 * tanpa menimpa variabel yang sudah diset eksplisit pada process.env.
 */
export function loadEnvFile(cwd = process.cwd()): void {
  const candidates = ['.env', '.env.local'];
  for (const filename of candidates) {
    const filePath = path.join(cwd, filename);
    if (!fs.existsSync(filePath)) continue;
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;
        const eqIdx = line.indexOf('=');
        if (eqIdx <= 0) continue;
        const key = line.slice(0, eqIdx).trim();
        if (!key || process.env[key] !== undefined) continue;
        let val = line.slice(eqIdx + 1).trim();
        if (
          (val.startsWith('"') && val.endsWith('"') && val.length >= 2) ||
          (val.startsWith("'") && val.endsWith("'") && val.length >= 2)
        ) {
          val = val.slice(1, -1);
        }
        process.env[key] = val;
      }
    } catch {
      // Abaikan jika berkas env tidak dapat dibaca
    }
  }
}

/**
 * Menormalkan APP_BASE_PATH / VITE_BASE_PATH dari nilai seperti:
 * - '' atau '/' -> { viteBase: '/', expressMountPath: '' }
 * - 'rpsku', '/rpsku', '/rpsku/' -> { viteBase: '/rpsku/', expressMountPath: '/rpsku' }
 * - 'https://sw.mdp.net.id/rpsku' -> { viteBase: '/rpsku/', expressMountPath: '/rpsku' }
 */
export function normalizeAppBasePath(raw?: string): NormalizedBasePath {
  const trimmed = (raw || '').trim();
  if (!trimmed || trimmed === '/') {
    return { viteBase: '/', expressMountPath: '' };
  }

  let pathname = trimmed;
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      pathname = new URL(trimmed).pathname;
    } catch {
      pathname = trimmed;
    }
  }

  const collapsed = pathname.replace(/\/+/g, '/').replace(/^\/+|\/+$/g, '');
  if (!collapsed) {
    return { viteBase: '/', expressMountPath: '' };
  }

  return {
    viteBase: `/${collapsed}/`,
    expressMountPath: `/${collapsed}`,
  };
}
