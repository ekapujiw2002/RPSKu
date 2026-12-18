import { Fragment, type ReactNode, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Pencil,
  Printer,
} from 'lucide-react';
import umdpLogo from '../assets/umdp-logo.png';
import type {
  RpsDocument,
  SubCpmkItem,
  TabelKuliahRow,
  TugasPemetaanRow,
} from '../types/rps';
import { downloadRpsDocx } from '../utils/exportDocx';
import { downloadEvaluasiXlsx } from '../utils/exportEvaluasiXlsx';
import { downloadRpsMarkdown } from '../utils/exportMarkdown';
import { useConfirm } from './ConfirmDialogProvider';

interface RpsDocumentPreviewProps {
  doc: RpsDocument;
  onBackToEdit: () => void;
  onOpenEvaluasi: () => void;
  onPrint: () => void;
}

const TERRACOTTA_BORDER = '#D99594';
const GOLD_HEADER = '#FFD966';
const TUGAS_BAR = '#F7C242';
const TUGAS_SUBHEADER = '#FFE599';
const GREEN_HEADER = '#D9EAD3';
const BRIGHT_YELLOW = '#FFFF00';
const BLUE_TEXT = '#0070C0';
const LINK_BLUE = '#0563C1';

function computeConsecutiveSpans(values: string[]): number[] {
  const spans = new Array<number>(values.length).fill(1);
  let i = 0;
  while (i < values.length) {
    const val = values[i];
    if (!val) {
      i += 1;
      continue;
    }
    let j = i + 1;
    while (j < values.length && values[j] === val) {
      spans[j] = 0;
      j += 1;
    }
    spans[i] = j - i;
    i = j;
  }
  return spans;
}

function computeKuliahSoalSpans(rows: TabelKuliahRow[]): number[] {
  const keys = rows.map((r) => {
    const soal = (r.soal || '').trim();
    if (r.tipe !== 'kuliah' || !soal || soal === '-') return '';
    return soal.toUpperCase();
  });
  return computeConsecutiveSpans(keys);
}

function renderTextWithTableLinks(text: string): ReactNode {
  const parts = text.split(/(Tabel R\s*\d+(?:\s*,\s*R\d+)*)/gi);
  return parts.map((part, idx) =>
    /^Tabel R\s*\d+/i.test(part) ? (
      <span key={idx} className="underline" style={{ color: LINK_BLUE }}>
        {part}
      </span>
    ) : (
      <Fragment key={idx}>{part}</Fragment>
    ),
  );
}

function KopSuratHeader({ doc }: { doc: RpsDocument }) {
  const [logoFailed, setLogoFailed] = useState(false);

  return (
    <table
      className="w-full table-fixed border-collapse border border-black text-black bg-white break-words"
      style={{ fontSize: '10pt', lineHeight: 1.2 }}
    >
      <colgroup>
        <col style={{ width: '20%' }} />
        <col style={{ width: '23%' }} />
        <col style={{ width: '35%' }} />
        <col style={{ width: '22%' }} />
      </colgroup>
      <tbody>
        <tr>
          <td
            rowSpan={4}
            className="border border-black p-1.5 text-center align-middle"
            style={{ width: '20%' }}
          >
            {!logoFailed ? (
              <img
                src={umdpLogo}
                alt={doc.institusi.nama || 'Logo Universitas'}
                onError={() => setLogoFailed(true)}
                className="mx-auto h-14 w-auto object-contain"
              />
            ) : (
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border-2 border-red-800 text-[9px] font-bold text-red-900">
                {doc.identitas.kodeMataKuliah || 'RPS'}
              </div>
            )}
          </td>
          <td colSpan={3} className="border border-black px-2.5 py-1.5 align-top">
            <div className="kop-institution-name font-bold text-[12pt] leading-tight text-black">
              {doc.institusi.nama}
            </div>
            <div className="text-[9.5pt] leading-snug text-black">{doc.institusi.alamat}</div>
            <div className="text-[9.5pt] leading-snug text-black">
              Telp. {doc.institusi.telepon} | website:{' '}
              <span className="underline" style={{ color: LINK_BLUE }}>
                {doc.institusi.website}
              </span>
            </div>
          </td>
        </tr>
        <tr>
          <td
            className="border border-black px-2 py-1.5 text-center font-bold align-middle"
            style={{ width: '23%', fontSize: '10pt' }}
          >
            NAMA DOKUMEN
          </td>
          <td
            colSpan={2}
            className="border border-black px-2 py-1.5 text-center font-normal align-middle"
            style={{ fontSize: '12.5pt', lineHeight: 1.25 }}
          >
            <div>Rencana Pembelajaran Semester (RPS)</div>
            <div>Mata Kuliah {doc.identitas.namaMataKuliah}</div>
          </td>
        </tr>
        <tr>
          <td
            rowSpan={2}
            className="border border-black px-2 py-1 text-center font-bold align-middle"
            style={{ fontSize: '9.5pt', lineHeight: 1.3 }}
          >
            <div>KODE DOKUMEN:</div>
            <div>{doc.dokumen.kodeDokumen}</div>
          </td>
          <td className="border border-black px-2 py-0.5 align-middle" style={{ width: '35%' }}>
            Tanggal Berlaku : {doc.dokumen.tanggalBerlaku}
          </td>
          <td className="border border-black px-2 py-0.5 align-middle" style={{ width: '22%' }}>
            Revisi : {doc.dokumen.revisi}
          </td>
        </tr>
        <tr>
          <td className="border border-black px-2 py-0.5 align-middle">
            Tanggal Revisi : {doc.dokumen.tanggalRevisi}
          </td>
          <td className="border border-black px-2 py-0.5 align-middle">
            Halaman : <span className="font-bold">-</span>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

function SubCpmkMappingRows({ subCpmkList }: { subCpmkList: SubCpmkItem[] }) {
  const cpmkSpans = useMemo(
    () => computeConsecutiveSpans(subCpmkList.map((s) => s.cpmkKode.trim())),
    [subCpmkList],
  );
  const cplSpans = useMemo(
    () =>
      computeConsecutiveSpans(
        subCpmkList.map((s) => `${s.cpmkKode.trim()}::${s.cplKode.trim()}`),
      ),
    [subCpmkList],
  );

  return (
    <>
      {subCpmkList.map((sub, idx) => (
        <tr key={sub.id} className="align-top">
          {cpmkSpans[idx] > 0 && (
            <td
              rowSpan={cpmkSpans[idx]}
              className="border border-black px-2 py-1 text-left align-top"
              style={{ width: '15%' }}
            >
              {sub.cpmkKode}
            </td>
          )}
          <td className="border border-black px-2 py-1 text-left align-top" style={{ width: '18%' }}>
            {sub.kode}
          </td>
          <td className="border border-black px-2 py-1 text-left align-top" style={{ width: '55%' }}>
            {sub.deskripsi}
          </td>
          {cplSpans[idx] > 0 && (
            <td
              rowSpan={cplSpans[idx]}
              className="border border-black px-2 py-1 text-left align-top"
              style={{ width: '12%' }}
            >
              {sub.cplKode}
            </td>
          )}
        </tr>
      ))}
    </>
  );
}

function TugasPemetaanRows({ rows }: { rows: TugasPemetaanRow[] }) {
  const cpmkSpans = useMemo(
    () => computeConsecutiveSpans(rows.map((r) => r.cpmk.trim())),
    [rows],
  );
  const cplSpans = useMemo(
    () => computeConsecutiveSpans(rows.map((r) => `${r.cpmk.trim()}::${r.cpl.trim()}`)),
    [rows],
  );
  const kriteriaSpans = useMemo(
    () => computeConsecutiveSpans(rows.map((r) => `${r.cpmk.trim()}::${r.kriteria.trim()}`)),
    [rows],
  );

  return (
    <>
      {rows.map((row, idx) => (
        <tr key={row.id} className="align-top">
          {cpmkSpans[idx] > 0 && (
            <td
              rowSpan={cpmkSpans[idx]}
              className="border border-black px-2 py-1 text-center align-middle"
              style={{ width: '13%' }}
            >
              {row.cpmk}
            </td>
          )}
          <td className="border border-black px-2 py-1 text-center align-middle" style={{ width: '17%' }}>
            {row.subCpmk}
          </td>
          {cplSpans[idx] > 0 && (
            <td
              rowSpan={cplSpans[idx]}
              className="border border-black px-2 py-1 text-center align-middle"
              style={{ width: '10%' }}
            >
              {row.cpl}
            </td>
          )}
          <td
            className="border border-black px-2 py-1 text-center align-middle tabular-nums"
            style={{ width: '12%' }}
          >
            {row.bobot}%
          </td>
          {kriteriaSpans[idx] > 0 && (
            <td
              rowSpan={kriteriaSpans[idx]}
              className="border border-black px-2 py-1 text-left align-top"
              style={{ width: '48%' }}
            >
              {renderTextWithTableLinks(row.kriteria)}
            </td>
          )}
        </tr>
      ))}
    </>
  );
}

export function RpsDocumentPreview({
  doc,
  onBackToEdit,
  onOpenEvaluasi,
  onPrint,
}: RpsDocumentPreviewProps) {
  const confirm = useConfirm();
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const [isExportingXlsx, setIsExportingXlsx] = useState(false);

  const subCpmkByKode = useMemo(
    () => new Map(doc.subCpmkList.map((s) => [s.kode.trim(), s])),
    [doc.subCpmkList],
  );
  const kuliahSoalSpans = useMemo(
    () => computeKuliahSoalSpans(doc.tabelKuliah),
    [doc.tabelKuliah],
  );

  const handleExportMarkdown = async () => {
    const ok = await confirm({
      operation: 'read',
      title: 'Simpan Dokumen Markdown (.md)?',
      message: `Baca dan unduh berkas Markdown (.md) untuk "${doc.identitas.namaMataKuliah}"?`,
      confirmLabel: 'Ya, Unduh Markdown',
    });
    if (!ok) return;
    downloadRpsMarkdown(doc);
  };

  const handleExportDocx = async () => {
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

  const handleExportXlsx = async () => {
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

  const anggotaRows =
    doc.dosenPengampu.anggota.length > 0 ? doc.dosenPengampu.anggota : ['-'];

  const penilaianPrefixes = 'abcdefghij';

  return (
    <div className="bg-slate-100 min-h-screen py-6 px-4 print:bg-white print:p-0">
      {/* Toolbar (hidden on print) */}
      <div className="no-print mx-auto mb-5 flex max-w-[330.2mm] flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white px-4 py-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToEdit}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Editor
          </button>
          <span className="text-xs text-slate-500">
            Pratinjau dokumen {doc.dokumen.kodeDokumen}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBackToEdit}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Pencil className="h-3.5 w-3.5" />
            Sunting
          </button>
          <button
            type="button"
            onClick={() => void handleExportMarkdown()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <FileCode2 className="h-3.5 w-3.5" />
            Simpan Markdown
          </button>
          <button
            type="button"
            disabled={isExportingDocx}
            onClick={() => void handleExportDocx()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <FileText className="h-3.5 w-3.5" />
            {isExportingDocx ? 'Menyiapkan DOCX...' : 'Simpan DOCX'}
          </button>
          <button
            type="button"
            onClick={onOpenEvaluasi}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <BarChart3 className="h-3.5 w-3.5" />
            Pratinjau Evaluasi
          </button>
          <button
            type="button"
            disabled={isExportingXlsx}
            onClick={() => void handleExportXlsx()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            {isExportingXlsx ? 'Menyiapkan XLSX...' : 'Evaluasi (.xlsx)'}
          </button>
          <button
            type="button"
            onClick={onPrint}
            className="inline-flex items-center gap-1.5 rounded-md bg-red-800 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-red-900 whitespace-nowrap shrink-0"
          >
            <Printer className="h-3.5 w-3.5" />
            Cetak / Simpan PDF
          </button>
        </div>
      </div>

      {/* Printable F4 Sheet Container */}
      <div
        style={{
          fontFamily: 'Cambria, "Times New Roman", Times, Georgia, serif',
          fontSize: '10.5pt',
          lineHeight: 1.3,
        }}
        className="print-only-sheet mx-auto w-full space-y-6 text-black print:space-y-0"
      >
        {/* SECTION 1 (F4 PORTRAIT): A through H */}
        <div className="print-portrait-section mx-auto w-full max-w-[215.9mm] bg-white px-9 py-8 shadow-sm border border-slate-200 print:max-w-none print:px-0 print:py-0 print:shadow-none print:border-0">
          <table className="w-full table-fixed border-collapse">
            <thead>
              <tr>
                <th className="p-0 pb-3 font-normal text-left border-0">
                  <KopSuratHeader doc={doc} />
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="p-0 border-0 align-top">
                  {/* A. IDENTITAS REKAMAN RPS */}
                  <div className="mb-4">
                    <h2 className="font-bold uppercase mb-1.5" style={{ fontSize: '10.5pt' }}>
                      A. IDENTITAS REKAMAN RPS
                    </h2>
                    <div className="grid grid-cols-2 gap-4" style={{ fontSize: '10pt' }}>
                      <div>Revisi ke- : {doc.rekaman.revisiKe || '-'}</div>
                      <div>Tanggal Berlaku : {doc.rekaman.tanggalBerlaku || '-'}</div>
                    </div>
                  </div>

                  {/* B. IDENTITAS MATA KULIAH */}
                  <div className="mb-4">
                    <h2 className="font-bold uppercase mb-1.5" style={{ fontSize: '10.5pt' }}>
                      B. IDENTITAS MATA KULIAH
                    </h2>
                    <table
                      className="w-full border-collapse mb-3"
                      style={{ fontSize: '10pt', borderColor: TERRACOTTA_BORDER }}
                    >
                      <tbody>
                        {(
                          [
                            ['Jenis', doc.identitas.jenis],
                            ['Program Studi', doc.identitas.programStudi],
                            ['Fakultas', doc.identitas.fakultas],
                            ['Nama Mata kuliah', doc.identitas.namaMataKuliah],
                            ['Kode Mata Kuliah', doc.identitas.kodeMataKuliah],
                            ['Bobot Mata Kuliah', doc.identitas.bobotMataKuliah],
                            ['Mata Kuliah Prasyarat', doc.identitas.mataKuliahPrasyarat],
                            ['Semester', doc.identitas.semester],
                            ['Sifat Pengambilan', doc.identitas.sifatPengambilan],
                            ['Ketersediaan', doc.identitas.ketersediaan],
                            ['Pendekatan Pembelajaran', doc.identitas.pendekatanPembelajaran],
                          ] as const
                        ).map(([label, val]) => (
                          <tr key={label} className="align-top">
                            <td
                              className="px-2 py-0.5"
                              style={{
                                width: '26%',
                                border: `1px solid ${TERRACOTTA_BORDER}`,
                              }}
                            >
                              {label}
                            </td>
                            <td
                              className="px-1 py-0.5 text-center"
                              style={{
                                width: '2.5%',
                                border: `1px solid ${TERRACOTTA_BORDER}`,
                              }}
                            >
                              :
                            </td>
                            <td
                              className={`px-2 py-0.5 ${
                                label === 'Sifat Pengambilan' ? 'font-bold underline' : ''
                              }`}
                              style={{
                                width: '71.5%',
                                border: `1px solid ${TERRACOTTA_BORDER}`,
                              }}
                            >
                              {val || '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {/* Capaian Pembelajaran (CP) */}
                    <table
                      className="w-full border-collapse border border-black mb-3"
                      style={{ fontSize: '10pt' }}
                    >
                      <thead>
                        <tr>
                          <th
                            colSpan={4}
                            className="border border-black px-2 py-1 text-left font-bold"
                            style={{ backgroundColor: GOLD_HEADER, fontSize: '11pt' }}
                          >
                            Capaian Pembelajaran (CP)
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td
                            colSpan={4}
                            className="border border-black px-2 py-1 font-bold"
                            style={{ backgroundColor: GREEN_HEADER }}
                          >
                            CPL- PRODI yang dibebankan pada Mata Kuliah
                          </td>
                        </tr>
                        {doc.cplList.map((cpl) => (
                          <tr key={cpl.id} className="align-top">
                            <td className="border border-black px-2 py-1" style={{ width: '15%' }}>
                              {cpl.kode}
                            </td>
                            <td colSpan={3} className="border border-black px-2 py-1">
                              <div>{cpl.kategori}</div>
                              <div>{cpl.deskripsi}</div>
                            </td>
                          </tr>
                        ))}
                        <tr>
                          <td
                            colSpan={4}
                            className="border border-black px-2 py-1 font-bold"
                            style={{ backgroundColor: GREEN_HEADER }}
                          >
                            Capaian Pembelajaran Mata Kuliah (CPMK)
                          </td>
                        </tr>
                        {doc.cpmkList.map((cpmk) => (
                          <tr key={cpmk.id} className="align-top">
                            <td className="border border-black px-2 py-1" style={{ width: '15%' }}>
                              {cpmk.kode}
                            </td>
                            <td colSpan={3} className="border border-black px-2 py-1">
                              {cpmk.deskripsi}
                            </td>
                          </tr>
                        ))}
                        <tr>
                          <td
                            colSpan={4}
                            className="border border-black px-2 py-1 font-bold"
                            style={{ backgroundColor: BRIGHT_YELLOW }}
                          >
                            CPMK==&gt; Sub-CPMK==&gt; CPL
                          </td>
                        </tr>
                        <SubCpmkMappingRows subCpmkList={doc.subCpmkList} />
                        <tr>
                          <td
                            colSpan={4}
                            className="border border-black h-4"
                            style={{ backgroundColor: BRIGHT_YELLOW }}
                          />
                        </tr>
                        <tr>
                          <td colSpan={4} className="border border-black px-2 py-1 bg-white">
                            <div className="font-bold">Keterangan warna:</div>
                            <div className="font-bold">
                              <span style={{ color: '#C00000' }}>kemampuan;</span>{' '}
                              <span style={{ color: BLUE_TEXT }}>materi pembelajaran;</span>{' '}
                              <span style={{ color: '#00B050' }}>konteks/ukuran</span>
                            </div>
                          </td>
                        </tr>
                        <tr>
                          <td
                            colSpan={4}
                            className="border border-black px-2 py-1 text-center font-bold"
                            style={{ backgroundColor: GREEN_HEADER }}
                          >
                            Bahan Kajian
                          </td>
                        </tr>
                        <tr>
                          <td colSpan={4} className="border border-black px-2.5 py-1.5">
                            <div className="space-y-0.5">
                              {doc.bahanKajian.map((bk, i) => (
                                <div key={i} className="flex gap-2">
                                  <span className="shrink-0">{i + 1})</span>
                                  <span>{bk}</span>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                        <tr>
                          <td
                            colSpan={4}
                            className="border border-black px-2 py-1 text-center font-bold"
                            style={{ backgroundColor: GREEN_HEADER }}
                          >
                            Deskripsi Singkat Mata Kuliah:
                          </td>
                        </tr>
                        <tr>
                          <td colSpan={4} className="border border-black px-2.5 py-1.5 text-justify">
                            {doc.deskripsiSingkat || '-'}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* C. DOSEN PENGAMPU */}
                  <div className="mb-4 print-avoid-break">
                    <h2 className="font-bold uppercase mb-1.5" style={{ fontSize: '10.5pt' }}>
                      C. DOSEN PENGAMPU
                    </h2>
                    <table
                      className="w-full border-collapse mb-3"
                      style={{ fontSize: '10pt', borderColor: TERRACOTTA_BORDER }}
                    >
                      <tbody>
                        <tr className="align-top">
                          <td
                            className="px-2 py-0.5"
                            style={{ width: '26%', border: `1px solid ${TERRACOTTA_BORDER}` }}
                          >
                            Koordinator Mata Kuliah
                          </td>
                          <td
                            className="px-1 py-0.5 text-center"
                            style={{ width: '2.5%', border: `1px solid ${TERRACOTTA_BORDER}` }}
                          >
                            :
                          </td>
                          <td
                            className="px-2 py-0.5"
                            style={{ width: '71.5%', border: `1px solid ${TERRACOTTA_BORDER}` }}
                          >
                            {doc.dosenPengampu.koordinator || '-'}
                          </td>
                        </tr>
                        {anggotaRows.map((nama, idx) => (
                          <tr key={idx} className="align-top">
                            <td
                              className="px-2 py-0.5"
                              style={{ width: '26%', border: `1px solid ${TERRACOTTA_BORDER}` }}
                            >
                              {idx === 0 ? 'Anggota' : ''}
                            </td>
                            <td
                              className="px-1 py-0.5 text-center"
                              style={{ width: '2.5%', border: `1px solid ${TERRACOTTA_BORDER}` }}
                            >
                              {idx === 0 ? ':' : ''}
                            </td>
                            <td
                              className="px-2 py-0.5"
                              style={{ width: '71.5%', border: `1px solid ${TERRACOTTA_BORDER}` }}
                            >
                              {nama === '-' && anggotaRows.length === 1 ? '-' : `${idx + 1}. ${nama}`}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* D. PUSTAKA */}
                  <div className="mb-4">
                    <h2 className="font-bold uppercase mb-1.5" style={{ fontSize: '10.5pt' }}>
                      D. PUSTAKA
                    </h2>
                    <table
                      className="w-full border-collapse mb-3"
                      style={{ fontSize: '10pt', borderColor: TERRACOTTA_BORDER }}
                    >
                      <tbody>
                        <tr className="align-top">
                          <td
                            className="px-2 py-1"
                            style={{ width: '26%', border: `1px solid ${TERRACOTTA_BORDER}` }}
                          >
                            Utama
                          </td>
                          <td
                            className="px-1 py-1 text-center"
                            style={{ width: '2.5%', border: `1px solid ${TERRACOTTA_BORDER}` }}
                          >
                            :
                          </td>
                          <td
                            className="px-2 py-1"
                            style={{ width: '71.5%', border: `1px solid ${TERRACOTTA_BORDER}` }}
                          >
                            <ol className="list-decimal pl-5 space-y-0.5">
                              {doc.pustaka.utama.map((p) => (
                                <li key={p.id}>
                                  {p.kode ? `[${p.kode}] ` : ''}
                                  {p.referensi}
                                </li>
                              ))}
                            </ol>
                          </td>
                        </tr>
                        <tr className="align-top">
                          <td
                            className="px-2 py-1"
                            style={{ width: '26%', border: `1px solid ${TERRACOTTA_BORDER}` }}
                          >
                            Pendukung
                          </td>
                          <td
                            className="px-1 py-1 text-center"
                            style={{ width: '2.5%', border: `1px solid ${TERRACOTTA_BORDER}` }}
                          >
                            :
                          </td>
                          <td
                            className="px-2 py-1"
                            style={{ width: '71.5%', border: `1px solid ${TERRACOTTA_BORDER}` }}
                          >
                            <ol className="list-decimal pl-5 space-y-0.5">
                              {doc.pustaka.pendukung.map((p) => (
                                <li key={p.id}>
                                  {p.kode ? `[${p.kode}] ` : ''}
                                  {p.referensi}
                                </li>
                              ))}
                            </ol>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* E. PENILAIAN, F. JADWAL KONSULTASI, G. SANKSI */}
                  <div className="mb-4 print-avoid-break">
                    <h2 className="font-bold uppercase mb-1.5" style={{ fontSize: '10.5pt' }}>
                      E. PENILAIAN
                    </h2>
                    <table
                      className="w-full border-collapse border border-black mb-4"
                      style={{ fontSize: '10pt' }}
                    >
                      <tbody>
                        <tr>
                          {doc.penilaian.map((p, idx) => {
                            const letter = penilaianPrefixes[idx] ?? String(idx + 1);
                            const isSoft = /soft\s*skill/i.test(p.komponen);
                            return (
                              <td key={p.id} className="border border-black px-2 py-1 text-left">
                                <span className="italic">{letter}.</span>{' '}
                                <span className={isSoft ? 'italic' : ''}>{p.komponen}</span>{' '}
                                <span className="font-bold tabular-nums">: {p.bobot}%</span>
                              </td>
                            );
                          })}
                        </tr>
                      </tbody>
                    </table>

                    <h2 className="font-bold uppercase mb-1.5" style={{ fontSize: '10.5pt' }}>
                      F. JADWAL KONSULTASI
                    </h2>
                    <table
                      className="border-collapse border border-black mb-4"
                      style={{ width: '38%', fontSize: '10pt' }}
                    >
                      <thead>
                        <tr style={{ backgroundColor: GREEN_HEADER }}>
                          <th className="border border-black px-3 py-1 text-center font-bold">
                            Hari
                          </th>
                          <th className="border border-black px-3 py-1 text-center font-bold">
                            Jam
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {doc.jadwalKonsultasi.map((jk) => (
                          <tr key={jk.id}>
                            <td className="border border-black px-3 py-1 text-center font-bold underline">
                              {jk.hari}
                            </td>
                            <td className="border border-black px-3 py-1 text-center font-bold underline">
                              {jk.jam}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    <h2 className="font-bold uppercase mb-1.5" style={{ fontSize: '10.5pt' }}>
                      G. SANKSI
                    </h2>
                    <div className="border border-black px-3 py-2" style={{ fontSize: '10pt' }}>
                      <ol className="list-decimal pl-5 space-y-0.5">
                        {doc.sanksi.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ol>
                    </div>
                  </div>

                  {/* H. TABEL KULIAH, POKOK BAHASAN DAN TUGAS MEMBACA */}
                  <div className="mb-4 print-break-before">
                    <h2 className="font-bold uppercase mb-1.5" style={{ fontSize: '10.5pt' }}>
                      H. TABEL KULIAH, POKOK BAHASAN DAN TUGAS MEMBACA
                    </h2>
                    <table
                      className="w-full border-collapse border border-black"
                      style={{ fontSize: '9.5pt' }}
                    >
                      <thead>
                        <tr style={{ backgroundColor: GREEN_HEADER }}>
                          <th
                            rowSpan={2}
                            className="border border-black px-2 py-1 text-center font-bold align-middle"
                            style={{ width: '12%' }}
                          >
                            Pertemuan
                            <br />
                            Ke-
                          </th>
                          <th
                            rowSpan={2}
                            className="border border-black px-2 py-1 text-center font-bold align-middle"
                            style={{ width: '44%' }}
                          >
                            POKOK
                            <br />
                            BAHASAN
                          </th>
                          <th
                            colSpan={2}
                            className="border border-black px-2 py-1 text-center font-bold align-middle"
                          >
                            TUGAS
                          </th>
                        </tr>
                        <tr style={{ backgroundColor: GREEN_HEADER }}>
                          <th
                            className="border border-black px-2 py-1 text-center font-bold"
                            style={{ width: '24%' }}
                          >
                            Membaca *
                          </th>
                          <th
                            className="border border-black px-2 py-1 text-center font-bold"
                            style={{ width: '20%' }}
                          >
                            Soal
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {doc.tabelKuliah.map((row, idx) =>
                          row.tipe !== 'kuliah' ? (
                            <tr key={row.id} className="bg-white font-bold text-center">
                              <td colSpan={4} className="border border-black px-2 py-1">
                                {row.pertemuanKe}. {row.pokokBahasan}
                              </td>
                            </tr>
                          ) : (
                            <tr key={row.id} className="align-top">
                              <td className="border border-black px-2 py-1 text-center tabular-nums">
                                {row.pertemuanKe}
                              </td>
                              <td className="border border-black px-2 py-1">{row.pokokBahasan}</td>
                              <td className="border border-black px-2 py-1">{row.tugasMembaca}</td>
                              {kuliahSoalSpans[idx] > 0 && (
                                <td
                                  rowSpan={kuliahSoalSpans[idx]}
                                  className="border border-black px-2 py-1 text-center align-top"
                                >
                                  {row.soal}
                                </td>
                              )}
                            </tr>
                          ),
                        )}
                      </tbody>
                    </table>
                    <p className="italic mt-1.5" style={{ fontSize: '9.5pt' }}>
                      Ket*: Dapat diisi lebih dari 1 sesuai dengan kebutuhan, dimana pilihan sesuai
                      dengan banyaknya pustaka yang dicantumkan pada Bagian C.
                    </p>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* SECTION 2 (F4 LANDSCAPE): I. SATUAN ACARA PENGAJARAN + PENGESAHAN */}
        <div className="print-landscape-section mx-auto w-full max-w-[330.2mm] bg-white px-9 py-8 shadow-sm border border-slate-200 print:max-w-none print:px-0 print:py-0 print:shadow-none print:border-0">
          <table className="w-full table-fixed border-collapse">
            <thead>
              <tr>
                <th className="p-0 pb-3 font-normal text-left border-0">
                  <KopSuratHeader doc={doc} />
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="p-0 border-0 align-top">
                  {doc.sapGroups.map((group, groupIdx) => (
                    <div
                      key={group.id}
                      className={groupIdx > 0 ? 'print-break-before mt-6 print:mt-0' : ''}
                    >
                      {groupIdx === 0 && (
                        <h2
                          className="font-bold uppercase mb-2"
                          style={{ fontSize: '10.5pt' }}
                        >
                          I. SATUAN ACARA PENGAJARAN
                        </h2>
                      )}
                      <div className="mb-2 min-w-0 break-words" style={{ fontSize: '10pt' }}>
                        <div className="grid grid-cols-[150px_14px_1fr]">
                          <span className="font-bold">Pokok Bahasan</span>
                          <span className="font-bold">:</span>
                          <span>{group.pokokBahasan}</span>
                        </div>
                        <div className="grid grid-cols-[150px_14px_1fr]">
                          <span className="font-bold">Capaian Pembelajaran</span>
                          <span className="font-bold">:</span>
                          <span />
                        </div>
                        <ol className="list-decimal pl-5 mt-0.5 space-y-0.5">
                          {group.capaianPembelajaran.map((cp, i) => (
                            <li key={i}>{cp}</li>
                          ))}
                        </ol>
                      </div>

                      <div className="mb-5 w-full overflow-x-auto print:overflow-visible">
                        <table
                          className="w-full min-w-[1040px] print:min-w-0 table-fixed border-collapse border border-black break-words"
                          style={{ fontSize: '8.5pt', lineHeight: 1.25 }}
                        >
                          <colgroup>
                            <col style={{ width: '6%' }} />
                            <col style={{ width: '15%' }} />
                            <col style={{ width: '18%' }} />
                            <col style={{ width: '14%' }} />
                            <col style={{ width: '13%' }} />
                            <col style={{ width: '10%' }} />
                            <col style={{ width: '6%' }} />
                            <col style={{ width: '12%' }} />
                            <col style={{ width: '6%' }} />
                          </colgroup>
                        <thead>
                          <tr
                            className="text-center font-bold"
                            style={{ backgroundColor: GOLD_HEADER }}
                          >
                            <th
                              rowSpan={2}
                              className="border border-black px-1 py-1 align-middle"
                              style={{ width: '6%' }}
                            >
                              No.
                              <br />
                              Pertemuan
                            </th>
                            <th
                              rowSpan={2}
                              className="border border-black px-1.5 py-1 align-middle"
                              style={{ width: '15%' }}
                            >
                              Sub-CPMK
                              <br />
                              <span className="font-normal">
                                (Kemampuan akhir tiap tahapan belajar)
                              </span>
                            </th>
                            <th colSpan={2} className="border border-black px-1 py-1 align-middle">
                              Penilaian
                            </th>
                            <th colSpan={2} className="border border-black px-1 py-1 align-middle">
                              Bentuk Pembelajaran, Metode Pembelajaran,
                              <br />
                              Penugasan Mahasiswa
                            </th>
                            <th
                              rowSpan={2}
                              className="border border-black px-1 py-1 align-middle"
                              style={{ width: '6%' }}
                            >
                              Alokasi
                              <br />
                              Waktu
                            </th>
                            <th
                              rowSpan={2}
                              className="border border-black px-1.5 py-1 align-middle"
                              style={{ width: '12%' }}
                            >
                              Materi Pembelajaran
                              <br />
                              <span style={{ color: BLUE_TEXT }}>[Rujukan]</span>
                            </th>
                            <th
                              rowSpan={2}
                              className="border border-black px-1 py-1 align-middle"
                              style={{ width: '6%' }}
                            >
                              Bobot
                              <br />
                              Penilaian
                              <br />
                              (%)
                            </th>
                          </tr>
                          <tr
                            className="text-center font-bold"
                            style={{ backgroundColor: GOLD_HEADER }}
                          >
                            <th
                              className="border border-black px-1.5 py-1 align-middle"
                              style={{ width: '18%' }}
                            >
                              Indikator
                            </th>
                            <th
                              className="border border-black px-1.5 py-1 align-middle"
                              style={{ width: '14%' }}
                            >
                              Bentuk &amp; Kriteria
                            </th>
                            <th
                              className="border border-black px-1.5 py-1 align-middle"
                              style={{ width: '13%' }}
                            >
                              Luring <span className="italic">(Offline)</span>
                            </th>
                            <th
                              className="border border-black px-1.5 py-1 align-middle"
                              style={{ width: '10%' }}
                            >
                              Daring <span className="italic">(Online)</span>
                            </th>
                          </tr>
                          <tr
                            className="text-center font-bold"
                            style={{ backgroundColor: GOLD_HEADER }}
                          >
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((colNum) => (
                              <th key={colNum} className="border border-black py-0.5">
                                ({colNum})
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {group.pertemuan.map((p) => (
                            <tr key={p.id} className="align-top print-avoid-break">
                              <td className="border border-black px-1 py-1.5 text-center tabular-nums">
                                {p.nomorPertemuan}
                              </td>
                              <td className="border border-black px-1.5 py-1.5">
                                <ol className="list-decimal pl-4 space-y-1">
                                  {p.subCpmkList.map((subKode, i) => {
                                    const subInfo = subCpmkByKode.get(subKode.trim());
                                    return (
                                      <li key={i}>
                                        [{subKode}]{' '}
                                        {subInfo?.deskripsi ? subInfo.deskripsi : ''}
                                      </li>
                                    );
                                  })}
                                </ol>
                              </td>
                              <td className="border border-black px-1.5 py-1.5">
                                <ol className="list-decimal pl-4 space-y-0.5">
                                  {p.indikator.filter(Boolean).map((ind, i) => (
                                    <li key={i}>{ind}</li>
                                  ))}
                                </ol>
                              </td>
                              <td className="border border-black px-1.5 py-1.5 space-y-1.5">
                                <div>
                                  <div className="font-bold" style={{ color: BLUE_TEXT }}>
                                    Bentuk:
                                  </div>
                                  <ol className="list-decimal pl-4 space-y-0.5">
                                    {p.bentukPenilaian.filter(Boolean).map((bp, i) => (
                                      <li key={i}>{bp}</li>
                                    ))}
                                  </ol>
                                </div>
                                <div>
                                  <div className="font-bold" style={{ color: BLUE_TEXT }}>
                                    Kriteria:
                                  </div>
                                  <ol className="list-decimal pl-4 space-y-0.5">
                                    {p.kriteriaPenilaian.filter(Boolean).map((kr, i) => (
                                      <li key={i}>{kr}</li>
                                    ))}
                                  </ol>
                                </div>
                              </td>
                              <td className="border border-black px-1.5 py-1.5 space-y-1.5">
                                <div>
                                  <div className="font-bold" style={{ color: BLUE_TEXT }}>
                                    Bentuk Pembelajaran:
                                  </div>
                                  <div className="font-bold">{p.luringBentuk || '-'}</div>
                                </div>
                                <div>
                                  <div className="font-bold" style={{ color: BLUE_TEXT }}>
                                    Metode Pembelajaran:
                                  </div>
                                  <div className="font-bold">{p.luringMetode || '-'}</div>
                                </div>
                                <div>
                                  <div className="font-bold" style={{ color: BLUE_TEXT }}>
                                    Penugasan:
                                  </div>
                                  <div className="font-bold">{p.luringPenugasan || '-'}</div>
                                </div>
                              </td>
                              <td className="border border-black px-1.5 py-1.5 space-y-1.5">
                                <div>
                                  <div className="font-bold" style={{ color: BLUE_TEXT }}>
                                    Bentuk Pembelajaran:
                                  </div>
                                  <div>{p.daringBentuk || '-'}</div>
                                </div>
                                <div>
                                  <div className="font-bold" style={{ color: BLUE_TEXT }}>
                                    Metode Pembelajaran:
                                  </div>
                                  <div>{p.daringMetode || '-'}</div>
                                </div>
                                <div>
                                  <div className="font-bold" style={{ color: BLUE_TEXT }}>
                                    Penugasan:
                                  </div>
                                  <div>{p.daringPenugasan || '-'}</div>
                                </div>
                              </td>
                              <td className="border border-black px-1 py-1.5 text-center tabular-nums">
                                {p.alokasiWaktu}
                              </td>
                              <td className="border border-black px-1.5 py-1.5 space-y-1.5">
                                <div>
                                  <div className="font-bold" style={{ color: BLUE_TEXT }}>
                                    Materi Pembelajaran:
                                  </div>
                                  {p.materiPembelajaran.filter(Boolean).length === 1 &&
                                  p.materiPembelajaran[0] === '-' ? (
                                    <div>-</div>
                                  ) : (
                                    <ol className="list-decimal pl-4 space-y-0.5">
                                      {p.materiPembelajaran.filter(Boolean).map((m, i) => (
                                        <li key={i}>{m}</li>
                                      ))}
                                    </ol>
                                  )}
                                </div>
                                <div>
                                  <div className="font-bold" style={{ color: BLUE_TEXT }}>
                                    Rujukan:
                                  </div>
                                  <div>{p.rujukan || '-'}</div>
                                </div>
                              </td>
                              <td className="border border-black px-1 py-1.5 text-center font-bold tabular-nums">
                                {p.bobotPenilaian}%
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        </table>
                      </div>
                    </div>
                  ))}

                  {/* PENGESAHAN (Landscape page) */}
                  <div className="print-break-before print-avoid-break pt-2">
                    <table
                      className="w-full table-fixed border-collapse border border-black text-center break-words"
                      style={{ fontSize: '10pt' }}
                    >
                      <thead>
                        <tr className="font-bold" style={{ backgroundColor: GREEN_HEADER }}>
                          <th className="border border-black px-2 py-1 w-1/4">Disiapkan Oleh,</th>
                          <th className="border border-black px-2 py-1 w-1/4">Diperiksa Oleh,</th>
                          <th className="border border-black px-2 py-1 w-1/4">Disetujui Oleh,</th>
                          <th className="border border-black px-2 py-1 w-1/4">Disahkan Oleh,</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          {(
                            [
                              doc.pengesahan.disiapkan,
                              doc.pengesahan.diperiksa,
                              doc.pengesahan.disetujui,
                              doc.pengesahan.disahkan,
                            ] as const
                          ).map((person, idx) => (
                            <td key={idx} className="border border-black px-2 py-3 align-bottom h-32">
                              <div className="font-bold underline">{person.nama || '-'}</div>
                              <div className="mt-0.5">{person.jabatan}</div>
                            </td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* SECTION 3 (F4 PORTRAIT): RENCANA TUGAS + RUBRIK R1-R8 + LAMPIRAN */}
        <div className="print-portrait-section print-resume-portrait mx-auto w-full max-w-[215.9mm] bg-white px-9 py-8 shadow-sm border border-slate-200 print:max-w-none print:px-0 print:py-0 print:shadow-none print:border-0">
          <table className="w-full table-fixed border-collapse">
            <thead>
              <tr>
                <th className="p-0 pb-3 font-normal text-left border-0">
                  <KopSuratHeader doc={doc} />
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="p-0 border-0 align-top">
                  {/* Rencana Tugas dan Penilaian */}
                  {doc.rencanaTugas.length > 0 && (
                    <div className="mb-6 space-y-5">
                      <h2 className="font-bold uppercase" style={{ fontSize: '10.5pt' }}>
                        RENCANA TUGAS DAN PENILAIAN
                      </h2>
                      {doc.rencanaTugas.map((tugas) => (
                        <table
                          key={tugas.id}
                          className="w-full border-collapse border border-black print-avoid-break"
                          style={{ fontSize: '9.5pt' }}
                        >
                          <tbody>
                            <tr className="font-bold" style={{ backgroundColor: TUGAS_BAR }}>
                              <td colSpan={3} className="border border-black px-2 py-1 text-left">
                                {tugas.judul}
                              </td>
                              <td colSpan={2} className="border border-black px-2 py-1 text-left">
                                {tugas.pertemuanKe}
                              </td>
                            </tr>
                            <tr className="font-bold" style={{ backgroundColor: TUGAS_SUBHEADER }}>
                              <td colSpan={5} className="border border-black px-2 py-1 text-left">
                                Capaian Pembelajaran Mata Kuliah
                              </td>
                            </tr>
                            <tr className="bg-white font-bold text-center">
                              <td className="border border-black px-2 py-1" style={{ width: '13%' }}>
                                CPMK
                              </td>
                              <td className="border border-black px-2 py-1" style={{ width: '17%' }}>
                                Sub-CPMK
                              </td>
                              <td className="border border-black px-2 py-1" style={{ width: '10%' }}>
                                CPL
                              </td>
                              <td className="border border-black px-2 py-1" style={{ width: '12%' }}>
                                Bobot Nilai*
                              </td>
                              <td className="border border-black px-2 py-1" style={{ width: '48%' }}>
                                Kriteria Penilaian
                              </td>
                            </tr>
                            <TugasPemetaanRows rows={tugas.pemetaanCpmk} />

                            {tugas.pemetaanSoftSkill.length > 0 && (
                              <>
                                <tr className="bg-white font-bold text-left">
                                  <td colSpan={5} className="border border-black px-2 py-1">
                                    <span className="italic">Soft Skill</span> Kecirian MDP yang
                                    menyertai
                                  </td>
                                </tr>
                                <tr className="bg-white font-bold text-center">
                                  <td className="border border-black px-2 py-1">CPMK</td>
                                  <td className="border border-black px-2 py-1">Sub-CPMK</td>
                                  <td className="border border-black px-2 py-1">CPL</td>
                                  <td className="border border-black px-2 py-1">Bobot Nilai*</td>
                                  <td className="border border-black px-2 py-1">
                                    Kriteria Penilaian
                                  </td>
                                </tr>
                                <TugasPemetaanRows rows={tugas.pemetaanSoftSkill} />
                              </>
                            )}

                            <tr>
                              <td
                                colSpan={5}
                                className="border border-black px-2 py-0.5 text-right italic"
                                style={{ fontSize: '8.5pt' }}
                              >
                                <div>Keterangan:</div>
                                <div>Bobot nilai dari 100% penilaian mata kuliah ini *</div>
                              </td>
                            </tr>
                            <tr className="font-bold" style={{ backgroundColor: TUGAS_SUBHEADER }}>
                              <td colSpan={5} className="border border-black px-2 py-1 text-left">
                                Deskripsi Tugas
                              </td>
                            </tr>
                            <tr>
                              <td colSpan={5} className="border border-black px-3 py-1.5">
                                <ol className="list-decimal pl-5 space-y-0.5">
                                  {tugas.deskripsiTugas.map((d, idx) => (
                                    <li key={idx}>{d}</li>
                                  ))}
                                </ol>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      ))}
                    </div>
                  )}

                  {/* Instrumen Penilaian Rubrik R1-R8 */}
                  {doc.rubrikPenilaian.length > 0 && (
                    <div className="mb-6 print-break-before space-y-4">
                      <h2
                        className="font-bold uppercase text-center"
                        style={{ fontSize: '10.5pt' }}
                      >
                        INSTRUMEN PENILAIAN
                      </h2>
                      {doc.rubrikPenilaian.map((rubrik) => (
                        <div key={rubrik.id} className="print-avoid-break space-y-1">
                          <div className="font-bold" style={{ fontSize: '10pt' }}>
                            {rubrik.kode} {rubrik.judul}
                          </div>

                          {rubrik.tipe === 'checklist-4' && rubrik.itemsChecklist && (
                            <table
                              className="w-full border-collapse border border-black"
                              style={{ fontSize: '9.5pt' }}
                            >
                              <thead>
                                <tr
                                  className="text-center font-bold"
                                  style={{ backgroundColor: GOLD_HEADER }}
                                >
                                  <th
                                    rowSpan={2}
                                    className="border border-black px-1.5 py-1 align-middle"
                                    style={{ width: '6%' }}
                                  >
                                    No
                                  </th>
                                  <th
                                    rowSpan={2}
                                    className="border border-black px-2 py-1 align-middle"
                                    style={{ width: '50%' }}
                                  >
                                    Aspek Penilaian
                                  </th>
                                  <th
                                    colSpan={4}
                                    className="border border-black px-2 py-1 align-middle"
                                  >
                                    Skor Penilaian
                                  </th>
                                </tr>
                                <tr
                                  className="text-center font-bold"
                                  style={{ backgroundColor: GOLD_HEADER }}
                                >
                                  <th
                                    className="border border-black px-1 py-1"
                                    style={{ width: '11%' }}
                                  >
                                    (1)
                                    <br />
                                    Jarang dilakukan
                                  </th>
                                  <th
                                    className="border border-black px-1 py-1"
                                    style={{ width: '11%' }}
                                  >
                                    (2)
                                    <br />
                                    Kadang-kadang dilakukan
                                  </th>
                                  <th
                                    className="border border-black px-1 py-1"
                                    style={{ width: '11%' }}
                                  >
                                    (3)
                                    <br />
                                    Sering dilakukan
                                  </th>
                                  <th
                                    className="border border-black px-1 py-1"
                                    style={{ width: '11%' }}
                                  >
                                    (4)
                                    <br />
                                    Selalu dilakukan
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {rubrik.itemsChecklist.map((item, i) => (
                                  <tr key={i}>
                                    <td className="border border-black px-1.5 py-1 text-center tabular-nums">
                                      {i + 1}
                                    </td>
                                    <td className="border border-black px-2 py-1">{item}</td>
                                    <td className="border border-black p-1" />
                                    <td className="border border-black p-1" />
                                    <td className="border border-black p-1" />
                                    <td className="border border-black p-1" />
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          )}

                          {rubrik.tipe === 'indikator-4' && rubrik.aspekIndikator && (
                            <table
                              className="w-full border-collapse border border-black"
                              style={{ fontSize: '9.5pt' }}
                            >
                              <thead>
                                <tr
                                  className="text-center font-bold"
                                  style={{ backgroundColor: GOLD_HEADER }}
                                >
                                  <th
                                    className="border border-black px-1.5 py-1"
                                    style={{ width: '6%' }}
                                  >
                                    No.
                                  </th>
                                  <th
                                    className="border border-black px-2 py-1"
                                    style={{ width: '22%' }}
                                  >
                                    Aspek Penilaian
                                  </th>
                                  <th
                                    className="border border-black px-1.5 py-1"
                                    style={{ width: '7%' }}
                                  >
                                    Skor
                                  </th>
                                  <th
                                    className="border border-black px-2 py-1"
                                    style={{ width: '65%' }}
                                  >
                                    Indikator
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {rubrik.aspekIndikator.map((asp, i) => (
                                  <Fragment key={asp.id}>
                                    <tr className="align-top">
                                      <td
                                        rowSpan={4}
                                        className="border border-black px-1.5 py-1 text-center align-top tabular-nums"
                                      >
                                        {i + 1}
                                      </td>
                                      <td
                                        rowSpan={4}
                                        className="border border-black px-2 py-1 align-top"
                                      >
                                        {asp.aspek}
                                      </td>
                                      <td className="border border-black px-1.5 py-1 text-center">
                                        4
                                      </td>
                                      <td className="border border-black px-2 py-1">
                                        {asp.indikatorSkor4}
                                      </td>
                                    </tr>
                                    <tr className="align-top">
                                      <td className="border border-black px-1.5 py-1 text-center">
                                        3
                                      </td>
                                      <td className="border border-black px-2 py-1">
                                        {asp.indikatorSkor3}
                                      </td>
                                    </tr>
                                    <tr className="align-top">
                                      <td className="border border-black px-1.5 py-1 text-center">
                                        2
                                      </td>
                                      <td className="border border-black px-2 py-1">
                                        {asp.indikatorSkor2}
                                      </td>
                                    </tr>
                                    <tr className="align-top">
                                      <td className="border border-black px-1.5 py-1 text-center">
                                        1
                                      </td>
                                      <td className="border border-black px-2 py-1">
                                        {asp.indikatorSkor1}
                                      </td>
                                    </tr>
                                  </Fragment>
                                ))}
                              </tbody>
                            </table>
                          )}

                          {rubrik.tipe === 'matriks-5' && rubrik.aspekMatriks && (
                            <table
                              className="w-full border-collapse border border-black"
                              style={{ fontSize: '9.5pt' }}
                            >
                              <thead>
                                <tr
                                  className="text-center font-bold"
                                  style={{ backgroundColor: GOLD_HEADER }}
                                >
                                  <th
                                    rowSpan={2}
                                    className="border border-black px-2 py-1 align-middle"
                                    style={{ width: '40%' }}
                                  >
                                    Aspek
                                  </th>
                                  <th
                                    colSpan={5}
                                    className="border border-black px-2 py-1 align-middle"
                                  >
                                    Skala Penilaian
                                  </th>
                                </tr>
                                <tr
                                  className="text-center font-bold"
                                  style={{ backgroundColor: GOLD_HEADER }}
                                >
                                  <th
                                    className="border border-black px-1 py-1"
                                    style={{ width: '12%' }}
                                  >
                                    Sangat kurang
                                    <br />
                                    (0-20)
                                  </th>
                                  <th
                                    className="border border-black px-1 py-1"
                                    style={{ width: '12%' }}
                                  >
                                    Kurang
                                    <br />
                                    (21-40)
                                  </th>
                                  <th
                                    className="border border-black px-1 py-1"
                                    style={{ width: '12%' }}
                                  >
                                    Cukup
                                    <br />
                                    (41-60)
                                  </th>
                                  <th
                                    className="border border-black px-1 py-1"
                                    style={{ width: '12%' }}
                                  >
                                    Baik
                                    <br />
                                    (61-80)
                                  </th>
                                  <th
                                    className="border border-black px-1 py-1"
                                    style={{ width: '12%' }}
                                  >
                                    Sangat Baik
                                    <br />
                                    (81-100)
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {rubrik.aspekMatriks.map((asp) => (
                                  <tr key={asp.id}>
                                    <td className="border border-black px-2 py-1.5">{asp.aspek}</td>
                                    <td className="border border-black p-1" />
                                    <td className="border border-black p-1" />
                                    <td className="border border-black p-1" />
                                    <td className="border border-black p-1" />
                                    <td className="border border-black p-1" />
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* LAMPIRAN */}
                  <div className="print-break-before print-avoid-break">
                    <div className="text-center mb-2" style={{ fontSize: '10.5pt' }}>
                      <div className="font-bold uppercase">LAMPIRAN</div>
                      <div className="font-bold italic">
                        Riwayat Perubahan Rekaman (Diisi oleh Koordinator RPS)
                      </div>
                    </div>
                    <table
                      className="w-full border-collapse border border-black"
                      style={{ fontSize: '9.5pt' }}
                    >
                      <thead>
                        <tr className="bg-white font-bold text-center">
                          <th className="border border-black px-2 py-1" style={{ width: '12%' }}>
                            Revisi Ke-
                          </th>
                          <th className="border border-black px-2 py-1" style={{ width: '24%' }}>
                            Tanggal Revisi
                          </th>
                          <th className="border border-black px-2 py-1" style={{ width: '64%' }}>
                            Uraian Revisi
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {doc.riwayatRevisi.map((rev) => (
                          <tr key={rev.id}>
                            <td className="border border-black px-2 py-1 text-center tabular-nums">
                              {rev.revisiKe}
                            </td>
                            <td className="border border-black px-2 py-1 text-center">
                              {rev.tanggalRevisi}
                            </td>
                            <td className="border border-black px-2 py-1">{rev.uraianRevisi}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
