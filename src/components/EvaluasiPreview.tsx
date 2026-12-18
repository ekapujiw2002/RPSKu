import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileSpreadsheet,
  Pencil,
  Printer,
} from 'lucide-react';
import umdpLogo from '../assets/umdp-logo.png';
import type { RpsDocument } from '../types/rps';
import { buildEvaluasiSummaryData } from '../utils/evaluasiData';
import { downloadEvaluasiXlsx } from '../utils/exportEvaluasiXlsx';
import { useConfirm } from './ConfirmDialogProvider';

type EvaluasiSheetTab = 'summary' | 'instrumen' | 'bobot-sub' | 'template' | 'riwayat';

interface EvaluasiPreviewProps {
  doc: RpsDocument;
  onBackToEdit: () => void;
  onOpenDocumentPreview: () => void;
}

const SHEET_TABS: { key: EvaluasiSheetTab; label: string }[] = [
  { key: 'summary', label: 'Summary (Rekapitulasi)' },
  { key: 'instrumen', label: 'Instrumen (Tabel 4)' },
  { key: 'bobot-sub', label: 'Bobot Sub-CPMK (Tabel 5)' },
  { key: 'template', label: 'Template Instrument' },
  { key: 'riwayat', label: 'Riwayat Revisi' },
];

export function EvaluasiPreview({
  doc,
  onBackToEdit,
  onOpenDocumentPreview,
}: EvaluasiPreviewProps) {
  const confirm = useConfirm();
  const [activeTab, setActiveTab] = useState<EvaluasiSheetTab>('summary');
  const [isExportingXlsx, setIsExportingXlsx] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const data = useMemo(() => buildEvaluasiSummaryData(doc), [doc]);

  const handleExportXlsx = async () => {
    const ok = await confirm({
      operation: 'read',
      title: 'Unduh Evaluasi Ketercapaian (.xlsx)?',
      message: `Baca dan buat berkas Excel evaluasi ketercapaian CPL (.xlsx) untuk "${doc.identitas.namaMataKuliah}"?`,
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
    <div className="bg-slate-100 min-h-screen py-6 px-6 print:bg-white print:p-0">
      {/* Toolbar */}
      <div className="no-print mx-auto mb-5 max-w-[1200px] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onBackToEdit}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Kembali ke Editor
            </button>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-slate-800">
                {doc.identitas.namaMataKuliah || 'Mata Kuliah'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-code">FM-UMDP-KUR-02.04</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-code tabular-nums">
                Total Bobot {data.totalBobot}%
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onBackToEdit}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Pencil className="h-3.5 w-3.5" />
              Sunting RPS
            </button>
            <button
              type="button"
              onClick={onOpenDocumentPreview}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Printer className="h-3.5 w-3.5" />
              Pratinjau RPS
            </button>
            <button
              type="button"
              disabled={isExportingXlsx}
              onClick={() => void handleExportXlsx()}
              className="inline-flex items-center gap-1.5 rounded-md bg-red-800 px-4 py-1.5 text-xs font-medium text-white hover:bg-red-900 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              {isExportingXlsx ? 'Menyiapkan XLSX...' : 'Unduh Excel (.xlsx)'}
            </button>
          </div>
        </div>

        {/* Sheet Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Lembar Kerja Evaluasi Ketercapaian"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/80 p-1"
          >
            {SHEET_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === tab.key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-600">
            {data.totalBobot === 100 && data.totalCpl === 100 ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Total bobot penilaian dan ketercapaian CPL seimbang (100%)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-amber-700 font-medium">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                Total terpetakan: Instrumen {data.totalBobot}% · CPL {data.totalCpl}%
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Main Sheet Viewport */}
      <div
        style={{ fontFamily: 'Cambria, "Times New Roman", Times, serif' }}
        className="print-only-sheet mx-auto max-w-[1200px] rounded-lg border border-slate-200 bg-white p-8 print:border-none print:p-0"
      >
        {activeTab === 'summary' && (
          <div className="space-y-8">
            {/* Official Header FM-UMDP-KUR-02.04 */}
            <table className="w-full border-collapse border border-slate-900 text-xs">
              <tbody>
                <tr>
                  <td
                    rowSpan={3}
                    className="w-36 border border-slate-900 p-3 text-center align-middle"
                  >
                    {!logoError ? (
                      <img
                        src={umdpLogo}
                        alt={doc.institusi.nama || 'Logo Institusi'}
                        referrerPolicy="no-referrer"
                        onError={() => setLogoError(true)}
                        className="mx-auto h-16 w-auto object-contain"
                      />
                    ) : (
                      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-red-800 text-[10px] font-bold text-red-900">
                        {doc.identitas.kodeMataKuliah || 'RPS'}
                      </div>
                    )}
                  </td>
                  <td colSpan={3} className="border border-slate-900 p-2.5 align-top">
                    <div className="text-sm font-bold text-slate-900">{doc.institusi.nama}</div>
                    <div className="text-[11px] text-slate-700">{doc.institusi.alamat}</div>
                    <div className="text-[11px] text-slate-700">
                      Telp. {doc.institusi.telepon} | website: {doc.institusi.website}
                    </div>
                  </td>
                </tr>
                <tr>
                  <td className="w-40 border border-slate-900 p-2 text-center font-bold align-middle">
                    NAMA DOKUMEN
                  </td>
                  <td
                    colSpan={2}
                    className="border border-slate-900 p-2 text-center text-sm font-bold text-slate-900"
                  >
                    Penilaian dan Evaluasi Ketercapaian CPL Mahasiswa
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-900 p-2 text-center font-bold align-middle">
                    <div>KODE DOKUMEN</div>
                    <div className="font-mono-code mt-0.5 text-slate-900">FM-UMDP-KUR-02.04</div>
                  </td>
                  <td className="border border-slate-900 p-2 align-middle">
                    <div>Tanggal Berlaku : {doc.dokumen.tanggalBerlaku || '-'}</div>
                    <div>Tanggal Revisi : {doc.dokumen.tanggalRevisi || '-'}</div>
                  </td>
                  <td className="w-36 border border-slate-900 p-2 align-middle">
                    <div>Revisi : {doc.dokumen.revisi || '0'}</div>
                    <div>Halaman : 1</div>
                  </td>
                </tr>
              </tbody>
            </table>

            {/* Course Identity & Quick Sheet Jump */}
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <h2 className="mb-3 text-sm font-semibold text-slate-900">
                  Identitas Mata Kuliah
                </h2>
                <table className="w-full border-collapse text-xs">
                  <tbody className="divide-y divide-slate-100">
                    {(
                      [
                        ['Jenis Mata Kuliah', doc.identitas.jenis],
                        ['Program Studi', doc.identitas.programStudi],
                        ['Fakultas', doc.identitas.fakultas],
                        ['Nama Mata Kuliah', doc.identitas.namaMataKuliah],
                        ['Kode Mata Kuliah', doc.identitas.kodeMataKuliah],
                        ['Bobot Mata Kuliah (sks)', doc.identitas.bobotMataKuliah],
                        ['Mata Kuliah Prasyarat', doc.identitas.mataKuliahPrasyarat],
                        ['Semester', doc.identitas.semester],
                        ['Sifat Pengambilan', doc.identitas.sifatPengambilan],
                        ['Ketersediaan', doc.identitas.ketersediaan],
                        ['Pendekatan Pembelajaran', doc.identitas.pendekatanPembelajaran],
                        ['Kode Sub-CPMK Softskill', data.detectedSoftSub],
                      ] as const
                    ).map(([label, val]) => (
                      <tr key={label}>
                        <td className="w-52 py-1.5 pr-3 text-slate-600">{label}</td>
                        <td className="w-4 py-1.5 text-slate-400">:</td>
                        <td
                          className={`py-1.5 ${
                            label === 'Nama Mata Kuliah' || label === 'Kode Sub-CPMK Softskill'
                              ? 'font-semibold text-slate-900'
                              : 'text-slate-800'
                          }`}
                        >
                          {val || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="lg:col-span-5 space-y-4">
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
                  <h3 className="text-xs font-semibold text-slate-900">
                    Tautan Lembar Kerja Evaluasi
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Seluruh tabel rekapitulasi di bawah dihitung otomatis dari rincian instrumen
                    penilaian dan pemetaan Sub-CPMK mata kuliah.
                  </p>
                  <div className="space-y-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setActiveTab('instrumen')}
                      className="block text-left text-xs font-medium text-red-800 hover:underline"
                    >
                      1. Tabel instrumen penilaian capaian pembelajaran →
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('bobot-sub')}
                      className="block text-left text-xs font-medium text-red-800 hover:underline"
                    >
                      2. Tabel bobot penilaian masing-masing Sub-CPMK →
                    </button>
                  </div>
                </div>

                {/* Tabel 2. Soft Skill Kecirian MDP */}
                <div>
                  <h3 className="mb-2 text-xs font-semibold text-slate-900">
                    Tabel 2. Soft Skill Kecirian MDP
                  </h3>
                  <table className="w-full border-collapse border border-slate-300 text-xs">
                    <thead>
                      <tr className="bg-[#9CC2E5] text-slate-900">
                        <th className="border border-slate-300 px-3 py-2 text-left font-semibold">
                          Nama Aspek
                        </th>
                        <th className="w-28 border border-slate-300 px-3 py-2 text-right font-semibold">
                          Bobot (%)
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.softSkillBreakdown.map((item) => (
                        <tr key={item.aspek} className="hover:bg-slate-50">
                          <td className="border border-slate-300 px-3 py-1.5 text-slate-800">
                            {item.aspek}
                          </td>
                          <td className="border border-slate-300 px-3 py-1.5 text-right font-mono-code tabular-nums text-slate-900">
                            {item.aktual}
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-slate-50 font-semibold">
                        <td className="border border-slate-300 px-3 py-1.5 text-slate-900">
                          Total
                        </td>
                        <td className="border border-slate-300 px-3 py-1.5 text-right font-mono-code tabular-nums text-slate-900">
                          {data.totalSoftSkill}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Tabel 1 & Tabel 3 Side by Side */}
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <h3 className="mb-2 text-sm font-semibold text-slate-900">
                  Tabel 1. Kategori Penilaian
                </h3>
                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-[#9CC2E5] text-slate-900">
                      <th className="border border-slate-300 px-3 py-2 text-left font-semibold">
                        Kategori
                      </th>
                      <th className="w-24 border border-slate-300 px-3 py-2 text-right font-semibold">
                        Target (%)
                      </th>
                      <th className="w-24 border border-slate-300 px-3 py-2 text-right font-semibold">
                        Aktual (%)
                      </th>
                      <th className="border border-slate-300 px-3 py-2 text-left font-semibold">
                        Status Validasi
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.kategoriBreakdown.map((row) => (
                      <tr key={row.kategori} className="hover:bg-slate-50">
                        <td className="border border-slate-300 px-3 py-1.5 text-slate-800">
                          <div className="font-medium text-slate-900">{row.kategori}</div>
                          <div className="text-[11px] text-slate-500">{row.kelompok}</div>
                        </td>
                        <td className="border border-slate-300 px-3 py-1.5 text-right font-mono-code tabular-nums text-slate-600">
                          {row.target}
                        </td>
                        <td className="border border-slate-300 px-3 py-1.5 text-right font-mono-code tabular-nums font-medium text-slate-900">
                          {row.aktual}
                        </td>
                        <td className="border border-slate-300 px-3 py-1.5">
                          {row.sesuai ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                              Sesuai
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-red-700 font-medium">
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                              Target {row.target}%
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-slate-50 font-semibold">
                      <td className="border border-slate-300 px-3 py-2 text-slate-900">Total</td>
                      <td className="border border-slate-300 px-3 py-2 text-right font-mono-code tabular-nums text-slate-700">
                        {Object.values(data.targets).reduce((a, b) => a + b, 0)}
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-right font-mono-code tabular-nums text-slate-900">
                        {data.totalBobot}
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-slate-700">
                        {data.totalBobot === 100 ? 'Lengkap 100%' : 'Perlu penyesuaian'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="lg:col-span-6">
                <h3 className="mb-2 text-sm font-semibold text-slate-900">
                  Tabel 3. Ketercapaian CPL
                </h3>
                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-[#9CC2E5] text-slate-900">
                      <th className="w-24 border border-slate-300 px-3 py-2 text-left font-semibold">
                        CPL
                      </th>
                      <th className="border border-slate-300 px-3 py-2 text-left font-semibold">
                        Kategori &amp; Uraian Singkat
                      </th>
                      <th className="w-24 border border-slate-300 px-3 py-2 text-right font-semibold">
                        Bobot (%)
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.cplBreakdown.map((cpl) => (
                      <tr key={cpl.kode} className="hover:bg-slate-50">
                        <td className="border border-slate-300 px-3 py-1.5 font-mono-code font-semibold text-slate-900 align-top">
                          {cpl.kode}
                        </td>
                        <td className="border border-slate-300 px-3 py-1.5 text-slate-700 align-top">
                          <div className="font-medium text-slate-900">{cpl.kategori}</div>
                          <div className="text-[11px] text-slate-500 line-clamp-2">
                            {cpl.deskripsi || '-'}
                          </div>
                        </td>
                        <td className="border border-slate-300 px-3 py-1.5 text-right font-mono-code tabular-nums font-medium text-slate-900 align-top">
                          {cpl.aktual}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-slate-50 font-semibold">
                      <td colSpan={2} className="border border-slate-300 px-3 py-2 text-slate-900">
                        Total Ketercapaian CPL
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-right font-mono-code tabular-nums text-slate-900">
                        {data.totalCpl}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'instrumen' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Tabel 4. Instrumen Penilaian Capaian Pembelajaran
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pemetaan pertemuan, instrumen evaluasi, CPMK, Sub-CPMK, aspek softskill, dan CPL.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-3.5 w-3.5 border border-slate-400 bg-[#FEF2CB]" />
                  Kuis
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-3.5 w-3.5 border border-slate-400 bg-[#E2EFD9]" />
                  Softskill
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-3.5 w-3.5 border border-slate-400 bg-[#F2F2F2]" />
                  UTS / UAS
                </span>
              </div>
            </div>

            {data.flatRows.length === 0 ? (
              <div className="rounded-lg border border-slate-200 px-6 py-10 text-center space-y-2">
                <p className="text-sm font-medium text-slate-900">
                  Belum ada instrumen penilaian yang terpetakan
                </p>
                <p className="text-xs text-slate-500">
                  Lengkapi komponen penilaian atau rencana tugas pada Editor RPS untuk menampilkan
                  matriks evaluasi.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-[#9CC2E5] text-slate-900">
                      <th colSpan={4} className="border border-slate-300 px-2 py-1.5 text-center font-semibold">
                        Penilaian
                      </th>
                      <th colSpan={5} className="border border-slate-300 px-2 py-1.5 text-center font-semibold">
                        Capaian Pembelajaran yang Dinilai
                      </th>
                      <th rowSpan={2} className="border border-slate-300 px-2 py-1.5 text-center font-semibold">
                        Keterangan
                      </th>
                    </tr>
                    <tr className="bg-[#9CC2E5] text-slate-900">
                      <th className="w-20 border border-slate-400 px-2 py-1.5 text-center font-semibold">
                        Pertemuan
                      </th>
                      <th className="w-40 border border-slate-400 px-2 py-1.5 text-left font-semibold">
                        Instrumen
                      </th>
                      <th className="w-20 border border-slate-400 px-2 py-1.5 text-right font-semibold">
                        Bobot (%)
                      </th>
                      <th className="w-24 border border-slate-400 px-2 py-1.5 text-center font-semibold">
                        Kategori
                      </th>
                      <th className="w-24 border border-slate-400 px-2 py-1.5 text-center font-semibold">
                        CPMK
                      </th>
                      <th className="w-28 border border-slate-400 px-2 py-1.5 text-center font-semibold">
                        Sub-CPMK
                      </th>
                      <th className="w-36 border border-slate-400 px-2 py-1.5 text-left font-semibold">
                        Softskill
                      </th>
                      <th className="w-20 border border-slate-400 px-2 py-1.5 text-center font-semibold">
                        CPL
                      </th>
                      <th className="w-20 border border-slate-400 px-2 py-1.5 text-right font-semibold">
                        Bobot (%)
                      </th>
                    </tr>
                    <tr className="bg-[#9CC2E5] text-slate-900 text-[11px]">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                        <th
                          key={n}
                          className="border border-slate-400 px-2 py-1 text-center font-normal"
                        >
                          ({n})
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.flatRows.map((row, idx) => {
                      const bgClass =
                        row.group.kategori === 'Kuis'
                          ? 'bg-[#FEF2CB]'
                          : row.group.kategori === 'Softskill'
                            ? 'bg-[#E2EFD9]'
                            : row.group.kategori === 'UTS' || row.group.kategori === 'UAS'
                              ? 'bg-[#F2F2F2]'
                              : 'bg-white';
                      return (
                        <tr key={`${row.group.nama}-${row.item.subCpmk}-${idx}`} className={bgClass}>
                          <td className="border border-slate-300 px-2 py-1.5 text-center font-mono-code tabular-nums text-slate-800">
                            {row.isFirstInGroup ? row.group.pertemuan : ''}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5 font-medium text-slate-900">
                            {row.isFirstInGroup ? row.group.nama : ''}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5 text-right font-mono-code tabular-nums font-semibold text-slate-900">
                            {row.isFirstInGroup ? row.groupBobot : ''}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5 text-center text-slate-800">
                            {row.isFirstInGroup ? row.group.kategori : ''}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5 text-center font-mono-code text-slate-800">
                            {row.item.cpmk}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5 text-center font-mono-code text-slate-800">
                            {row.item.subCpmk}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5 text-slate-800">
                            {row.item.softskill || '-'}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5 text-center font-mono-code text-slate-800">
                            {row.item.cpl}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5 text-right font-mono-code tabular-nums text-slate-900">
                            {row.item.bobot}
                          </td>
                          <td className="border border-slate-300 px-2 py-1.5 text-slate-600">
                            {row.item.keterangan || '-'}
                          </td>
                        </tr>
                      );
                    })}
                    <tr className="bg-slate-50 font-semibold">
                      <td
                        colSpan={8}
                        className="border border-slate-300 px-3 py-2 text-right text-slate-900"
                      >
                        Total Bobot (%)
                      </td>
                      <td className="border border-slate-300 px-2 py-2 text-right font-mono-code tabular-nums text-slate-900">
                        {data.totalBobot}
                      </td>
                      <td className="border border-slate-300 px-2 py-2" />
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'bobot-sub' && (
          <div className="space-y-8">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Tabel 5. Bobot Penilaian Masing-Masing Sub-CPMK
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Dasar bobot penilaian pada kolom ke-8 Tabel SAP dan rekapitulasi total per Sub-CPMK.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <h3 className="mb-2 text-xs font-semibold text-slate-900">
                  Distribusi per Pertemuan
                </h3>
                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-[#9CC2E5] text-slate-900">
                      <th className="w-28 border border-slate-300 px-3 py-2 text-center font-semibold">
                        Pertemuan
                      </th>
                      <th className="border border-slate-300 px-3 py-2 text-left font-semibold">
                        Sub-CPMK
                      </th>
                      <th className="w-28 border border-slate-300 px-3 py-2 text-right font-semibold">
                        Bobot (%)
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.bobotPerPertemuan.map((row, i) => (
                      <tr key={`${row.pertemuan}-${row.subCpmk}-${i}`} className="hover:bg-slate-50">
                        <td className="border border-slate-300 px-3 py-1.5 text-center font-mono-code tabular-nums text-slate-800">
                          {row.isFirstInGroup ? row.pertemuan : ''}
                        </td>
                        <td className="border border-slate-300 px-3 py-1.5 font-mono-code text-slate-800">
                          {row.subCpmk}
                        </td>
                        <td className="border border-slate-300 px-3 py-1.5 text-right font-mono-code tabular-nums text-slate-900">
                          {row.bobot}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="lg:col-span-7">
                <h3 className="mb-2 text-xs font-semibold text-slate-900">
                  Rekapitulasi Total Bobot per Sub-CPMK
                </h3>
                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr className="bg-[#9CC2E5] text-slate-900">
                      <th className="w-28 border border-slate-300 px-3 py-2 text-left font-semibold">
                        Sub-CPMK
                      </th>
                      <th className="w-24 border border-slate-300 px-3 py-2 text-center font-semibold">
                        CPMK
                      </th>
                      <th className="w-20 border border-slate-300 px-3 py-2 text-center font-semibold">
                        CPL
                      </th>
                      <th className="border border-slate-300 px-3 py-2 text-left font-semibold">
                        Deskripsi Capaian
                      </th>
                      <th className="w-24 border border-slate-300 px-3 py-2 text-right font-semibold">
                        Total (%)
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.subCpmkRekap.map((sub) => (
                      <tr key={sub.kode} className="hover:bg-slate-50">
                        <td className="border border-slate-300 px-3 py-1.5 font-mono-code font-semibold text-slate-900 align-top">
                          {sub.kode}
                        </td>
                        <td className="border border-slate-300 px-3 py-1.5 text-center font-mono-code text-slate-700 align-top">
                          {sub.cpmkKode}
                        </td>
                        <td className="border border-slate-300 px-3 py-1.5 text-center font-mono-code text-slate-700 align-top">
                          {sub.cplKode}
                        </td>
                        <td className="border border-slate-300 px-3 py-1.5 text-slate-700 align-top">
                          {sub.deskripsi || '-'}
                        </td>
                        <td className="border border-slate-300 px-3 py-1.5 text-right font-mono-code tabular-nums font-medium text-slate-900 align-top">
                          {sub.aktual}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-slate-50 font-semibold">
                      <td colSpan={4} className="border border-slate-300 px-3 py-2 text-slate-900">
                        Total Bobot Sub-CPMK
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-right font-mono-code tabular-nums text-slate-900">
                        {data.totalSubCpmk}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'template' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Template Instrument (Referensi Lengkap CPMK &amp; Sub-CPMK)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Daftar baris datar instrumen beserta uraian lengkap CPMK, Sub-CPMK, dan level
                taksonomi.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-slate-300 text-xs">
                <thead>
                  <tr className="bg-[#9CC2E5] text-slate-900">
                    <th className="border border-slate-300 px-2.5 py-2 text-left font-semibold">
                      Instrument
                    </th>
                    <th className="border border-slate-300 px-2.5 py-2 text-center font-semibold">
                      Kategori
                    </th>
                    <th className="border border-slate-300 px-2.5 py-2 text-center font-semibold">
                      CPMK
                    </th>
                    <th className="border border-slate-300 px-2.5 py-2 text-left font-semibold">
                      Ket CPMK
                    </th>
                    <th className="border border-slate-300 px-2.5 py-2 text-center font-semibold">
                      Sub CPMK
                    </th>
                    <th className="border border-slate-300 px-2.5 py-2 text-left font-semibold">
                      Ket Sub CPMK
                    </th>
                    <th className="border border-slate-300 px-2.5 py-2 text-left font-semibold">
                      Softskill
                    </th>
                    <th className="border border-slate-300 px-2.5 py-2 text-center font-semibold">
                      Taksonomi
                    </th>
                    <th className="border border-slate-300 px-2.5 py-2 text-center font-semibold">
                      CPL
                    </th>
                    <th className="border border-slate-300 px-2.5 py-2 text-right font-semibold">
                      Bobot
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.flatRows.map((row, idx) => (
                    <tr key={`tpl-${idx}`} className="hover:bg-slate-50">
                      <td className="border border-slate-300 px-2.5 py-1.5 font-medium text-slate-900 align-top">
                        {row.group.nama}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5 text-center text-slate-700 align-top">
                        {row.group.kategori}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5 text-center font-mono-code text-slate-800 align-top">
                        {row.item.cpmk}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5 text-slate-600 align-top max-w-xs">
                        {row.ketCpmk || '-'}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5 text-center font-mono-code text-slate-800 align-top">
                        {row.item.subCpmk}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5 text-slate-600 align-top max-w-xs">
                        {row.ketSubCpmk || '-'}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5 text-slate-700 align-top">
                        {row.item.softskill || '-'}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5 text-center font-mono-code text-slate-800 align-top">
                        {row.taksonomi}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5 text-center font-mono-code text-slate-800 align-top">
                        {row.item.cpl}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5 text-right font-mono-code tabular-nums text-slate-900 align-top">
                        {row.item.bobot}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'riwayat' && (
          <div className="space-y-4">
            <div className="text-center space-y-1 border-b border-slate-200 pb-4">
              <div className="text-sm font-bold text-slate-900">LAMPIRAN</div>
              <div className="text-xs italic text-slate-600">
                Riwayat Perubahan Dokumen / Rekaman *Diisi Oleh BPM
              </div>
            </div>
            <table className="w-full border-collapse border border-slate-900 text-xs">
              <thead>
                <tr className="bg-white text-slate-900">
                  <th className="w-28 border border-slate-900 px-3 py-2 text-center font-bold">
                    Revisi Ke-
                  </th>
                  <th className="w-44 border border-slate-900 px-3 py-2 text-center font-bold">
                    Tanggal Revisi
                  </th>
                  <th className="border border-slate-900 px-3 py-2 text-left font-bold">
                    Uraian Revisi
                  </th>
                </tr>
              </thead>
              <tbody>
                {(doc.riwayatRevisi.length > 0
                  ? doc.riwayatRevisi
                  : [
                      {
                        id: 'rev-0',
                        revisiKe: '0',
                        tanggalRevisi: '-',
                        uraianRevisi: 'Terbitan Pertama',
                      },
                    ]
                ).map((rev) => (
                  <tr key={rev.id} className="hover:bg-slate-50">
                    <td className="border border-slate-300 px-3 py-2 text-center font-mono-code tabular-nums text-slate-900">
                      {rev.revisiKe}
                    </td>
                    <td className="border border-slate-300 px-3 py-2 text-center text-slate-700">
                      {rev.tanggalRevisi}
                    </td>
                    <td className="border border-slate-300 px-3 py-2 text-slate-800">
                      {rev.uraianRevisi}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
