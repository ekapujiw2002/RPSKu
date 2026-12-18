import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  ClipboardCheck,
  Download,
  Eye,
  FileCheck2,
  FileCode2,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Layers,
  ListChecks,
  Save,
} from 'lucide-react';
import type { RpsDocument } from '../types/rps';
import { downloadRpsDocx } from '../utils/exportDocx';
import { downloadEvaluasiXlsx } from '../utils/exportEvaluasiXlsx';
import { downloadRpsMarkdown } from '../utils/exportMarkdown';
import { IdentitasCpSection } from './editor/IdentitasCpSection';
import { PengampuPustakaSection } from './editor/PengampuPustakaSection';
import { TabelKuliahSapSection } from './editor/TabelKuliahSapSection';
import { TugasRubrikPengesahanSection } from './editor/TugasRubrikPengesahanSection';
import { useConfirm } from './ConfirmDialogProvider';

export type EditorSectionKey =
  | 'identitas'
  | 'pengampu'
  | 'tabel-kuliah'
  | 'sap'
  | 'tugas'
  | 'rubrik'
  | 'pengesahan';

interface RpsEditorProps {
  doc: RpsDocument;
  saveState: 'saved' | 'saving' | 'unsaved';
  onChange: (next: RpsDocument) => void;
  onSaveNow: () => void;
  onBackToLibrary: () => void;
  onOpenPreview: () => void;
  onOpenEvaluasi: () => void;
}

const SECTIONS: {
  key: EditorSectionKey;
  label: string;
  sublabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: 'identitas', label: 'A–B. Identitas & CP', sublabel: 'Kop, MK, CPL, CPMK', icon: GraduationCap },
  { key: 'pengampu', label: 'C–G. Pengampu & Aturan', sublabel: 'Dosen, Pustaka, Penilaian', icon: BookOpen },
  { key: 'tabel-kuliah', label: 'H. Tabel Kuliah', sublabel: 'Jadwal 30 Pertemuan', icon: CalendarDays },
  { key: 'sap', label: 'I. Satuan Acara (SAP)', sublabel: 'Rincian Luring/Daring', icon: Layers },
  { key: 'tugas', label: 'Rencana Tugas & Kuis', sublabel: 'Pemetaan & Soal', icon: ListChecks },
  { key: 'rubrik', label: 'Rubrik Penilaian', sublabel: 'Tabel R1 – R8', icon: ClipboardCheck },
  { key: 'pengesahan', label: 'Pengesahan & Revisi', sublabel: 'Tanda Tangan & Riwayat', icon: FileCheck2 },
];

export function RpsEditor({
  doc,
  saveState,
  onChange,
  onSaveNow,
  onBackToLibrary,
  onOpenPreview,
  onOpenEvaluasi,
}: RpsEditorProps) {
  const confirm = useConfirm();
  const [activeSection, setActiveSection] = useState<EditorSectionKey>('identitas');
  const [exportOpen, setExportOpen] = useState(false);
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const [isExportingXlsx, setIsExportingXlsx] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const totalPenilaian = doc.penilaian.reduce((s, p) => s + (Number(p.bobot) || 0), 0);
  const totalSap = doc.sapGroups.reduce(
    (s, g) => s + g.pertemuan.reduce((acc, p) => acc + (Number(p.bobotPenilaian) || 0), 0),
    0,
  );

  const handleDownloadJson = async () => {
    setExportOpen(false);
    const ok = await confirm({
      operation: 'read',
      title: 'Ekspor Cadangan JSON?',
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

  const handleDownloadMarkdown = async () => {
    setExportOpen(false);
    const ok = await confirm({
      operation: 'read',
      title: 'Simpan Dokumen Markdown (.md)?',
      message: `Baca dan unduh berkas Markdown (.md) untuk "${doc.identitas.namaMataKuliah}"?`,
      confirmLabel: 'Ya, Unduh Markdown',
    });
    if (!ok) return;
    downloadRpsMarkdown(doc);
  };

  const handleDownloadDocx = async () => {
    setExportOpen(false);
    const ok = await confirm({
      operation: 'read',
      title: 'Simpan Dokumen Word (.docx)?',
      message: `Baca dan susun dokumen Microsoft Word (.docx) untuk "${doc.identitas.namaMataKuliah}"?`,
      confirmLabel: 'Ya, Unduh DOCX',
    });
    if (!ok) return;

    setIsExportingDocx(true);
    try {
      await downloadRpsDocx(doc);
    } finally {
      setIsExportingDocx(false);
    }
  };

  const handleDownloadEvaluasiXlsx = async () => {
    setExportOpen(false);
    const ok = await confirm({
      operation: 'read',
      title: 'Ekspor Evaluasi Ketercapaian (.xlsx)?',
      message: `Baca dan buat file Excel evaluasi ketercapaian CPL (.xlsx) untuk "${doc.identitas.namaMataKuliah}"?`,
      confirmLabel: 'Ya, Unduh XLSX',
    });
    if (!ok) return;

    setIsExportingXlsx(true);
    try {
      await downloadEvaluasiXlsx(doc);
    } finally {
      setIsExportingXlsx(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-6 py-6">
      {/* Workspace Breadcrumb & Action Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBackToLibrary}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Daftar RPS
          </button>
          <span className="text-slate-300">/</span>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-code text-xs font-semibold text-red-800">
              {doc.identitas.kodeMataKuliah || 'MK'}
            </span>
            <h1 className="font-display text-base font-semibold text-slate-900">
              {doc.identitas.namaMataKuliah || 'Mata Kuliah Tanpa Judul'}
            </h1>
            <span className="text-xs text-slate-500">
              · {doc.identitas.bobotMataKuliah} · Semester {doc.identitas.semester}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <span className="text-xs text-slate-500 mr-1">
            {saveState === 'saving' && 'Menyimpan perubahan...'}
            {saveState === 'unsaved' && 'Perubahan belum tersimpan'}
            {saveState === 'saved' && (
              <span className="inline-flex items-center gap-1 text-emerald-700">
                <Check className="h-3.5 w-3.5" />
                Tersimpan
              </span>
            )}
          </span>

          <button
            type="button"
            onClick={onSaveNow}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Save className="h-3.5 w-3.5" />
            Simpan
          </button>

          <div ref={exportMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setExportOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Simpan / Ekspor
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>

            {exportOpen && (
              <div className="absolute right-0 mt-1.5 w-60 rounded-lg border border-slate-200 bg-white py-1 shadow-md z-40">
                <button
                  type="button"
                  disabled={isExportingDocx}
                  onClick={() => void handleDownloadDocx()}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  <FileText className="h-3.5 w-3.5 text-slate-500" />
                  <span>{isExportingDocx ? 'Menyiapkan DOCX...' : 'Simpan Word (.docx)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleDownloadMarkdown()}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-50"
                >
                  <FileCode2 className="h-3.5 w-3.5 text-slate-500" />
                  <span>Simpan Markdown (.md)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExportOpen(false);
                    onOpenEvaluasi();
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-50"
                >
                  <BarChart3 className="h-3.5 w-3.5 text-slate-500" />
                  <span>Pratinjau Evaluasi CPL</span>
                </button>
                <button
                  type="button"
                  disabled={isExportingXlsx}
                  onClick={() => void handleDownloadEvaluasiXlsx()}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-slate-500" />
                  <span>{isExportingXlsx ? 'Menyiapkan XLSX...' : 'Evaluasi Ketercapaian (.xlsx)'}</span>
                </button>
                <div className="my-1 border-t border-slate-100" />
                <button
                  type="button"
                  onClick={() => void handleDownloadJson()}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5 text-slate-500" />
                  <span>Ekspor Cadangan (.json)</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenPreview}
            className="inline-flex items-center gap-1.5 rounded-md bg-red-800 px-3.5 py-2 text-xs font-medium text-white hover:bg-red-900 whitespace-nowrap shrink-0"
          >
            <Eye className="h-3.5 w-3.5" />
            Pratinjau Dokumen
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        {/* Left Sidebar 260px */}
        <aside className="w-full shrink-0 lg:w-[260px] lg:sticky lg:top-6 space-y-6">
          <nav aria-label="Bagian Dokumen RPS" className="space-y-1">
            {SECTIONS.map((sec) => {
              const Icon = sec.icon;
              const isActive = activeSection === sec.key;
              return (
                <button
                  key={sec.key}
                  type="button"
                  onClick={() => setActiveSection(sec.key)}
                  className={`flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                    isActive
                      ? 'bg-red-50 text-red-900 font-medium'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      isActive ? 'text-red-800' : 'text-slate-400'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">{sec.label}</div>
                    <div className="text-[11px] text-slate-500 truncate">{sec.sublabel}</div>
                  </div>
                </button>
              );
            })}
          </nav>

          {/* Summary Metrics (unboxed hairline separation) */}
          <div className="border-t border-slate-200 pt-4 space-y-2.5 px-1 text-xs">
            <div className="font-semibold text-slate-700">Ringkasan Kelengkapan</div>
            <div className="flex items-center justify-between text-slate-600">
              <span>CPL / CPMK / Sub</span>
              <span className="font-mono-code font-medium text-slate-900">
                {doc.cplList.length} / {doc.cpmkList.length} / {doc.subCpmkList.length}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>Baris Tabel Kuliah</span>
              <span className="font-mono-code font-medium text-slate-900">
                {doc.tabelKuliah.length}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>Bobot Penilaian (E)</span>
              <span
                className={`font-mono-code font-semibold ${
                  totalPenilaian === 100 ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {totalPenilaian}%
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>Bobot SAP (I)</span>
              <span
                className={`font-mono-code font-semibold ${
                  totalSap === 100 ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {totalSap}%
              </span>
            </div>
          </div>
        </aside>

        {/* Editor Canvas */}
        <main className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white p-6 md:p-8">
          {activeSection === 'identitas' && (
            <IdentitasCpSection doc={doc} onChange={onChange} />
          )}
          {activeSection === 'pengampu' && (
            <PengampuPustakaSection doc={doc} onChange={onChange} />
          )}
          {activeSection === 'tabel-kuliah' && (
            <TabelKuliahSapSection doc={doc} mode="tabel-kuliah" onChange={onChange} />
          )}
          {activeSection === 'sap' && (
            <TabelKuliahSapSection doc={doc} mode="sap" onChange={onChange} />
          )}
          {activeSection === 'tugas' && (
            <TugasRubrikPengesahanSection doc={doc} mode="tugas" onChange={onChange} />
          )}
          {activeSection === 'rubrik' && (
            <TugasRubrikPengesahanSection doc={doc} mode="rubrik" onChange={onChange} />
          )}
          {activeSection === 'pengesahan' && (
            <TugasRubrikPengesahanSection doc={doc} mode="pengesahan" onChange={onChange} />
          )}
        </main>
      </div>
    </div>
  );
}
