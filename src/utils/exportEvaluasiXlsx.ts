import type { RpsDocument } from '../types/rps';
import { apiUrl } from './basePath';

export async function downloadEvaluasiXlsx(doc: RpsDocument): Promise<void> {
  const res = await fetch(apiUrl('/api/rps/evaluasi-xlsx'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(doc),
  });

  if (!res.ok) {
    throw new Error('Gagal menghasilkan berkas evaluasi ketercapaian (.xlsx)');
  }

  const blob = await res.blob();
  const slug = (doc.identitas.kodeMataKuliah || 'rps').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `evaluasi-ketercapaian-${slug}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}
