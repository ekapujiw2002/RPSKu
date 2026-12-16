import { Fragment, useState } from 'react';
import { ArrowLeft, BarChart3, FileCode2, FileSpreadsheet, FileText, Pencil, Printer } from 'lucide-react';
import type { RpsDocument } from '../types/rps';
import { downloadRpsDocx } from '../utils/exportDocx';
import { downloadEvaluasiXlsx } from '../utils/exportEvaluasiXlsx';
import { downloadRpsMarkdown } from '../utils/exportMarkdown';

interface RpsDocumentPreviewProps {
  doc: RpsDocument;
  onBackToEdit: () => void;
  onOpenEvaluasi: () => void;
  onPrint: () => void;
}

function KopSuratHeader({ doc }: { doc: RpsDocument }) {
  return (
    <table className="w-full border-collapse border border-black text-xs mb-4">
      <tbody>
        <tr>
          <td rowSpan={3} className="border border-black p-2 w-28 text-center align-middle">
            <div className="mx-auto flex h-14 w-14 flex-col items-center justify-center rounded-full border-2 border-red-800 text-[9px] font-bold leading-tight text-red-900">
              <span>{doc.identitas.kodeMataKuliah || 'RPS'}</span>
            </div>
          </td>
          <td colSpan={3} className="border border-black p-2 align-top">
            <div className="font-bold text-sm">{doc.institusi.nama}</div>
            <div className="text-[11px]">{doc.institusi.alamat}</div>
            <div className="text-[11px]">
              Telp. {doc.institusi.telepon} | website: {doc.institusi.website}
            </div>
          </td>
        </tr>
        <tr>
          <td className="border border-black p-1.5 font-bold text-center w-36 align-middle">
            NAMA DOKUMEN
          </td>
          <td colSpan={2} className="border border-black p-1.5 text-center font-semibold text-sm">
            Rencana Pembelajaran Semester (RPS)
            <br />
            Mata Kuliah {doc.identitas.namaMataKuliah}
          </td>
        </tr>
        <tr>
          <td className="border border-black p-1.5 text-center font-bold">
            KODE DOKUMEN:
            <div className="font-mono-code font-semibold mt-0.5">{doc.dokumen.kodeDokumen}</div>
          </td>
          <td className="border border-black p-1.5">
            <div>Tanggal Berlaku : {doc.dokumen.tanggalBerlaku}</div>
            <div>Tanggal Revisi : {doc.dokumen.tanggalRevisi}</div>
          </td>
          <td className="border border-black p-1.5 w-32">
            <div>Revisi : {doc.dokumen.revisi}</div>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

export function RpsDocumentPreview({ doc, onBackToEdit, onOpenEvaluasi, onPrint }: RpsDocumentPreviewProps) {
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const [isExportingXlsx, setIsExportingXlsx] = useState(false);

  const handleExportDocx = async () => {
    setIsExportingDocx(true);
    try {
      await downloadRpsDocx(doc);
    } finally {
      setIsExportingDocx(false);
    }
  };

  const handleExportXlsx = async () => {
    setIsExportingXlsx(true);
    try {
      await downloadEvaluasiXlsx(doc);
    } finally {
      setIsExportingXlsx(false);
    }
  };

  return (
    <div className="bg-slate-100 min-h-screen py-6 px-4 print:bg-white print:p-0">
      {/* Toolbar (hidden on print) */}
      <div className="no-print mx-auto mb-5 flex max-w-[210mm] flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white px-4 py-3">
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
            onClick={() => downloadRpsMarkdown(doc)}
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

      {/* Printable A4 Sheet */}
      <div className="print-only-sheet mx-auto max-w-[210mm] bg-white p-8 shadow-sm border border-slate-200 text-black text-xs leading-relaxed">
        <KopSuratHeader doc={doc} />

        {/* A. Identitas Rekaman RPS */}
        <div className="mb-4">
          <h2 className="font-bold text-xs uppercase mb-1.5">A. IDENTITAS REKAMAN RPS</h2>
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>Revisi ke- : {doc.rekaman.revisiKe}</div>
            <div>Tanggal Berlaku : {doc.rekaman.tanggalBerlaku}</div>
          </div>
        </div>

        {/* B. Identitas Mata Kuliah */}
        <div className="mb-4">
          <h2 className="font-bold text-xs uppercase mb-1.5">B. IDENTITAS MATA KULIAH</h2>
          <table className="w-full border-collapse border border-black text-xs mb-3">
            <tbody>
              {[
                ['Jenis', doc.identitas.jenis],
                ['Program Studi', doc.identitas.programStudi],
                ['Fakultas', doc.identitas.fakultas],
                ['Nama Mata Kuliah', doc.identitas.namaMataKuliah],
                ['Kode Mata Kuliah', doc.identitas.kodeMataKuliah],
                ['Bobot Mata Kuliah', doc.identitas.bobotMataKuliah],
                ['Mata Kuliah Prasyarat', doc.identitas.mataKuliahPrasyarat],
                ['Semester', doc.identitas.semester],
                ['Sifat Pengambilan', doc.identitas.sifatPengambilan],
                ['Ketersediaan', doc.identitas.ketersediaan],
                ['Pendekatan Pembelajaran', doc.identitas.pendekatanPembelajaran],
              ].map(([k, v]) => (
                <tr key={k}>
                  <td className="border border-black px-2 py-1 w-48 font-medium bg-amber-50/40">
                    {k}
                  </td>
                  <td className="border border-black px-2 py-1">{v || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* CPL, CPMK, Sub-CPMK */}
          <table className="w-full border-collapse border border-black text-xs mb-3">
            <thead>
              <tr>
                <th colSpan={4} className="border border-black px-2 py-1 text-left bg-amber-200">
                  Capaian Pembelajaran (CP)
                </th>
              </tr>
              <tr>
                <th colSpan={4} className="border border-black px-2 py-1 text-left bg-emerald-100">
                  CPL-PRODI yang dibebankan pada Mata Kuliah
                </th>
              </tr>
            </thead>
            <tbody>
              {doc.cplList.map((cpl) => (
                <tr key={cpl.id}>
                  <td className="border border-black px-2 py-1 w-24 font-semibold align-top">
                    {cpl.kode}
                  </td>
                  <td colSpan={3} className="border border-black px-2 py-1 align-top">
                    <div className="font-semibold">{cpl.kategori}</div>
                    <div>{cpl.deskripsi}</div>
                  </td>
                </tr>
              ))}
              <tr>
                <th colSpan={4} className="border border-black px-2 py-1 text-left bg-emerald-100">
                  Capaian Pembelajaran Mata Kuliah (CPMK)
                </th>
              </tr>
              {doc.cpmkList.map((cpmk) => (
                <tr key={cpmk.id}>
                  <td className="border border-black px-2 py-1 w-24 font-semibold align-top">
                    {cpmk.kode}
                  </td>
                  <td colSpan={3} className="border border-black px-2 py-1 align-top">
                    {cpmk.deskripsi}
                  </td>
                </tr>
              ))}
              <tr>
                <th colSpan={4} className="border border-black px-2 py-1 text-left bg-amber-100">
                  CPMK ==&gt; Sub-CPMK ==&gt; CPL
                </th>
              </tr>
              {doc.subCpmkList.map((sub) => (
                <tr key={sub.id}>
                  <td className="border border-black px-2 py-1 w-24 font-semibold align-top">
                    {sub.cpmkKode}
                  </td>
                  <td className="border border-black px-2 py-1 w-28 font-semibold align-top">
                    {sub.kode}
                  </td>
                  <td className="border border-black px-2 py-1 align-top">{sub.deskripsi}</td>
                  <td className="border border-black px-2 py-1 w-20 font-semibold text-center align-top">
                    {sub.cplKode}
                  </td>
                </tr>
              ))}
              <tr>
                <th colSpan={4} className="border border-black px-2 py-1 text-center bg-emerald-50">
                  Bahan Kajian
                </th>
              </tr>
              <tr>
                <td colSpan={4} className="border border-black px-3 py-2">
                  <ol className="list-decimal pl-5 space-y-0.5">
                    {doc.bahanKajian.map((bk, i) => (
                      <li key={i}>{bk}</li>
                    ))}
                  </ol>
                </td>
              </tr>
              <tr>
                <th colSpan={4} className="border border-black px-2 py-1 text-center bg-emerald-100">
                  Deskripsi Singkat Mata Kuliah
                </th>
              </tr>
              <tr>
                <td colSpan={4} className="border border-black px-3 py-2 text-justify">
                  {doc.deskripsiSingkat || '-'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* C. Dosen Pengampu & D. Pustaka */}
        <div className="mb-4 print-avoid-break">
          <h2 className="font-bold text-xs uppercase mb-1.5">C. DOSEN PENGAMPU</h2>
          <table className="w-full border-collapse border border-black text-xs mb-3">
            <tbody>
              <tr>
                <td className="border border-black px-2 py-1 w-48 font-medium">
                  Koordinator Mata Kuliah
                </td>
                <td className="border border-black px-2 py-1">
                  {doc.dosenPengampu.koordinator || '-'}
                </td>
              </tr>
              <tr>
                <td className="border border-black px-2 py-1 font-medium align-top">Anggota</td>
                <td className="border border-black px-2 py-1">
                  {doc.dosenPengampu.anggota.length > 0 ? (
                    <ol className="list-decimal pl-4">
                      {doc.dosenPengampu.anggota.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ol>
                  ) : (
                    '-'
                  )}
                </td>
              </tr>
            </tbody>
          </table>

          <h2 className="font-bold text-xs uppercase mb-1.5">D. PUSTAKA</h2>
          <table className="w-full border-collapse border border-black text-xs mb-3">
            <tbody>
              <tr>
                <td className="border border-black px-2 py-1 w-32 font-medium align-top">Utama</td>
                <td className="border border-black px-2 py-1">
                  <ol className="list-decimal pl-4 space-y-0.5">
                    {doc.pustaka.utama.map((p) => (
                      <li key={p.id}>
                        <span className="font-semibold">[{p.kode}]</span> {p.referensi}
                      </li>
                    ))}
                  </ol>
                </td>
              </tr>
              <tr>
                <td className="border border-black px-2 py-1 font-medium align-top">Pendukung</td>
                <td className="border border-black px-2 py-1">
                  <ol className="list-decimal pl-4 space-y-0.5">
                    {doc.pustaka.pendukung.map((p) => (
                      <li key={p.id}>
                        <span className="font-semibold">[{p.kode}]</span> {p.referensi}
                      </li>
                    ))}
                  </ol>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* E. Penilaian, F. Jadwal Konsultasi, G. Sanksi */}
        <div className="mb-4 print-avoid-break">
          <h2 className="font-bold text-xs uppercase mb-1.5">E. PENILAIAN</h2>
          <table className="w-full border-collapse border border-black text-xs mb-3">
            <tbody>
              <tr>
                {doc.penilaian.map((p) => (
                  <td key={p.id} className="border border-black px-2 py-1.5 text-center">
                    <span className="font-semibold">{p.komponen}</span> :{' '}
                    <span className="tabular-nums">{p.bobot}%</span>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>

          <h2 className="font-bold text-xs uppercase mb-1.5">F. JADWAL KONSULTASI</h2>
          <table className="border-collapse border border-black text-xs mb-3 w-72">
            <thead>
              <tr className="bg-emerald-100">
                <th className="border border-black px-2 py-1">Hari</th>
                <th className="border border-black px-2 py-1">Jam</th>
              </tr>
            </thead>
            <tbody>
              {doc.jadwalKonsultasi.map((jk) => (
                <tr key={jk.id}>
                  <td className="border border-black px-2 py-1 font-medium">{jk.hari}</td>
                  <td className="border border-black px-2 py-1">{jk.jam}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h2 className="font-bold text-xs uppercase mb-1.5">G. SANKSI</h2>
          <div className="border border-black px-3 py-2 mb-4">
            <ol className="list-decimal pl-4 space-y-1">
              {doc.sanksi.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
          </div>
        </div>

        {/* H. Tabel Kuliah */}
        <div className="mb-4 print-break-before">
          <h2 className="font-bold text-xs uppercase mb-1.5">
            H. TABEL KULIAH, POKOK BAHASAN DAN TUGAS MEMBACA
          </h2>
          <table className="w-full border-collapse border border-black text-[11px]">
            <thead>
              <tr className="bg-emerald-100">
                <th className="border border-black px-2 py-1 w-20 text-center">Pertemuan Ke-</th>
                <th className="border border-black px-2 py-1">POKOK BAHASAN</th>
                <th className="border border-black px-2 py-1 w-44">Tugas Membaca</th>
                <th className="border border-black px-2 py-1 w-24 text-center">Soal</th>
              </tr>
            </thead>
            <tbody>
              {doc.tabelKuliah.map((row) =>
                row.tipe !== 'kuliah' ? (
                  <tr key={row.id} className="bg-slate-100 font-bold text-center">
                    <td colSpan={4} className="border border-black px-2 py-1">
                      {row.pertemuanKe}. {row.pokokBahasan}
                    </td>
                  </tr>
                ) : (
                  <tr key={row.id}>
                    <td className="border border-black px-2 py-1 text-center tabular-nums">
                      {row.pertemuanKe}
                    </td>
                    <td className="border border-black px-2 py-1">{row.pokokBahasan}</td>
                    <td className="border border-black px-2 py-1 font-mono-code text-[10px]">
                      {row.tugasMembaca}
                    </td>
                    <td className="border border-black px-2 py-1 text-center">{row.soal}</td>
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>

        {/* I. Satuan Acara Pengajaran */}
        <div className="mb-6 print-break-before">
          <h2 className="font-bold text-xs uppercase mb-2">I. SATUAN ACARA PENGAJARAN</h2>
          <div className="space-y-5">
            {doc.sapGroups.map((group) => (
              <div key={group.id} className="print-avoid-break space-y-2">
                <div className="text-xs">
                  <div>
                    <span className="font-bold">Pokok Bahasan :</span> {group.pokokBahasan}
                  </div>
                  <div className="mt-1">
                    <span className="font-bold">Capaian Pembelajaran :</span>
                    <ol className="list-decimal pl-5">
                      {group.capaianPembelajaran.map((cp, i) => (
                        <li key={i}>{cp}</li>
                      ))}
                    </ol>
                  </div>
                </div>

                <table className="w-full border-collapse border border-black text-[10px]">
                  <thead>
                    <tr className="bg-amber-200 text-center font-bold">
                      <th className="border border-black p-1 w-12">No.</th>
                      <th className="border border-black p-1 w-28">Sub-CPMK</th>
                      <th className="border border-black p-1">Indikator &amp; Kriteria</th>
                      <th className="border border-black p-1 w-36">Luring / Daring</th>
                      <th className="border border-black p-1 w-16">Waktu</th>
                      <th className="border border-black p-1 w-36">Materi &amp; Rujukan</th>
                      <th className="border border-black p-1 w-12">Bobot</th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.pertemuan.map((p) => (
                      <tr key={p.id} className="align-top">
                        <td className="border border-black p-1.5 text-center font-semibold tabular-nums">
                          {p.nomorPertemuan}
                        </td>
                        <td className="border border-black p-1.5">{p.subCpmkList.join(', ')}</td>
                        <td className="border border-black p-1.5 space-y-1">
                          <div className="font-semibold">Indikator:</div>
                          <ul className="list-disc pl-3.5">
                            {p.indikator.map((ind, i) => (
                              <li key={i}>{ind}</li>
                            ))}
                          </ul>
                          <div className="font-semibold pt-1">Kriteria:</div>
                          <ul className="list-disc pl-3.5">
                            {p.kriteriaPenilaian.map((kr, i) => (
                              <li key={i}>{kr}</li>
                            ))}
                          </ul>
                        </td>
                        <td className="border border-black p-1.5 space-y-1">
                          <div>
                            <span className="font-semibold">Luring:</span> {p.luringBentuk} (
                            {p.luringMetode})
                          </div>
                          <div>
                            <span className="font-semibold">Penugasan:</span> {p.luringPenugasan}
                          </div>
                          {p.daringBentuk !== '-' && (
                            <div>
                              <span className="font-semibold">Daring:</span> {p.daringBentuk}
                            </div>
                          )}
                        </td>
                        <td className="border border-black p-1.5 text-center tabular-nums">
                          {p.alokasiWaktu}
                        </td>
                        <td className="border border-black p-1.5 space-y-1">
                          <ol className="list-decimal pl-3.5">
                            {p.materiPembelajaran.map((m, i) => (
                              <li key={i}>{m}</li>
                            ))}
                          </ol>
                          <div className="font-semibold pt-1">Rujukan: {p.rujukan}</div>
                        </td>
                        <td className="border border-black p-1.5 text-center font-semibold tabular-nums">
                          {p.bobotPenilaian}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        </div>

        {/* Pengesahan */}
        <div className="mb-6 print-avoid-break">
          <table className="w-full border-collapse border border-black text-xs text-center">
            <thead>
              <tr className="bg-emerald-100 font-bold">
                <th className="border border-black p-1.5 w-1/4">Disiapkan Oleh,</th>
                <th className="border border-black p-1.5 w-1/4">Diperiksa Oleh,</th>
                <th className="border border-black p-1.5 w-1/4">Disetujui Oleh,</th>
                <th className="border border-black p-1.5 w-1/4">Disahkan Oleh,</th>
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
                  <td key={idx} className="border border-black p-2 align-bottom h-28">
                    <div className="font-semibold underline">{person.nama || '-'}</div>
                    <div className="text-[11px]">{person.jabatan}</div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        {/* Rencana Tugas dan Penilaian */}
        {doc.rencanaTugas.length > 0 && (
          <div className="mb-6 print-break-before space-y-4">
            <h2 className="font-bold text-xs uppercase">RENCANA TUGAS DAN PENILAIAN</h2>
            {doc.rencanaTugas.map((tugas) => (
              <table key={tugas.id} className="w-full border-collapse border border-black text-[11px] print-avoid-break">
                <thead>
                  <tr className="bg-amber-300 font-bold">
                    <th colSpan={3} className="border border-black px-2 py-1 text-left">
                      {tugas.judul}
                    </th>
                    <th colSpan={2} className="border border-black px-2 py-1 text-left">
                      {tugas.pertemuanKe}
                    </th>
                  </tr>
                  <tr className="bg-amber-100">
                    <th className="border border-black px-2 py-1">CPMK</th>
                    <th className="border border-black px-2 py-1">Sub-CPMK</th>
                    <th className="border border-black px-2 py-1">CPL</th>
                    <th className="border border-black px-2 py-1 w-20 text-center">Bobot*</th>
                    <th className="border border-black px-2 py-1">Kriteria Penilaian</th>
                  </tr>
                </thead>
                <tbody>
                  {tugas.pemetaanCpmk.map((row) => (
                    <tr key={row.id}>
                      <td className="border border-black px-2 py-1 font-medium">{row.cpmk}</td>
                      <td className="border border-black px-2 py-1">{row.subCpmk}</td>
                      <td className="border border-black px-2 py-1 text-center">{row.cpl}</td>
                      <td className="border border-black px-2 py-1 text-center tabular-nums">
                        {row.bobot}%
                      </td>
                      <td className="border border-black px-2 py-1">{row.kriteria}</td>
                    </tr>
                  ))}
                  {tugas.pemetaanSoftSkill.map((row) => (
                    <tr key={row.id}>
                      <td className="border border-black px-2 py-1 font-medium">{row.cpmk}</td>
                      <td className="border border-black px-2 py-1">{row.subCpmk}</td>
                      <td className="border border-black px-2 py-1 text-center">{row.cpl}</td>
                      <td className="border border-black px-2 py-1 text-center tabular-nums">
                        {row.bobot}%
                      </td>
                      <td className="border border-black px-2 py-1">{row.kriteria}</td>
                    </tr>
                  ))}
                  <tr className="bg-amber-100 font-bold">
                    <td colSpan={5} className="border border-black px-2 py-1">
                      Deskripsi Tugas
                    </td>
                  </tr>
                  <tr>
                    <td colSpan={5} className="border border-black px-3 py-2">
                      <ol className="list-decimal pl-4 space-y-0.5">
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
        <div className="mb-6 print-break-before space-y-4">
          <h2 className="font-bold text-xs uppercase text-center">INSTRUMEN PENILAIAN</h2>
          {doc.rubrikPenilaian.map((rubrik) => (
            <div key={rubrik.id} className="print-avoid-break space-y-1">
              <div className="font-bold text-xs">
                {rubrik.kode} {rubrik.judul}
              </div>
              {rubrik.tipe === 'checklist-4' && rubrik.itemsChecklist && (
                <table className="w-full border-collapse border border-black text-[10px]">
                  <thead>
                    <tr className="bg-amber-200 text-center font-bold">
                      <th className="border border-black p-1 w-8">No</th>
                      <th className="border border-black p-1">Aspek Penilaian</th>
                      <th className="border border-black p-1 w-16">1 (Jarang)</th>
                      <th className="border border-black p-1 w-16">2 (Kadang)</th>
                      <th className="border border-black p-1 w-16">3 (Sering)</th>
                      <th className="border border-black p-1 w-16">4 (Selalu)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rubrik.itemsChecklist.map((item, i) => (
                      <tr key={i}>
                        <td className="border border-black p-1 text-center tabular-nums">{i + 1}</td>
                        <td className="border border-black p-1">{item}</td>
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
                <table className="w-full border-collapse border border-black text-[10px]">
                  <thead>
                    <tr className="bg-amber-200 text-center font-bold">
                      <th className="border border-black p-1 w-8">No</th>
                      <th className="border border-black p-1 w-36">Aspek Penilaian</th>
                      <th className="border border-black p-1 w-12">Skor</th>
                      <th className="border border-black p-1">Indikator</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rubrik.aspekIndikator.map((asp, i) => (
                      <Fragment key={asp.id}>
                        <tr>
                          <td rowSpan={4} className="border border-black p-1 text-center align-top tabular-nums">
                            {i + 1}
                          </td>
                          <td rowSpan={4} className="border border-black p-1 font-medium align-top">
                            {asp.aspek}
                          </td>
                          <td className="border border-black p-1 text-center font-semibold">4</td>
                          <td className="border border-black p-1">{asp.indikatorSkor4}</td>
                        </tr>
                        <tr>
                          <td className="border border-black p-1 text-center font-semibold">3</td>
                          <td className="border border-black p-1">{asp.indikatorSkor3}</td>
                        </tr>
                        <tr>
                          <td className="border border-black p-1 text-center font-semibold">2</td>
                          <td className="border border-black p-1">{asp.indikatorSkor2}</td>
                        </tr>
                        <tr>
                          <td className="border border-black p-1 text-center font-semibold">1</td>
                          <td className="border border-black p-1">{asp.indikatorSkor1}</td>
                        </tr>
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              )}

              {rubrik.tipe === 'matriks-5' && rubrik.aspekMatriks && (
                <table className="w-full border-collapse border border-black text-[10px]">
                  <thead>
                    <tr className="bg-amber-200 text-center font-bold">
                      <th className="border border-black p-1">Aspek</th>
                      <th className="border border-black p-1 w-20">Sangat Kurang (0-20)</th>
                      <th className="border border-black p-1 w-20">Kurang (21-40)</th>
                      <th className="border border-black p-1 w-20">Cukup (41-60)</th>
                      <th className="border border-black p-1 w-20">Baik (61-80)</th>
                      <th className="border border-black p-1 w-20">Sangat Baik (81-100)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rubrik.aspekMatriks.map((asp) => (
                      <tr key={asp.id}>
                        <td className="border border-black p-1.5">{asp.aspek}</td>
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

        {/* Lampiran Riwayat Perubahan */}
        <div className="print-avoid-break">
          <div className="font-bold text-xs text-center uppercase mb-1.5">
            LAMPIRAN — Riwayat Perubahan Rekaman
          </div>
          <table className="w-full border-collapse border border-black text-xs">
            <thead>
              <tr className="bg-slate-100 font-bold">
                <th className="border border-black px-2 py-1 w-24">Revisi Ke-</th>
                <th className="border border-black px-2 py-1 w-40">Tanggal Revisi</th>
                <th className="border border-black px-2 py-1 text-left">Uraian Revisi</th>
              </tr>
            </thead>
            <tbody>
              {doc.riwayatRevisi.map((rev) => (
                <tr key={rev.id}>
                  <td className="border border-black px-2 py-1 text-center tabular-nums">
                    {rev.revisiKe}
                  </td>
                  <td className="border border-black px-2 py-1">{rev.tanggalRevisi}</td>
                  <td className="border border-black px-2 py-1">{rev.uraianRevisi}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
