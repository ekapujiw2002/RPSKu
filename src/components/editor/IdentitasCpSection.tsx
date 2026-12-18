import { Plus, Trash2 } from 'lucide-react';
import type {
  KetersediaanMK,
  PendekatanPembelajaran,
  RpsDocument,
  SifatPengambilan,
} from '../../types/rps';
import {
  IndonesianDateInput,
  SelectWithFallback,
  SksSplitInput,
  StringNumberSelect,
} from './FieldControls';
import { useConfirm } from '../ConfirmDialogProvider';

interface IdentitasCpSectionProps {
  doc: RpsDocument;
  onChange: (next: RpsDocument) => void;
}

const inputCls =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/15';
const labelCls = 'block text-xs font-medium text-slate-700 mb-1';

const REVISI_NUMBERS = Array.from({ length: 21 }, (_, i) => i);
const SEMESTER_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8];
const JENIS_MK_OPTIONS = [
  { value: 'Mata Kuliah Program Studi', label: 'Mata Kuliah Program Studi' },
  { value: 'Mata Kuliah Fakultas', label: 'Mata Kuliah Fakultas' },
  { value: 'Mata Kuliah Universitas', label: 'Mata Kuliah Universitas' },
  { value: 'Mata Kuliah Wajib Umum', label: 'Mata Kuliah Wajib Umum' },
  { value: 'Mata Kuliah Pilihan', label: 'Mata Kuliah Pilihan' },
];

export function IdentitasCpSection({ doc, onChange }: IdentitasCpSectionProps) {
  const confirm = useConfirm();

  const updateInstitusi = (field: keyof RpsDocument['institusi'], value: string) => {
    onChange({ ...doc, institusi: { ...doc.institusi, [field]: value } });
  };

  const updateDokumen = (field: keyof RpsDocument['dokumen'], value: string) => {
    onChange({ ...doc, dokumen: { ...doc.dokumen, [field]: value } });
  };

  const updateRekaman = (field: keyof RpsDocument['rekaman'], value: string) => {
    onChange({ ...doc, rekaman: { ...doc.rekaman, [field]: value } });
  };

  const updateIdentitas = <K extends keyof RpsDocument['identitas']>(
    field: K,
    value: RpsDocument['identitas'][K],
  ) => {
    onChange({ ...doc, identitas: { ...doc.identitas, [field]: value } });
  };

  const addCpl = async () => {
    const kode = `CPL-${doc.cplList.length + 1}`;
    const ok = await confirm({
      operation: 'create',
      title: 'Tambah Item CPL-PRODI?',
      message: `Tambahkan baris Capaian Pembelajaran Lulusan baru (${kode})?`,
      confirmLabel: 'Ya, Tambah CPL',
    });
    if (!ok) return;
    onChange({
      ...doc,
      cplList: [
        ...doc.cplList,
        { id: `cpl-${Date.now()}`, kode, kategori: '', deskripsi: '' },
      ],
    });
  };

  const deleteCpl = async (id: string, kode: string) => {
    const ok = await confirm({
      operation: 'delete',
      title: 'Hapus Item CPL-PRODI?',
      message: `Hapus item "${kode || 'CPL'}" dari daftar CPL-PRODI mata kuliah ini?`,
      confirmLabel: 'Ya, Hapus CPL',
    });
    if (!ok) return;
    onChange({ ...doc, cplList: doc.cplList.filter((x) => x.id !== id) });
  };

  const addCpmk = async () => {
    const kode = `CPMK-${doc.cpmkList.length + 1}`;
    const ok = await confirm({
      operation: 'create',
      title: 'Tambah Item CPMK?',
      message: `Tambahkan baris Capaian Pembelajaran Mata Kuliah baru (${kode})?`,
      confirmLabel: 'Ya, Tambah CPMK',
    });
    if (!ok) return;
    onChange({
      ...doc,
      cpmkList: [
        ...doc.cpmkList,
        { id: `cpmk-${Date.now()}`, kode, deskripsi: '' },
      ],
    });
  };

  const deleteCpmk = async (id: string, kode: string) => {
    const ok = await confirm({
      operation: 'delete',
      title: 'Hapus Item CPMK?',
      message: `Hapus item "${kode || 'CPMK'}" dari daftar CPMK?`,
      confirmLabel: 'Ya, Hapus CPMK',
    });
    if (!ok) return;
    onChange({ ...doc, cpmkList: doc.cpmkList.filter((x) => x.id !== id) });
  };

  const addSubCpmk = async () => {
    const kode = `Sub-CPMK-${doc.subCpmkList.length + 1}`;
    const ok = await confirm({
      operation: 'create',
      title: 'Tambah Baris Sub-CPMK?',
      message: `Tambahkan baris pemetaan baru (${kode})?`,
      confirmLabel: 'Ya, Tambah Sub-CPMK',
    });
    if (!ok) return;
    onChange({
      ...doc,
      subCpmkList: [
        ...doc.subCpmkList,
        {
          id: `sub-${Date.now()}`,
          kode,
          cpmkKode: doc.cpmkList[0]?.kode || '',
          cplKode: doc.cplList[0]?.kode || '',
          deskripsi: '',
        },
      ],
    });
  };

  const deleteSubCpmk = async (id: string, kode: string) => {
    const ok = await confirm({
      operation: 'delete',
      title: 'Hapus Baris Sub-CPMK?',
      message: `Hapus "${kode || 'Sub-CPMK'}" dari tabel pemetaan CPMK → Sub-CPMK → CPL?`,
      confirmLabel: 'Ya, Hapus Sub-CPMK',
    });
    if (!ok) return;
    onChange({
      ...doc,
      subCpmkList: doc.subCpmkList.filter((x) => x.id !== id),
    });
  };

  const addBahanKajian = async () => {
    const ok = await confirm({
      operation: 'create',
      title: 'Tambah Poin Bahan Kajian?',
      message: `Tambahkan poin bahan kajian ke-${doc.bahanKajian.length + 1}?`,
      confirmLabel: 'Ya, Tambah Poin',
    });
    if (!ok) return;
    onChange({ ...doc, bahanKajian: [...doc.bahanKajian, ''] });
  };

  const deleteBahanKajian = async (index: number, label: string) => {
    const ok = await confirm({
      operation: 'delete',
      title: 'Hapus Poin Bahan Kajian?',
      message: `Hapus bahan kajian nomor ${index + 1}${label.trim() ? ` ("${label.trim()}")` : ''}?`,
      confirmLabel: 'Ya, Hapus',
    });
    if (!ok) return;
    onChange({
      ...doc,
      bahanKajian: doc.bahanKajian.filter((_, idx) => idx !== index),
    });
  };

  return (
    <div className="space-y-10">
      {/* Header Dokumen & Institusi */}
      <section className="space-y-4">
        <div className="border-b border-slate-200 pb-3">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Header Dokumen &amp; Identitas Institusi
          </h2>
          <p className="text-sm text-slate-500">
            Informasi kop dokumen RPS dan metadata pengendalian mutu akademik.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className={labelCls}>Nama Institusi</label>
            <input
              type="text"
              className={inputCls}
              value={doc.institusi.nama}
              onChange={(e) => updateInstitusi('nama', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Website</label>
            <input
              type="text"
              inputMode="url"
              placeholder="www.mdp.ac.id"
              className={inputCls}
              value={doc.institusi.website}
              onChange={(e) => updateInstitusi('website', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Alamat Institusi</label>
            <input
              type="text"
              className={inputCls}
              value={doc.institusi.alamat}
              onChange={(e) => updateInstitusi('alamat', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Telepon</label>
            <input
              type="tel"
              inputMode="tel"
              placeholder="0711-376-400"
              className={`${inputCls} font-mono-code`}
              value={doc.institusi.telepon}
              onChange={(e) => updateInstitusi('telepon', e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className={labelCls}>Kode Dokumen</label>
            <input
              type="text"
              className={`${inputCls} font-mono-code`}
              value={doc.dokumen.kodeDokumen}
              onChange={(e) => updateDokumen('kodeDokumen', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Tanggal Berlaku Dokumen</label>
            <IndonesianDateInput
              ariaLabel="Tanggal Berlaku Dokumen"
              className={inputCls}
              value={doc.dokumen.tanggalBerlaku}
              onChange={(val) => updateDokumen('tanggalBerlaku', val)}
            />
          </div>
          <div>
            <label className={labelCls}>Nomor Revisi Dokumen</label>
            <StringNumberSelect
              ariaLabel="Nomor Revisi Dokumen"
              className={inputCls}
              value={doc.dokumen.revisi}
              options={REVISI_NUMBERS}
              onChange={(val) => updateDokumen('revisi', val)}
            />
          </div>
          <div>
            <label className={labelCls}>Tanggal Revisi Dokumen</label>
            <IndonesianDateInput
              ariaLabel="Tanggal Revisi Dokumen"
              className={inputCls}
              value={doc.dokumen.tanggalRevisi}
              onChange={(val) => updateDokumen('tanggalRevisi', val)}
            />
          </div>
        </div>
      </section>

      {/* A. Identitas Rekaman RPS */}
      <section className="space-y-4">
        <div className="border-b border-slate-200 pb-3">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            A. Identitas Rekaman RPS
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelCls}>Revisi ke-</label>
            <StringNumberSelect
              ariaLabel="Revisi ke"
              className={inputCls}
              value={doc.rekaman.revisiKe}
              options={REVISI_NUMBERS}
              prefix="Revisi ke-"
              onChange={(val) => updateRekaman('revisiKe', val)}
            />
          </div>
          <div>
            <label className={labelCls}>Tanggal Berlaku Semester</label>
            <IndonesianDateInput
              ariaLabel="Tanggal Berlaku Semester"
              className={inputCls}
              value={doc.rekaman.tanggalBerlaku}
              onChange={(val) => updateRekaman('tanggalBerlaku', val)}
            />
          </div>
        </div>
      </section>

      {/* B. Identitas Mata Kuliah */}
      <section className="space-y-4">
        <div className="border-b border-slate-200 pb-3">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            B. Identitas Mata Kuliah
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className={labelCls}>Nama Mata Kuliah</label>
            <input
              type="text"
              className={inputCls}
              value={doc.identitas.namaMataKuliah}
              onChange={(e) => updateIdentitas('namaMataKuliah', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Kode Mata Kuliah</label>
            <input
              type="text"
              className={`${inputCls} font-mono-code`}
              value={doc.identitas.kodeMataKuliah}
              onChange={(e) => updateIdentitas('kodeMataKuliah', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Bobot Mata Kuliah (SKS)</label>
            <SksSplitInput
              value={doc.identitas.bobotMataKuliah}
              onChange={(val) => updateIdentitas('bobotMataKuliah', val)}
            />
          </div>
          <div>
            <label className={labelCls}>Program Studi</label>
            <input
              type="text"
              className={inputCls}
              value={doc.identitas.programStudi}
              onChange={(e) => updateIdentitas('programStudi', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Fakultas</label>
            <input
              type="text"
              className={inputCls}
              value={doc.identitas.fakultas}
              onChange={(e) => updateIdentitas('fakultas', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Jenis Mata Kuliah</label>
            <SelectWithFallback
              ariaLabel="Jenis Mata Kuliah"
              className={inputCls}
              value={doc.identitas.jenis}
              options={JENIS_MK_OPTIONS}
              onChange={(val) => updateIdentitas('jenis', val)}
            />
          </div>
          <div>
            <label className={labelCls}>Mata Kuliah Prasyarat</label>
            <input
              type="text"
              className={inputCls}
              value={doc.identitas.mataKuliahPrasyarat}
              onChange={(e) => updateIdentitas('mataKuliahPrasyarat', e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls}>Semester</label>
            <StringNumberSelect
              ariaLabel="Semester"
              className={inputCls}
              value={doc.identitas.semester}
              options={SEMESTER_NUMBERS}
              prefix="Semester "
              onChange={(val) => updateIdentitas('semester', val)}
            />
          </div>
          <div>
            <label className={labelCls}>Sifat Pengambilan</label>
            <select
              className={inputCls}
              value={doc.identitas.sifatPengambilan}
              onChange={(e) => updateIdentitas('sifatPengambilan', e.target.value as SifatPengambilan)}
            >
              <option value="Wajib">Wajib</option>
              <option value="Wajib Terbatas">Wajib Terbatas</option>
              <option value="Pilihan">Pilihan</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Ketersediaan</label>
            <select
              className={inputCls}
              value={doc.identitas.ketersediaan}
              onChange={(e) => updateIdentitas('ketersediaan', e.target.value as KetersediaanMK)}
            >
              <option value="Umum">Umum</option>
              <option value="Terbatas">Terbatas</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className={labelCls}>Pendekatan Pembelajaran</label>
            <select
              className={inputCls}
              value={doc.identitas.pendekatanPembelajaran}
              onChange={(e) =>
                updateIdentitas('pendekatanPembelajaran', e.target.value as PendekatanPembelajaran)
              }
            >
              <option value="Luring">Luring (Tatap Muka)</option>
              <option value="Daring">Daring (Online)</option>
              <option value="Blended Learning (Campuran)">Blended Learning (Campuran)</option>
            </select>
          </div>
        </div>
      </section>

      {/* CPL-PRODI */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              CPL-PRODI yang Dibebankan pada Mata Kuliah
            </h2>
            <p className="text-sm text-slate-500">
              Capaian Pembelajaran Lulusan sesuai standar program studi.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void addCpl()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah CPL
          </button>
        </div>

        <div className="space-y-3">
          {doc.cplList.map((item, idx) => (
            <div
              key={item.id}
              className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 md:grid-cols-12"
            >
              <div className="md:col-span-2">
                <label className={labelCls}>Kode CPL</label>
                <input
                  type="text"
                  className={`${inputCls} font-mono-code`}
                  value={item.kode}
                  onChange={(e) => {
                    const next = [...doc.cplList];
                    next[idx] = { ...item, kode: e.target.value };
                    onChange({ ...doc, cplList: next });
                  }}
                />
              </div>
              <div className="md:col-span-3">
                <label className={labelCls}>Aspek / Kategori</label>
                <input
                  type="text"
                  className={inputCls}
                  value={item.kategori}
                  onChange={(e) => {
                    const next = [...doc.cplList];
                    next[idx] = { ...item, kategori: e.target.value };
                    onChange({ ...doc, cplList: next });
                  }}
                />
              </div>
              <div className="md:col-span-6">
                <label className={labelCls}>Deskripsi CPL</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={item.deskripsi}
                  onChange={(e) => {
                    const next = [...doc.cplList];
                    next[idx] = { ...item, deskripsi: e.target.value };
                    onChange({ ...doc, cplList: next });
                  }}
                />
              </div>
              <div className="flex items-end justify-end md:col-span-1">
                <button
                  type="button"
                  aria-label="Hapus CPL"
                  onClick={() => void deleteCpl(item.id, item.kode)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CPMK */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Capaian Pembelajaran Mata Kuliah (CPMK)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => void addCpmk()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah CPMK
          </button>
        </div>

        <div className="space-y-3">
          {doc.cpmkList.map((item, idx) => (
            <div
              key={item.id}
              className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-white p-4 md:grid-cols-12"
            >
              <div className="md:col-span-3">
                <label className={labelCls}>Kode CPMK</label>
                <input
                  type="text"
                  className={`${inputCls} font-mono-code`}
                  value={item.kode}
                  onChange={(e) => {
                    const next = [...doc.cpmkList];
                    next[idx] = { ...item, kode: e.target.value };
                    onChange({ ...doc, cpmkList: next });
                  }}
                />
              </div>
              <div className="md:col-span-8">
                <label className={labelCls}>Rumusan CPMK</label>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={item.deskripsi}
                  onChange={(e) => {
                    const next = [...doc.cpmkList];
                    next[idx] = { ...item, deskripsi: e.target.value };
                    onChange({ ...doc, cpmkList: next });
                  }}
                />
              </div>
              <div className="flex items-end justify-end md:col-span-1">
                <button
                  type="button"
                  aria-label="Hapus CPMK"
                  onClick={() => void deleteCpmk(item.id, item.kode)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Matriks Sub-CPMK */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Pemetaan CPMK → Sub-CPMK → CPL
            </h2>
            <p className="text-sm text-slate-500">
              Kemampuan akhir tiap tahapan belajar beserta level taksonomi (C1–C6, AF, D).
            </p>
          </div>
          <button
            type="button"
            onClick={() => void addSubCpmk()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Sub-CPMK
          </button>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-3 py-2.5 w-32">Sub-CPMK</th>
                <th className="px-3 py-2.5 w-36">CPMK</th>
                <th className="px-3 py-2.5 w-28">CPL</th>
                <th className="px-3 py-2.5">Kemampuan Akhir Tahapan Belajar</th>
                <th className="px-3 py-2.5 w-12 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {doc.subCpmkList.map((sub, idx) => (
                <tr key={sub.id} className="align-top">
                  <td className="p-2.5">
                    <input
                      type="text"
                      className={`${inputCls} font-mono-code text-xs`}
                      value={sub.kode}
                      onChange={(e) => {
                        const next = [...doc.subCpmkList];
                        next[idx] = { ...sub, kode: e.target.value };
                        onChange({ ...doc, subCpmkList: next });
                      }}
                    />
                  </td>
                  <td className="p-2.5">
                    <SelectWithFallback
                      ariaLabel={`CPMK untuk ${sub.kode}`}
                      className={`${inputCls} font-mono-code text-xs`}
                      placeholder="-- CPMK --"
                      value={sub.cpmkKode}
                      options={doc.cpmkList.map((c) => ({ value: c.kode, label: c.kode }))}
                      onChange={(val) => {
                        const next = [...doc.subCpmkList];
                        next[idx] = { ...sub, cpmkKode: val };
                        onChange({ ...doc, subCpmkList: next });
                      }}
                    />
                  </td>
                  <td className="p-2.5">
                    <SelectWithFallback
                      ariaLabel={`CPL untuk ${sub.kode}`}
                      className={`${inputCls} font-mono-code text-xs`}
                      placeholder="-- CPL --"
                      value={sub.cplKode}
                      options={doc.cplList.map((c) => ({ value: c.kode, label: c.kode }))}
                      onChange={(val) => {
                        const next = [...doc.subCpmkList];
                        next[idx] = { ...sub, cplKode: val };
                        onChange({ ...doc, subCpmkList: next });
                      }}
                    />
                  </td>
                  <td className="p-2.5">
                    <textarea
                      rows={2}
                      className={inputCls}
                      value={sub.deskripsi}
                      onChange={(e) => {
                        const next = [...doc.subCpmkList];
                        next[idx] = { ...sub, deskripsi: e.target.value };
                        onChange({ ...doc, subCpmkList: next });
                      }}
                    />
                  </td>
                  <td className="p-2.5 text-right">
                    <button
                      type="button"
                      aria-label="Hapus Sub-CPMK"
                      onClick={() => void deleteSubCpmk(sub.id, sub.kode)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bahan Kajian & Deskripsi Singkat */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <h2 className="font-display text-base font-semibold text-slate-900">Bahan Kajian</h2>
            <button
              type="button"
              onClick={() => void addBahanKajian()}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Poin
            </button>
          </div>
          <div className="space-y-2">
            {doc.bahanKajian.map((bk, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="font-mono-code text-xs text-slate-500 w-5">{i + 1}.</span>
                <input
                  type="text"
                  className={inputCls}
                  value={bk}
                  onChange={(e) => {
                    const next = [...doc.bahanKajian];
                    next[i] = e.target.value;
                    onChange({ ...doc, bahanKajian: next });
                  }}
                />
                <button
                  type="button"
                  aria-label="Hapus bahan kajian"
                  onClick={() => void deleteBahanKajian(i, bk)}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <div className="border-b border-slate-200 pb-2">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Deskripsi Singkat Mata Kuliah
            </h2>
          </div>
          <textarea
            rows={7}
            className={inputCls}
            value={doc.deskripsiSingkat}
            onChange={(e) => onChange({ ...doc, deskripsiSingkat: e.target.value })}
          />
        </div>
      </section>
    </div>
  );
}
