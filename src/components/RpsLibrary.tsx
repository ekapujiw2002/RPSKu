import { useRef, useState } from 'react';
import { BarChart3, Copy, Database, Download, Eye, FileCode2, FileSpreadsheet, FileText, Pencil, Plus, RefreshCw, Search, Trash2, Upload } from 'lucide-react';
import type { RpsDocument } from '../types/rps';
import { apiUrl } from '../utils/basePath';
import { downloadRpsDocx } from '../utils/exportDocx';
import { downloadEvaluasiXlsx } from '../utils/exportEvaluasiXlsx';
import { downloadRpsMarkdown } from '../utils/exportMarkdown';
import { useConfirm } from './ConfirmDialogProvider';

interface RpsLibraryProps {
  documents: RpsDocument[];
  isLoading: boolean;
  onSelectEdit: (id: string) => void;
  onSelectPreview: (id: string) => void;
  onSelectEvaluasi: (id: string) => void;
  onCreateBlank: () => void;
  onDuplicate: (doc: RpsDocument) => void;
  onDelete: (id: string) => void;
  onImportJson: (doc: RpsDocument) => void;
  onRefresh: () => void;
}

export function RpsLibrary({
  documents,
  isLoading,
  onSelectEdit,
  onSelectPreview,
  onSelectEvaluasi,
  onCreateBlank,
  onDuplicate,
  onDelete,
  onImportJson,
  onRefresh,
}: RpsLibraryProps) {
  const confirm = useConfirm();
  const [query, setQuery] = useState('');
  const [sifatFilter, setSifatFilter] = useState<string>('all');
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filtered = documents.filter((d) => {
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      d.identitas.namaMataKuliah.toLowerCase().includes(q) ||
      d.identitas.kodeMataKuliah.toLowerCase().includes(q) ||
      d.identitas.programStudi.toLowerCase().includes(q) ||
      d.dosenPengampu.koordinator.toLowerCase().includes(q);
    const matchesSifat =
      sifatFilter === 'all' || d.identitas.sifatPengambilan === sifatFilter;
    return matchesQuery && matchesSifat;
  });

  const handleOpenSamplePdf = async () => {
    const ok = await confirm({
      operation: 'read',
      title: 'Buka PDF Contoh Asli?',
      message: 'Baca dan buka dokumen contoh rps-sample.pdf di tab baru sebagai referensi format?',
      confirmLabel: 'Ya, Buka PDF',
    });
    if (!ok) return;
    const a = document.createElement('a');
    a.href = apiUrl('/api/sample-pdf');
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.click();
  };

  const handleDownloadSqliteBackup = async () => {
    const ok = await confirm({
      operation: 'read',
      title: 'Unduh Backup Database SQLite?',
      message: 'Baca dan unduh salinan berkas database SQLite (rpsku-backup.sqlite)?',
      confirmLabel: 'Ya, Unduh SQLite',
    });
    if (!ok) return;
    const a = document.createElement('a');
    a.href = apiUrl('/api/db/backup');
    a.download = 'rpsku-backup.sqlite';
    a.click();
  };

  const handleExportJson = async (doc: RpsDocument) => {
    const ok = await confirm({
      operation: 'read',
      title: 'Ekspor RPS ke JSON?',
      message: `Baca dan unduh berkas cadangan JSON untuk "${doc.identitas.namaMataKuliah}"?`,
      confirmLabel: 'Ya, Unduh JSON',
    });
    if (!ok) return;
    const blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = (doc.identitas.kodeMataKuliah || 'rps').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.download = `rps-${slug}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportDocx = async (doc: RpsDocument) => {
    const ok = await confirm({
      operation: 'read',
      title: 'Ekspor RPS ke Word (.docx)?',
      message: `Baca dan susun dokumen Word (.docx) untuk "${doc.identitas.namaMataKuliah}"?`,
      confirmLabel: 'Ya, Unduh DOCX',
    });
    if (!ok) return;
    await downloadRpsDocx(doc);
  };

  const handleExportMarkdown = async (doc: RpsDocument) => {
    const ok = await confirm({
      operation: 'read',
      title: 'Ekspor RPS ke Markdown (.md)?',
      message: `Baca dan unduh berkas Markdown (.md) untuk "${doc.identitas.namaMataKuliah}"?`,
      confirmLabel: 'Ya, Unduh Markdown',
    });
    if (!ok) return;
    downloadRpsMarkdown(doc);
  };

  const handleExportXlsx = async (doc: RpsDocument) => {
    const ok = await confirm({
      operation: 'read',
      title: 'Ekspor Evaluasi Ketercapaian (.xlsx)?',
      message: `Baca dan buat file Excel evaluasi ketercapaian CPL (.xlsx) untuk "${doc.identitas.namaMataKuliah}"?`,
      confirmLabel: 'Ya, Unduh XLSX',
    });
    if (!ok) return;
    await downloadEvaluasiXlsx(doc);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as RpsDocument;
      if (!parsed.identitas?.namaMataKuliah) {
        setImportError('Format berkas JSON RPS tidak valid.');
        return;
      }
      onImportJson({
        ...parsed,
        id: `rps-${Date.now()}`,
        updatedAt: new Date().toISOString(),
      });
    } catch {
      setImportError('Gagal membaca berkas JSON. Pastikan format berkas valid.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-8 space-y-8">
      {/* Header Section */}
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-slate-200 pb-6">
        <div className="space-y-2 max-w-2xl">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900">
            Daftar Rencana Pembelajaran Semester
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Susun, kelola, dan cetak dokumen RPS mata kuliah lengkap beserta pemetaan CPL-CPMK,
            Satuan Acara Pengajaran (SAP), rencana tugas, serta rubrik penilaian.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            title="Muat ulang daftar RPS dari database"
            className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <RefreshCw className="h-4 w-4 text-slate-500" />
            Muat Ulang
          </button>

          <button
            type="button"
            onClick={() => void handleOpenSamplePdf()}
            className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <FileText className="h-4 w-4 text-slate-500" />
            Lihat PDF Contoh Asli
          </button>

          <button
            type="button"
            onClick={() => void handleDownloadSqliteBackup()}
            className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Database className="h-4 w-4 text-slate-500" />
            Unduh SQLite
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Upload className="h-4 w-4 text-slate-500" />
            Impor JSON
          </button>

          <button
            type="button"
            onClick={onCreateBlank}
            className="inline-flex items-center gap-2 rounded-md bg-red-800 px-4 py-2 text-xs font-medium text-white hover:bg-red-900 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Buat RPS Baru
          </button>
        </div>
      </div>

      {importError && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {importError}
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari mata kuliah, kode MK, prodi, atau dosen..."
            className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/15"
          />
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(
            [
              ['all', 'Semua'],
              ['Wajib', 'Wajib'],
              ['Wajib Terbatas', 'Wajib Terbatas'],
              ['Pilihan', 'Pilihan'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setSifatFilter(val)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                sifatFilter === val
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Data Table */}
      {isLoading ? (
        <div className="rounded-lg border border-slate-200 bg-white divide-y divide-slate-200">
          {[1, 2, 3].map((n) => (
            <div key={n} className="flex items-center justify-between px-4 py-4 animate-pulse">
              <div className="space-y-2">
                <div className="h-4 w-48 rounded bg-slate-200" />
                <div className="h-3 w-72 rounded bg-slate-100" />
              </div>
              <div className="h-8 w-36 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white px-6 py-12 text-center space-y-3">
          <FileSpreadsheet className="mx-auto h-8 w-8 text-slate-400" />
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-900">
              Tidak ada dokumen RPS yang sesuai
            </p>
            <p className="text-xs text-slate-500">
              Ubah kata kunci pencarian Anda atau buat dokumen RPS baru.
            </p>
          </div>
          <button
            type="button"
            onClick={onCreateBlank}
            className="inline-flex items-center gap-1.5 rounded-md bg-red-800 px-4 py-2 text-xs font-medium text-white hover:bg-red-900"
          >
            <Plus className="h-4 w-4" />
            Buat RPS Baru
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-4 py-3 w-28">Kode MK</th>
                <th className="px-4 py-3">Mata Kuliah &amp; Program Studi</th>
                <th className="px-4 py-3 w-28">Bobot</th>
                <th className="px-4 py-3 w-24 text-right">Semester</th>
                <th className="px-4 py-3 w-32 text-right">Pertemuan</th>
                <th className="px-4 py-3 w-56 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.map((doc) => {
                const totalBobotPenilaian = doc.penilaian.reduce(
                  (s, p) => s + (Number(p.bobot) || 0),
                  0,
                );
                return (
                  <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3.5 font-mono-code text-xs font-semibold text-slate-800 align-top">
                      {doc.identitas.kodeMataKuliah || '-'}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <button
                        type="button"
                        onClick={() => onSelectEdit(doc.id)}
                        className="text-left font-medium text-slate-900 hover:text-red-800"
                      >
                        {doc.identitas.namaMataKuliah}
                      </button>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>{doc.identitas.programStudi || 'Program Studi belum diisi'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{doc.identitas.sifatPengambilan}</span>
                        <span aria-hidden="true">·</span>
                        <span>Koordinator: {doc.dosenPengampu.koordinator || '-'}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-mono-code ${
                            totalBobotPenilaian === 100 ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          Penilaian {totalBobotPenilaian}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono-code text-xs text-slate-700 align-top">
                      {doc.identitas.bobotMataKuliah}
                    </td>
                    <td className="px-4 py-3.5 font-mono-code text-xs text-slate-700 text-right align-top">
                      {doc.identitas.semester}
                    </td>
                    <td className="px-4 py-3.5 font-mono-code text-xs text-slate-700 text-right align-top">
                      {doc.tabelKuliah.length} sesi
                    </td>
                    <td className="px-4 py-3.5 text-right align-top">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onSelectEdit(doc.id)}
                          title="Sunting RPS"
                          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Sunting
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectPreview(doc.id)}
                          title="Pratinjau & Cetak"
                          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Cetak
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectEvaluasi(doc.id)}
                          title="Pratinjau Evaluasi Ketercapaian"
                          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
                        >
                          <BarChart3 className="h-3.5 w-3.5" />
                          Evaluasi
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicate(doc)}
                          title="Duplikasi RPS"
                          aria-label="Duplikasi RPS"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleExportDocx(doc)}
                          title="Simpan DOCX (.docx)"
                          aria-label="Simpan DOCX"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <FileText className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleExportMarkdown(doc)}
                          title="Simpan Markdown (.md)"
                          aria-label="Simpan Markdown"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <FileCode2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleExportXlsx(doc)}
                          title="Ekspor Evaluasi Ketercapaian (.xlsx)"
                          aria-label="Ekspor Evaluasi Ketercapaian XLSX"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <FileSpreadsheet className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleExportJson(doc)}
                          title="Unduh JSON"
                          aria-label="Unduh JSON"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                        {documents.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDelete(doc.id)}
                            title="Hapus RPS"
                            aria-label="Hapus RPS"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
