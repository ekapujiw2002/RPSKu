import { AlertTriangle, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import type { RpsDocument } from '../../types/rps';
import { NumberSelect, SelectWithFallback, TimeRangeInput } from './FieldControls';
import { useConfirm } from '../ConfirmDialogProvider';

interface PengampuPustakaSectionProps {
  doc: RpsDocument;
  onChange: (next: RpsDocument) => void;
}

const inputCls =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/15';
const labelCls = 'block text-xs font-medium text-slate-700 mb-1';

const PERCENT_OPTIONS = Array.from({ length: 101 }, (_, i) => i);
const HARI_OPTIONS = [
  { value: 'Senin - Sabtu', label: 'Senin - Sabtu' },
  { value: 'Senin - Jumat', label: 'Senin - Jumat' },
  { value: 'Senin', label: 'Senin' },
  { value: 'Selasa', label: 'Selasa' },
  { value: 'Rabu', label: 'Rabu' },
  { value: 'Kamis', label: 'Kamis' },
  { value: 'Jumat', label: 'Jumat' },
  { value: 'Sabtu', label: 'Sabtu' },
  { value: 'Sesuai Perjanjian', label: 'Sesuai Perjanjian' },
];
const KOMPONEN_SUGGESTIONS = [
  'Kuis',
  'Soft Skill',
  'Tugas',
  'UTS',
  'UAS',
  'Praktikum',
  'Partisipasi',
  'Proyek',
];

export function PengampuPustakaSection({ doc, onChange }: PengampuPustakaSectionProps) {
  const confirm = useConfirm();
  const totalBobotPenilaian = doc.penilaian.reduce((acc, p) => acc + (Number(p.bobot) || 0), 0);
  const isBobotValid = Math.abs(totalBobotPenilaian - 100) < 0.01;

  const addAnggota = async () => {
    const ok = await confirm({
      operation: 'create',
      title: 'Tambah Anggota Tim Pengampu?',
      message: 'Tambahkan baris anggota dosen pengampu baru?',
      confirmLabel: 'Ya, Tambah Anggota',
    });
    if (!ok) return;
    onChange({
      ...doc,
      dosenPengampu: {
        ...doc.dosenPengampu,
        anggota: [...doc.dosenPengampu.anggota, ''],
      },
    });
  };

  const deleteAnggota = async (idx: number, nama: string) => {
    const ok = await confirm({
      operation: 'delete',
      title: 'Hapus Anggota Pengampu?',
      message: `Hapus anggota dosen "${nama.trim() || `#${idx + 1}`}" dari daftar pengampu?`,
      confirmLabel: 'Ya, Hapus',
    });
    if (!ok) return;
    onChange({
      ...doc,
      dosenPengampu: {
        ...doc.dosenPengampu,
        anggota: doc.dosenPengampu.anggota.filter((_, i) => i !== idx),
      },
    });
  };

  const addPustakaUtama = async () => {
    const kode = `BW${doc.pustaka.utama.length + 1}`;
    const ok = await confirm({
      operation: 'create',
      title: 'Tambah Pustaka Utama?',
      message: `Tambahkan referensi pustaka utama baru dengan kode ${kode}?`,
      confirmLabel: 'Ya, Tambah Pustaka',
    });
    if (!ok) return;
    onChange({
      ...doc,
      pustaka: {
        ...doc.pustaka,
        utama: [
          ...doc.pustaka.utama,
          { id: `bw-${Date.now()}`, kode, referensi: '' },
        ],
      },
    });
  };

  const deletePustakaUtama = async (id: string, kode: string) => {
    const ok = await confirm({
      operation: 'delete',
      title: 'Hapus Pustaka Utama?',
      message: `Hapus pustaka utama "${kode || 'referensi'}"?`,
      confirmLabel: 'Ya, Hapus',
    });
    if (!ok) return;
    onChange({
      ...doc,
      pustaka: {
        ...doc.pustaka,
        utama: doc.pustaka.utama.filter((x) => x.id !== id),
      },
    });
  };

  const addPustakaPendukung = async () => {
    const kode = `BP${doc.pustaka.pendukung.length + 1}`;
    const ok = await confirm({
      operation: 'create',
      title: 'Tambah Pustaka Pendukung?',
      message: `Tambahkan referensi pustaka pendukung baru dengan kode ${kode}?`,
      confirmLabel: 'Ya, Tambah Pustaka',
    });
    if (!ok) return;
    onChange({
      ...doc,
      pustaka: {
        ...doc.pustaka,
        pendukung: [
          ...doc.pustaka.pendukung,
          { id: `bp-${Date.now()}`, kode, referensi: '' },
        ],
      },
    });
  };

  const deletePustakaPendukung = async (id: string, kode: string) => {
    const ok = await confirm({
      operation: 'delete',
      title: 'Hapus Pustaka Pendukung?',
      message: `Hapus pustaka pendukung "${kode || 'referensi'}"?`,
      confirmLabel: 'Ya, Hapus',
    });
    if (!ok) return;
    onChange({
      ...doc,
      pustaka: {
        ...doc.pustaka,
        pendukung: doc.pustaka.pendukung.filter((x) => x.id !== id),
      },
    });
  };

  const addKomponen = async () => {
    const ok = await confirm({
      operation: 'create',
      title: 'Tambah Komponen Penilaian?',
      message: 'Tambahkan komponen penilaian baru pada Bagian E?',
      confirmLabel: 'Ya, Tambah Komponen',
    });
    if (!ok) return;
    onChange({
      ...doc,
      penilaian: [
        ...doc.penilaian,
        { id: `pen-${Date.now()}`, komponen: 'Komponen Baru', bobot: 0 },
      ],
    });
  };

  const deleteKomponen = async (id: string, komponen: string) => {
    const ok = await confirm({
      operation: 'delete',
      title: 'Hapus Komponen Penilaian?',
      message: `Hapus komponen penilaian "${komponen || 'Komponen'}"?`,
      confirmLabel: 'Ya, Hapus',
    });
    if (!ok) return;
    onChange({
      ...doc,
      penilaian: doc.penilaian.filter((x) => x.id !== id),
    });
  };

  const addJadwal = async () => {
    const ok = await confirm({
      operation: 'create',
      title: 'Tambah Jadwal Konsultasi?',
      message: 'Tambahkan baris jadwal konsultasi dosen baru?',
      confirmLabel: 'Ya, Tambah Jadwal',
    });
    if (!ok) return;
    onChange({
      ...doc,
      jadwalKonsultasi: [
        ...doc.jadwalKonsultasi,
        { id: `jk-${Date.now()}`, hari: 'Senin - Jumat', jam: '10:00 - 15:00 WIB' },
      ],
    });
  };

  const deleteJadwal = async (id: string, hari: string) => {
    const ok = await confirm({
      operation: 'delete',
      title: 'Hapus Jadwal Konsultasi?',
      message: `Hapus jadwal konsultasi "${hari || 'baris ini'}"?`,
      confirmLabel: 'Ya, Hapus',
    });
    if (!ok) return;
    onChange({
      ...doc,
      jadwalKonsultasi: doc.jadwalKonsultasi.filter((x) => x.id !== id),
    });
  };

  const addSanksi = async () => {
    const ok = await confirm({
      operation: 'create',
      title: 'Tambah Butir Sanksi?',
      message: `Tambahkan butir ketentuan sanksi ke-${doc.sanksi.length + 1}?`,
      confirmLabel: 'Ya, Tambah Sanksi',
    });
    if (!ok) return;
    onChange({ ...doc, sanksi: [...doc.sanksi, ''] });
  };

  const deleteSanksi = async (idx: number) => {
    const ok = await confirm({
      operation: 'delete',
      title: 'Hapus Butir Sanksi?',
      message: `Hapus ketentuan sanksi nomor ${idx + 1}?`,
      confirmLabel: 'Ya, Hapus',
    });
    if (!ok) return;
    onChange({ ...doc, sanksi: doc.sanksi.filter((_, i) => i !== idx) });
  };

  return (
    <div className="space-y-10">
      {/* C. Dosen Pengampu */}
      <section className="space-y-4">
        <div className="border-b border-slate-200 pb-3">
          <h2 className="font-display text-lg font-semibold text-slate-900">C. Dosen Pengampu</h2>
        </div>
        <div>
          <label className={labelCls}>Koordinator Mata Kuliah</label>
          <input
            type="text"
            className={inputCls}
            value={doc.dosenPengampu.koordinator}
            onChange={(e) =>
              onChange({
                ...doc,
                dosenPengampu: { ...doc.dosenPengampu, koordinator: e.target.value },
              })
            }
          />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className={labelCls}>Anggota Tim Pengampu</label>
            <button
              type="button"
              onClick={() => void addAnggota()}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Anggota
            </button>
          </div>
          {doc.dosenPengampu.anggota.length === 0 && (
            <p className="text-xs text-slate-500">Belum ada dosen anggota yang ditambahkan.</p>
          )}
          {doc.dosenPengampu.anggota.map((nama, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <span className="font-mono-code text-xs text-slate-500 w-5">{idx + 1}.</span>
              <input
                type="text"
                className={inputCls}
                value={nama}
                onChange={(e) => {
                  const next = [...doc.dosenPengampu.anggota];
                  next[idx] = e.target.value;
                  onChange({
                    ...doc,
                    dosenPengampu: { ...doc.dosenPengampu, anggota: next },
                  });
                }}
              />
              <button
                type="button"
                aria-label="Hapus anggota"
                onClick={() => void deleteAnggota(idx, nama)}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-700"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* D. Pustaka */}
      <section className="space-y-6">
        <div className="border-b border-slate-200 pb-3">
          <h2 className="font-display text-lg font-semibold text-slate-900">D. Pustaka</h2>
          <p className="text-sm text-slate-500">
            Kode rujukan BW (Buku Wajib/Utama) dan BP (Buku Pendukung) digunakan pada tabel SAP.
          </p>
        </div>

        {/* Pustaka Utama */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-800">Pustaka Utama (BW)</h3>
            <button
              type="button"
              onClick={() => void addPustakaUtama()}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Pustaka Utama
            </button>
          </div>
          {doc.pustaka.utama.map((item, idx) => (
            <div key={item.id} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
              <div className="sm:col-span-2">
                <input
                  type="text"
                  className={`${inputCls} font-mono-code`}
                  value={item.kode}
                  onChange={(e) => {
                    const next = [...doc.pustaka.utama];
                    next[idx] = { ...item, kode: e.target.value };
                    onChange({ ...doc, pustaka: { ...doc.pustaka, utama: next } });
                  }}
                />
              </div>
              <div className="sm:col-span-9">
                <input
                  type="text"
                  className={inputCls}
                  placeholder="Nama Pengarang, Judul Buku, Penerbit, Tahun"
                  value={item.referensi}
                  onChange={(e) => {
                    const next = [...doc.pustaka.utama];
                    next[idx] = { ...item, referensi: e.target.value };
                    onChange({ ...doc, pustaka: { ...doc.pustaka, utama: next } });
                  }}
                />
              </div>
              <div className="flex justify-end sm:col-span-1">
                <button
                  type="button"
                  aria-label="Hapus pustaka utama"
                  onClick={() => void deletePustakaUtama(item.id, item.kode)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Pustaka Pendukung */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-800">Pustaka Pendukung (BP)</h3>
            <button
              type="button"
              onClick={() => void addPustakaPendukung()}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Pustaka Pendukung
            </button>
          </div>
          {doc.pustaka.pendukung.map((item, idx) => (
            <div key={item.id} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
              <div className="sm:col-span-2">
                <input
                  type="text"
                  className={`${inputCls} font-mono-code`}
                  value={item.kode}
                  onChange={(e) => {
                    const next = [...doc.pustaka.pendukung];
                    next[idx] = { ...item, kode: e.target.value };
                    onChange({ ...doc, pustaka: { ...doc.pustaka, pendukung: next } });
                  }}
                />
              </div>
              <div className="sm:col-span-9">
                <input
                  type="text"
                  className={inputCls}
                  placeholder="Referensi buku, jurnal, atau modul praktikum"
                  value={item.referensi}
                  onChange={(e) => {
                    const next = [...doc.pustaka.pendukung];
                    next[idx] = { ...item, referensi: e.target.value };
                    onChange({ ...doc, pustaka: { ...doc.pustaka, pendukung: next } });
                  }}
                />
              </div>
              <div className="flex justify-end sm:col-span-1">
                <button
                  type="button"
                  aria-label="Hapus pustaka pendukung"
                  onClick={() => void deletePustakaPendukung(item.id, item.kode)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* E. Penilaian */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">E. Penilaian</h2>
            <p className="text-sm text-slate-500">
              Komposisi bobot penilaian akhir mata kuliah harus berjumlah tepat 100%.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <span
              className={`inline-flex items-center gap-1.5 text-sm font-medium font-mono-code ${
                isBobotValid ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {isBobotValid ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <AlertTriangle className="h-4 w-4" />
              )}
              Total: {totalBobotPenilaian}%
            </span>
            <button
              type="button"
              onClick={() => void addKomponen()}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Komponen
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {doc.penilaian.map((item, idx) => (
            <div
              key={item.id}
              className="rounded-lg border border-slate-200 bg-white p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  list="komponen-penilaian-options"
                  className="w-full border-b border-transparent bg-transparent text-xs font-semibold text-slate-800 focus:border-red-700 focus:outline-none"
                  value={item.komponen}
                  onChange={(e) => {
                    const next = [...doc.penilaian];
                    next[idx] = { ...item, komponen: e.target.value };
                    onChange({ ...doc, penilaian: next });
                  }}
                />
                <button
                  type="button"
                  aria-label="Hapus komponen penilaian"
                  onClick={() => void deleteKomponen(item.id, item.komponen)}
                  className="text-slate-400 hover:text-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <NumberSelect
                  ariaLabel={`Bobot ${item.komponen}`}
                  value={item.bobot}
                  options={PERCENT_OPTIONS}
                  suffix="%"
                  className={`${inputCls} text-right`}
                  onChange={(val) => {
                    const next = [...doc.penilaian];
                    next[idx] = { ...item, bobot: val };
                    onChange({ ...doc, penilaian: next });
                  }}
                />
              </div>
            </div>
          ))}
        </div>
        <datalist id="komponen-penilaian-options">
          {KOMPONEN_SUGGESTIONS.map((opt) => (
            <option key={opt} value={opt} />
          ))}
        </datalist>
      </section>

      {/* F. Jadwal Konsultasi & G. Sanksi */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <h2 className="font-display text-base font-semibold text-slate-900">
              F. Jadwal Konsultasi
            </h2>
            <button
              type="button"
              onClick={() => void addJadwal()}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Jadwal
            </button>
          </div>
          {doc.jadwalKonsultasi.map((jk, idx) => (
            <div key={jk.id} className="grid grid-cols-12 items-start gap-2">
              <div className="col-span-5">
                <SelectWithFallback
                  ariaLabel="Hari Konsultasi"
                  className={inputCls}
                  placeholder="-- Pilih Hari --"
                  value={jk.hari}
                  options={HARI_OPTIONS}
                  onChange={(val) => {
                    const next = [...doc.jadwalKonsultasi];
                    next[idx] = { ...jk, hari: val };
                    onChange({ ...doc, jadwalKonsultasi: next });
                  }}
                />
              </div>
              <div className="col-span-6">
                <TimeRangeInput
                  value={jk.jam}
                  onChange={(val) => {
                    const next = [...doc.jadwalKonsultasi];
                    next[idx] = { ...jk, jam: val };
                    onChange({ ...doc, jadwalKonsultasi: next });
                  }}
                />
              </div>
              <div className="col-span-1 flex justify-end">
                <button
                  type="button"
                  aria-label="Hapus jadwal"
                  onClick={() => void deleteJadwal(jk.id, jk.hari)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <h2 className="font-display text-base font-semibold text-slate-900">G. Sanksi</h2>
            <button
              type="button"
              onClick={() => void addSanksi()}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Sanksi
            </button>
          </div>
          <div className="space-y-2">
            {doc.sanksi.map((s, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <span className="font-mono-code text-xs text-slate-500 pt-2.5 w-5">{idx + 1}.</span>
                <textarea
                  rows={2}
                  className={inputCls}
                  value={s}
                  onChange={(e) => {
                    const next = [...doc.sanksi];
                    next[idx] = e.target.value;
                    onChange({ ...doc, sanksi: next });
                  }}
                />
                <button
                  type="button"
                  aria-label="Hapus sanksi"
                  onClick={() => void deleteSanksi(idx)}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
