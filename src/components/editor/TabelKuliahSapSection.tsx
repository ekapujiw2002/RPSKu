import { AlertTriangle, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import type { RpsDocument, SapGroup, SapPertemuan, TabelKuliahRow } from '../../types/rps';
import {
  AlokasiWaktuInput,
  CapaianPembelajaranMultiSelect,
  NumberSelect,
  PertemuanRangeInput,
  PustakaRujukanInput,
  SelectWithFallback,
  SubCpmkMultiSelect,
} from './FieldControls';
import { useConfirm } from '../ConfirmDialogProvider';

interface TabelKuliahSapSectionProps {
  doc: RpsDocument;
  mode: 'tabel-kuliah' | 'sap';
  onChange: (next: RpsDocument) => void;
}

const inputCls =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/15';

const PERCENT_OPTIONS = Array.from({ length: 101 }, (_, i) => i);

const BASE_SOAL_CODES = [
  '-',
  'KUIS 1',
  'KUIS 2',
  'KUIS 3',
  'TUGAS 1',
  'TUGAS 2',
  'TUGAS 3',
  'TUGAS 4',
  'TUGAS 5',
  'UTS',
  'UAS',
];

function buildSoalOptions(doc: RpsDocument) {
  const seen = new Set<string>();
  const out: { value: string; label: string }[] = [];
  const pushCode = (code: string) => {
    const clean = code.trim();
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    out.push({ value: clean, label: clean === '-' ? '- (Tidak ada)' : clean });
  };

  BASE_SOAL_CODES.forEach(pushCode);
  for (const rt of doc.rencanaTugas) {
    const match = /(tugas|kuis)\s*(?:ke-?\s*)?(\d+)/i.exec(rt.judul);
    if (match) {
      pushCode(`${match[1].toUpperCase()} ${match[2]}`);
    } else if (rt.judul.trim()) {
      pushCode(rt.judul.trim().toUpperCase());
    }
  }
  return out;
}

export function TabelKuliahSapSection({ doc, mode, onChange }: TabelKuliahSapSectionProps) {
  const confirm = useConfirm();

  if (mode === 'tabel-kuliah') {
    const soalOptions = buildSoalOptions(doc);
    const addRow = async (tipe: TabelKuliahRow['tipe'] = 'kuliah') => {
      const nextNum = doc.tabelKuliah.length + 1;
      const ok = await confirm({
        operation: 'create',
        title: tipe === 'kuliah' ? 'Tambah Baris Pertemuan?' : 'Tambah Baris UTS / UAS?',
        message: `Tambahkan baris ${tipe === 'kuliah' ? 'kuliah' : 'ujian'} baru untuk pertemuan ke-${nextNum}?`,
        confirmLabel: 'Ya, Tambahkan',
      });
      if (!ok) return;

      onChange({
        ...doc,
        tabelKuliah: [
          ...doc.tabelKuliah,
          {
            id: `tk-${Date.now()}`,
            pertemuanKe: String(nextNum),
            pokokBahasan:
              tipe === 'uts'
                ? 'UJIAN TENGAH SEMESTER (UTS)'
                : tipe === 'uas'
                  ? 'UJIAN AKHIR SEMESTER (UAS)'
                  : '',
            tugasMembaca: '-',
            soal: tipe === 'uts' ? 'UTS' : tipe === 'uas' ? 'UAS' : '-',
            tipe,
          },
        ],
      });
    };

    const deleteRow = async (row: TabelKuliahRow) => {
      const ok = await confirm({
        operation: 'delete',
        title: 'Hapus Baris Tabel Kuliah?',
        message: `Hapus baris pertemuan ke-${row.pertemuanKe}${row.pokokBahasan ? ` ("${row.pokokBahasan}")` : ''}?`,
        confirmLabel: 'Ya, Hapus Baris',
      });
      if (!ok) return;
      onChange({
        ...doc,
        tabelKuliah: doc.tabelKuliah.filter((x) => x.id !== row.id),
      });
    };

    const changeRowTipe = async (
      idx: number,
      row: TabelKuliahRow,
      nextTipe: TabelKuliahRow['tipe'],
    ) => {
      if (nextTipe === row.tipe) return;
      const ok = await confirm({
        operation: 'update',
        title: 'Ubah Jenis Pertemuan?',
        message: `Ubah jenis baris pertemuan ke-${row.pertemuanKe} dari "${row.tipe.toUpperCase()}" menjadi "${nextTipe.toUpperCase()}"?`,
        confirmLabel: 'Ya, Ubah Jenis',
      });
      if (!ok) return;

      const next = [...doc.tabelKuliah];
      const autoSoal =
        nextTipe === 'uts' && (!row.soal || row.soal === '-')
          ? 'UTS'
          : nextTipe === 'uas' && (!row.soal || row.soal === '-')
            ? 'UAS'
            : row.soal;
      next[idx] = { ...row, tipe: nextTipe, soal: autoSoal };
      onChange({ ...doc, tabelKuliah: next });
    };

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              H. Tabel Kuliah, Pokok Bahasan dan Tugas Membaca
            </h2>
            <p className="text-sm text-slate-500">
              Rencana pertemuan mingguan termasuk jadwal UTS, UAS, tugas membaca, dan soal.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void addRow('kuliah')}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Pertemuan
            </button>
            <button
              type="button"
              onClick={() => void addRow('uts')}
              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              + UTS / UAS
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-3 py-2.5 w-36">Pertemuan Ke-</th>
                <th className="px-3 py-2.5 w-28">Jenis</th>
                <th className="px-3 py-2.5">Pokok Bahasan</th>
                <th className="px-3 py-2.5 w-64">Tugas Membaca</th>
                <th className="px-3 py-2.5 w-36">Soal / Evaluasi</th>
                <th className="px-3 py-2.5 w-12 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {doc.tabelKuliah.map((row, idx) => (
                <tr
                  key={row.id}
                  className={row.tipe !== 'kuliah' ? 'bg-amber-50/50' : 'hover:bg-slate-50/70'}
                >
                  <td className="p-2">
                    <PertemuanRangeInput
                      format="comma"
                      value={row.pertemuanKe}
                      onChange={(val) => {
                        const next = [...doc.tabelKuliah];
                        next[idx] = { ...row, pertemuanKe: val };
                        onChange({ ...doc, tabelKuliah: next });
                      }}
                    />
                  </td>
                  <td className="p-2">
                    <select
                      className={`${inputCls} text-xs`}
                      value={row.tipe}
                      onChange={(e) =>
                        void changeRowTipe(idx, row, e.target.value as TabelKuliahRow['tipe'])
                      }
                    >
                      <option value="kuliah">Kuliah</option>
                      <option value="uts">UTS</option>
                      <option value="uas">UAS</option>
                    </select>
                  </td>
                  <td className="p-2">
                    <input
                      type="text"
                      className={inputCls}
                      value={row.pokokBahasan}
                      onChange={(e) => {
                        const next = [...doc.tabelKuliah];
                        next[idx] = { ...row, pokokBahasan: e.target.value };
                        onChange({ ...doc, tabelKuliah: next });
                      }}
                    />
                  </td>
                  <td className="p-2">
                    <PustakaRujukanInput
                      value={row.tugasMembaca}
                      utama={doc.pustaka.utama}
                      pendukung={doc.pustaka.pendukung}
                      placeholder="BW1 CH1, BP6 atau -"
                      onChange={(val) => {
                        const next = [...doc.tabelKuliah];
                        next[idx] = { ...row, tugasMembaca: val };
                        onChange({ ...doc, tabelKuliah: next });
                      }}
                    />
                  </td>
                  <td className="p-2">
                    <SelectWithFallback
                      ariaLabel={`Soal pertemuan ${row.pertemuanKe}`}
                      className={`${inputCls} font-mono-code text-xs`}
                      placeholder="-- Pilih --"
                      value={row.soal}
                      options={soalOptions}
                      onChange={(val) => {
                        const next = [...doc.tabelKuliah];
                        next[idx] = { ...row, soal: val };
                        onChange({ ...doc, tabelKuliah: next });
                      }}
                    />
                  </td>
                  <td className="p-2 text-right">
                    <button
                      type="button"
                      aria-label="Hapus baris pertemuan"
                      onClick={() => void deleteRow(row)}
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
      </div>
    );
  }

  // SAP Mode
  const totalSapBobot = doc.sapGroups.reduce(
    (sum, g) => sum + g.pertemuan.reduce((s, p) => s + (Number(p.bobotPenilaian) || 0), 0),
    0,
  );
  const isSapValid = Math.abs(totalSapBobot - 100) < 0.01;

  const addGroup = async () => {
    const ok = await confirm({
      operation: 'create',
      title: 'Tambah Pokok Bahasan SAP?',
      message: `Tambahkan kelompok Satuan Acara Pengajaran (SAP #${doc.sapGroups.length + 1})?`,
      confirmLabel: 'Ya, Tambah Kelompok SAP',
    });
    if (!ok) return;

    const newGroup: SapGroup = {
      id: `sap-g-${Date.now()}`,
      pokokBahasan: 'Pokok Bahasan Baru',
      capaianPembelajaran: doc.cpmkList.slice(0, 1).map((c) => `[${c.kode}] ${c.deskripsi}`),
      pertemuan: [
        {
          id: `sap-p-${Date.now()}`,
          nomorPertemuan: '1',
          subCpmkList: doc.subCpmkList.slice(0, 1).map((s) => s.kode),
          indikator: [''],
          bentukPenilaian: ['Diskusi kelas'],
          kriteriaPenilaian: [''],
          luringBentuk: 'Pertemuan tatap muka di kelas',
          luringMetode: 'Pemaparan materi dan tanya jawab',
          luringPenugasan: '-',
          daringBentuk: '-',
          daringMetode: '-',
          daringPenugasan: '-',
          alokasiWaktu: '2 x 50 Menit',
          materiPembelajaran: [''],
          rujukan: 'BW1 CH1',
          bobotPenilaian: 0,
        },
      ],
    };
    onChange({ ...doc, sapGroups: [...doc.sapGroups, newGroup] });
  };

  const deleteGroup = async (group: SapGroup, gIdx: number) => {
    const ok = await confirm({
      operation: 'delete',
      title: 'Hapus Kelompok Pokok Bahasan SAP?',
      message: `Hapus kelompok SAP #${gIdx + 1} ("${group.pokokBahasan || 'Tanpa Judul'}") beserta seluruh baris pertemuannya?`,
      confirmLabel: 'Ya, Hapus Kelompok',
    });
    if (!ok) return;
    onChange({
      ...doc,
      sapGroups: doc.sapGroups.filter((x) => x.id !== group.id),
    });
  };

  const updateGroup = (groupIdx: number, updated: SapGroup) => {
    const next = [...doc.sapGroups];
    next[groupIdx] = updated;
    onChange({ ...doc, sapGroups: next });
  };

  const addPertemuan = async (groupIdx: number) => {
    const g = doc.sapGroups[groupIdx];
    const ok = await confirm({
      operation: 'create',
      title: 'Tambah Baris Pertemuan SAP?',
      message: `Tambahkan baris pertemuan baru ke-${g.pertemuan.length + 1} pada pokok bahasan "${g.pokokBahasan}"?`,
      confirmLabel: 'Ya, Tambah Baris',
    });
    if (!ok) return;

    const p: SapPertemuan = {
      id: `sap-p-${Date.now()}`,
      nomorPertemuan: String(g.pertemuan.length + 1),
      subCpmkList: doc.subCpmkList.slice(0, 1).map((s) => s.kode),
      indikator: [''],
      bentukPenilaian: ['Diskusi kelas'],
      kriteriaPenilaian: [''],
      luringBentuk: 'Pertemuan tatap muka di kelas',
      luringMetode: 'Pemaparan materi dan latihan soal',
      luringPenugasan: '-',
      daringBentuk: '-',
      daringMetode: '-',
      daringPenugasan: '-',
      alokasiWaktu: '2 x 50 Menit',
      materiPembelajaran: [''],
      rujukan: '-',
      bobotPenilaian: 0,
    };
    updateGroup(groupIdx, { ...g, pertemuan: [...g.pertemuan, p] });
  };

  const deletePertemuan = async (groupIdx: number, group: SapGroup, p: SapPertemuan) => {
    const ok = await confirm({
      operation: 'delete',
      title: 'Hapus Baris Pertemuan SAP?',
      message: `Hapus pertemuan "${p.nomorPertemuan}" dari pokok bahasan "${group.pokokBahasan}"?`,
      confirmLabel: 'Ya, Hapus Pertemuan',
    });
    if (!ok) return;
    updateGroup(groupIdx, {
      ...group,
      pertemuan: group.pertemuan.filter((x) => x.id !== p.id),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">
            I. Satuan Acara Pengajaran (SAP)
          </h2>
          <p className="text-sm text-slate-500">
            Rincian Sub-CPMK, indikator, bentuk/metode luring &amp; daring, materi, dan bobot per kelompok bahasan.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <span
            className={`inline-flex items-center gap-1.5 text-sm font-medium font-mono-code ${
              isSapValid ? 'text-emerald-700' : 'text-amber-700'
            }`}
          >
            {isSapValid ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <AlertTriangle className="h-4 w-4" />
            )}
            Total Bobot SAP: {totalSapBobot}%
          </span>
          <button
            type="button"
            onClick={() => void addGroup()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Pokok Bahasan SAP
          </button>
        </div>
      </div>

      <div className="space-y-8">
        {doc.sapGroups.map((group, gIdx) => (
          <div key={group.id} className="rounded-lg border border-slate-200 bg-white p-5 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div className="flex-1 min-w-[260px] space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Pokok Bahasan #{gIdx + 1}
                  </label>
                  <input
                    type="text"
                    className={`${inputCls} font-semibold`}
                    value={group.pokokBahasan}
                    onChange={(e) =>
                      updateGroup(gIdx, { ...group, pokokBahasan: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Capaian Pembelajaran (pilih dari daftar CPMK)
                  </label>
                  <CapaianPembelajaranMultiSelect
                    selected={group.capaianPembelajaran}
                    available={doc.cpmkList}
                    onChange={(nextList) =>
                      updateGroup(gIdx, {
                        ...group,
                        capaianPembelajaran: nextList,
                      })
                    }
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void addPertemuan(gIdx)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tambah Baris Pertemuan
                </button>
                <button
                  type="button"
                  aria-label="Hapus kelompok SAP"
                  onClick={() => void deleteGroup(group, gIdx)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="space-y-6">
              {group.pertemuan.map((p, pIdx) => {
                const updatePertemuan = (patch: Partial<SapPertemuan>) => {
                  const nextP = [...group.pertemuan];
                  nextP[pIdx] = { ...p, ...patch };
                  updateGroup(gIdx, { ...group, pertemuan: nextP });
                };

                return (
                  <div
                    key={p.id}
                    className="space-y-4 border-b border-slate-100 pb-6 last:border-b-0 last:pb-0"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex flex-wrap items-start gap-4 flex-1">
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">
                            Pertemuan
                          </label>
                          <PertemuanRangeInput
                            format="dash"
                            value={p.nomorPertemuan}
                            onChange={(val) => updatePertemuan({ nomorPertemuan: val })}
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-600 mb-1">
                            Alokasi Waktu
                          </label>
                          <AlokasiWaktuInput
                            value={p.alokasiWaktu}
                            onChange={(val) => updatePertemuan({ alokasiWaktu: val })}
                          />
                        </div>
                        <div className="w-24">
                          <label className="block text-xs font-medium text-slate-600 mb-1">
                            Bobot (%)
                          </label>
                          <NumberSelect
                            ariaLabel="Bobot Penilaian Pertemuan"
                            value={p.bobotPenilaian}
                            options={PERCENT_OPTIONS}
                            suffix="%"
                            className={`${inputCls} text-xs text-right`}
                            onChange={(val) => updatePertemuan({ bobotPenilaian: val })}
                          />
                        </div>
                        <div className="min-w-[240px] flex-1">
                          <label className="block text-xs font-medium text-slate-600 mb-1">
                            Sub-CPMK Terkait
                          </label>
                          <SubCpmkMultiSelect
                            selected={p.subCpmkList}
                            available={doc.subCpmkList}
                            onChange={(nextList) => updatePertemuan({ subCpmkList: nextList })}
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label="Hapus pertemuan SAP"
                        onClick={() => void deletePertemuan(gIdx, group, p)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Indikator Penilaian (per baris)
                        </label>
                        <textarea
                          rows={3}
                          className={inputCls}
                          value={p.indikator.join('\n')}
                          onChange={(e) =>
                            updatePertemuan({ indikator: e.target.value.split('\n') })
                          }
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Bentuk &amp; Kriteria Penilaian (per baris)
                        </label>
                        <textarea
                          rows={3}
                          className={inputCls}
                          value={p.kriteriaPenilaian.join('\n')}
                          onChange={(e) =>
                            updatePertemuan({ kriteriaPenilaian: e.target.value.split('\n') })
                          }
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Materi Pembelajaran (per baris)
                        </label>
                        <textarea
                          rows={3}
                          className={inputCls}
                          value={p.materiPembelajaran.join('\n')}
                          onChange={(e) =>
                            updatePertemuan({ materiPembelajaran: e.target.value.split('\n') })
                          }
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div className="space-y-2 rounded-md bg-slate-50 p-3">
                        <p className="text-xs font-semibold text-slate-700">Luring (Offline)</p>
                        <input
                          type="text"
                          list="sap-bentuk-luring"
                          placeholder="Bentuk Pembelajaran"
                          className={inputCls}
                          value={p.luringBentuk}
                          onChange={(e) => updatePertemuan({ luringBentuk: e.target.value })}
                        />
                        <input
                          type="text"
                          list="sap-metode-pembelajaran"
                          placeholder="Metode Pembelajaran"
                          className={inputCls}
                          value={p.luringMetode}
                          onChange={(e) => updatePertemuan({ luringMetode: e.target.value })}
                        />
                        <input
                          type="text"
                          placeholder="Penugasan"
                          className={inputCls}
                          value={p.luringPenugasan}
                          onChange={(e) => updatePertemuan({ luringPenugasan: e.target.value })}
                        />
                      </div>

                      <div className="space-y-2 rounded-md bg-slate-50 p-3">
                        <p className="text-xs font-semibold text-slate-700">
                          Daring (Online) &amp; Rujukan
                        </p>
                        <input
                          type="text"
                          list="sap-bentuk-daring"
                          placeholder="Bentuk Pembelajaran Daring"
                          className={inputCls}
                          value={p.daringBentuk}
                          onChange={(e) => updatePertemuan({ daringBentuk: e.target.value })}
                        />
                        <input
                          type="text"
                          list="sap-metode-pembelajaran"
                          placeholder="Metode Pembelajaran Daring"
                          className={inputCls}
                          value={p.daringMetode}
                          onChange={(e) => updatePertemuan({ daringMetode: e.target.value })}
                        />
                        <PustakaRujukanInput
                          value={p.rujukan}
                          utama={doc.pustaka.utama}
                          pendukung={doc.pustaka.pendukung}
                          placeholder="Kode Rujukan (mis. BW1 CH1, BP6)"
                          onChange={(val) => updatePertemuan({ rujukan: val })}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <datalist id="sap-bentuk-luring">
        <option value="Pertemuan tatap muka di kelas" />
        <option value="Praktikum di laboratorium" />
        <option value="Presentasi & Diskusi" />
        <option value="Seminar / Tutorial" />
        <option value="-" />
      </datalist>
      <datalist id="sap-bentuk-daring">
        <option value="-" />
        <option value="Pembelajaran sinkron (Video Conference)" />
        <option value="Pembelajaran asinkron (LMS / SPADA)" />
        <option value="Forum Diskusi Online" />
      </datalist>
      <datalist id="sap-metode-pembelajaran">
        <option value="Pemaparan materi dan tanya jawab" />
        <option value="Pemaparan materi dan latihan soal" />
        <option value="Diskusi kelompok & Studi kasus" />
        <option value="Pembelajaran berbasis masalah (PBL)" />
        <option value="Pembelajaran berbasis proyek (PjBL)" />
        <option value="Pembelajaran langsung di kelas" />
        <option value="-" />
      </datalist>
    </div>
  );
}
