import { Plus, Trash2 } from 'lucide-react';
import type { RencanaTugasItem, RpsDocument, TugasPemetaanRow } from '../../types/rps';
import {
  getTodayIndonesianDate,
  IndonesianDateInput,
  NumberSelect,
  PertemuanTugasInput,
  SelectWithFallback,
  StringNumberSelect,
} from './FieldControls';

interface TugasRubrikPengesahanProps {
  doc: RpsDocument;
  mode: 'tugas' | 'rubrik' | 'pengesahan';
  onChange: (next: RpsDocument) => void;
}

const inputCls =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/15';
const labelCls = 'block text-xs font-medium text-slate-700 mb-1';

const REVISI_NUMBERS = Array.from({ length: 21 }, (_, i) => i);
const BOBOT_TUGAS_OPTIONS = [
  0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75, 4, 4.25, 4.5,
  4.75, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10,
  ...Array.from({ length: 90 }, (_, i) => i + 11),
];

const KRITERIA_RUBRIK_PRESETS = [
  { value: 'Menggunakan Tabel R5', label: 'Menggunakan Tabel R5' },
  { value: 'Menggunakan Tabel R6', label: 'Menggunakan Tabel R6' },
  { value: 'Menggunakan Tabel R7', label: 'Menggunakan Tabel R7' },
  { value: 'Menggunakan Tabel R8', label: 'Menggunakan Tabel R8' },
  { value: 'Menggunakan Tabel R5 & Tabel R6', label: 'Menggunakan Tabel R5 & Tabel R6' },
  { value: 'Menggunakan Tabel R5 & Tabel R7', label: 'Menggunakan Tabel R5 & Tabel R7' },
  { value: 'Menggunakan Tabel R5, R6, R7, dan R8', label: 'Menggunakan Tabel R5, R6, R7, dan R8' },
  {
    value: 'Menggunakan rubrik percaya diri (Tabel R1)',
    label: 'Rubrik Percaya Diri (Tabel R1)',
  },
  {
    value: 'Menggunakan rubrik kolaborasi (Tabel R2)',
    label: 'Rubrik Kolaborasi (Tabel R2)',
  },
  {
    value: 'Menggunakan rubrik komunikasi (Tabel R3)',
    label: 'Rubrik Komunikasi (Tabel R3)',
  },
  {
    value: 'Menggunakan rubrik problem solving (Tabel R4)',
    label: 'Rubrik Problem Solving (Tabel R4)',
  },
];

export function TugasRubrikPengesahanSection({ doc, mode, onChange }: TugasRubrikPengesahanProps) {
  if (mode === 'tugas') {
    const cpmkOptions = doc.cpmkList.map((c) => ({ value: c.kode, label: c.kode }));
    const subCpmkOptions = doc.subCpmkList.map((s) => ({ value: s.kode, label: s.kode }));
    const cplOptions = doc.cplList.map((c) => ({ value: c.kode, label: c.kode }));
    const rubrikExtraOptions = doc.rubrikPenilaian.map((r) => ({
      value: `Menggunakan ${r.kode}`,
      label: `${r.kode} (${r.judul})`,
    }));
    const allKriteriaOptions = [...KRITERIA_RUBRIK_PRESETS, ...rubrikExtraOptions];

    const addTugas = () => {
      const next: RencanaTugasItem = {
        id: `rt-${Date.now()}`,
        judul: `Tugas ke-${doc.rencanaTugas.length + 1}`,
        pertemuanKe: 'Pertemuan ke-1',
        pemetaanCpmk: [
          {
            id: `rtc-${Date.now()}`,
            cpmk: doc.cpmkList[0]?.kode || 'CPMK-1',
            subCpmk: doc.subCpmkList[0]?.kode || 'Sub-CPMK-1',
            cpl: doc.cplList[0]?.kode || 'KU-01',
            bobot: 5,
            kriteria: 'Menggunakan Tabel R5',
          },
        ],
        pemetaanSoftSkill: [],
        deskripsiTugas: [''],
      };
      onChange({ ...doc, rencanaTugas: [...doc.rencanaTugas, next] });
    };

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Rencana Tugas dan Penilaian
            </h2>
            <p className="text-sm text-slate-500">
              Pemetaan soal tugas/kuis terhadap CPMK, Sub-CPMK, CPL, soft skill, dan rubrik R1–R8.
            </p>
          </div>
          <button
            type="button"
            onClick={addTugas}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Tugas / Kuis
          </button>
        </div>

        {doc.rencanaTugas.length === 0 && (
          <div className="rounded-lg border border-slate-200 bg-white p-8 text-center">
            <p className="text-sm text-slate-600">
              Belum ada rencana tugas atau kuis yang ditambahkan.
            </p>
          </div>
        )}

        <div className="space-y-6">
          {doc.rencanaTugas.map((tugas, tIdx) => {
            const updateTugas = (patch: Partial<RencanaTugasItem>) => {
              const next = [...doc.rencanaTugas];
              next[tIdx] = { ...tugas, ...patch };
              onChange({ ...doc, rencanaTugas: next });
            };

            return (
              <div
                key={tugas.id}
                className="rounded-lg border border-slate-200 bg-white p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className={labelCls}>Judul Tugas / Kuis</label>
                      <input
                        type="text"
                        className={`${inputCls} font-semibold`}
                        value={tugas.judul}
                        onChange={(e) => updateTugas({ judul: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Jadwal Pertemuan</label>
                      <PertemuanTugasInput
                        value={tugas.pertemuanKe}
                        onChange={(val) => updateTugas({ pertemuanKe: val })}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Hapus rencana tugas"
                    onClick={() =>
                      onChange({
                        ...doc,
                        rencanaTugas: doc.rencanaTugas.filter((x) => x.id !== tugas.id),
                      })
                    }
                    className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Pemetaan CPMK */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">
                      Pemetaan Capaian Pembelajaran Mata Kuliah
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateTugas({
                          pemetaanCpmk: [
                            ...tugas.pemetaanCpmk,
                            {
                              id: `rtc-${Date.now()}`,
                              cpmk: doc.cpmkList[0]?.kode || '',
                              subCpmk: doc.subCpmkList[0]?.kode || '',
                              cpl: doc.cplList[0]?.kode || '',
                              bobot: 0,
                              kriteria: 'Menggunakan Tabel R5',
                            },
                          ],
                        })
                      }
                      className="text-xs font-medium text-red-700 hover:underline"
                    >
                      + Tambah Baris Pemetaan
                    </button>
                  </div>

                  {tugas.pemetaanCpmk.map((row, rIdx) => {
                    const patchRow = (patch: Partial<TugasPemetaanRow>) => {
                      const next = [...tugas.pemetaanCpmk];
                      next[rIdx] = { ...row, ...patch };
                      updateTugas({ pemetaanCpmk: next });
                    };
                    return (
                      <div key={row.id} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                        <SelectWithFallback
                          ariaLabel="CPMK Tugas"
                          className={`${inputCls} sm:col-span-2 font-mono-code text-xs`}
                          placeholder="-- CPMK --"
                          value={row.cpmk}
                          options={cpmkOptions}
                          onChange={(val) => patchRow({ cpmk: val })}
                        />
                        <SelectWithFallback
                          ariaLabel="Sub-CPMK Tugas"
                          className={`${inputCls} sm:col-span-2 font-mono-code text-xs`}
                          placeholder="-- Sub-CPMK --"
                          value={row.subCpmk}
                          options={subCpmkOptions}
                          onChange={(val) => {
                            const matchedSub = doc.subCpmkList.find((s) => s.kode === val);
                            patchRow({
                              subCpmk: val,
                              cpmk: matchedSub?.cpmkKode || row.cpmk,
                              cpl: matchedSub?.cplKode || row.cpl,
                            });
                          }}
                        />
                        <SelectWithFallback
                          ariaLabel="CPL Tugas"
                          className={`${inputCls} sm:col-span-2 font-mono-code text-xs`}
                          placeholder="-- CPL --"
                          value={row.cpl}
                          options={cplOptions}
                          onChange={(val) => patchRow({ cpl: val })}
                        />
                        <div className="sm:col-span-2">
                          <NumberSelect
                            ariaLabel="Bobot Tugas"
                            value={row.bobot}
                            options={BOBOT_TUGAS_OPTIONS}
                            suffix="%"
                            className={`${inputCls} text-xs text-right`}
                            onChange={(val) => patchRow({ bobot: val })}
                          />
                        </div>
                        <SelectWithFallback
                          ariaLabel="Kriteria Rubrik Tugas"
                          className={`${inputCls} sm:col-span-3 text-xs`}
                          placeholder="-- Pilih Kriteria --"
                          value={row.kriteria}
                          options={allKriteriaOptions}
                          onChange={(val) => patchRow({ kriteria: val })}
                        />
                        <div className="flex justify-end sm:col-span-1">
                          <button
                            type="button"
                            aria-label="Hapus baris pemetaan"
                            onClick={() =>
                              updateTugas({
                                pemetaanCpmk: tugas.pemetaanCpmk.filter((x) => x.id !== row.id),
                              })
                            }
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:text-red-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Pemetaan Soft Skill */}
                <div className="space-y-2 border-t border-slate-100 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">
                      Pemetaan Soft Skill (Tabel R1 – R4)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateTugas({
                          pemetaanSoftSkill: [
                            ...tugas.pemetaanSoftSkill,
                            {
                              id: `rts-${Date.now()}`,
                              cpmk: doc.cpmkList[0]?.kode || '',
                              subCpmk: doc.subCpmkList[0]?.kode || '',
                              cpl: doc.cplList[0]?.kode || '',
                              bobot: 1.25,
                              kriteria: 'Menggunakan rubrik percaya diri (Tabel R1)',
                            },
                          ],
                        })
                      }
                      className="text-xs font-medium text-red-700 hover:underline"
                    >
                      + Tambah Baris Soft Skill
                    </button>
                  </div>

                  {tugas.pemetaanSoftSkill.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      Tidak ada komponen soft skill pada tugas ini.
                    </p>
                  ) : (
                    tugas.pemetaanSoftSkill.map((row, rIdx) => {
                      const patchSoft = (patch: Partial<TugasPemetaanRow>) => {
                        const next = [...tugas.pemetaanSoftSkill];
                        next[rIdx] = { ...row, ...patch };
                        updateTugas({ pemetaanSoftSkill: next });
                      };
                      return (
                        <div key={row.id} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                          <SelectWithFallback
                            ariaLabel="CPMK Soft Skill"
                            className={`${inputCls} sm:col-span-2 font-mono-code text-xs`}
                            placeholder="-- CPMK --"
                            value={row.cpmk}
                            options={cpmkOptions}
                            onChange={(val) => patchSoft({ cpmk: val })}
                          />
                          <SelectWithFallback
                            ariaLabel="Sub-CPMK Soft Skill"
                            className={`${inputCls} sm:col-span-2 font-mono-code text-xs`}
                            placeholder="-- Sub-CPMK --"
                            value={row.subCpmk}
                            options={subCpmkOptions}
                            onChange={(val) => {
                              const matchedSub = doc.subCpmkList.find((s) => s.kode === val);
                              patchSoft({
                                subCpmk: val,
                                cpmk: matchedSub?.cpmkKode || row.cpmk,
                                cpl: matchedSub?.cplKode || row.cpl,
                              });
                            }}
                          />
                          <SelectWithFallback
                            ariaLabel="CPL Soft Skill"
                            className={`${inputCls} sm:col-span-2 font-mono-code text-xs`}
                            placeholder="-- CPL --"
                            value={row.cpl}
                            options={cplOptions}
                            onChange={(val) => patchSoft({ cpl: val })}
                          />
                          <div className="sm:col-span-2">
                            <NumberSelect
                              ariaLabel="Bobot Soft Skill"
                              value={row.bobot}
                              options={BOBOT_TUGAS_OPTIONS}
                              suffix="%"
                              className={`${inputCls} text-xs text-right`}
                              onChange={(val) => patchSoft({ bobot: val })}
                            />
                          </div>
                          <SelectWithFallback
                            ariaLabel="Kriteria Rubrik Soft Skill"
                            className={`${inputCls} sm:col-span-3 text-xs`}
                            placeholder="-- Pilih Rubrik --"
                            value={row.kriteria}
                            options={allKriteriaOptions}
                            onChange={(val) => patchSoft({ kriteria: val })}
                          />
                          <div className="flex justify-end sm:col-span-1">
                            <button
                              type="button"
                              aria-label="Hapus baris soft skill"
                              onClick={() =>
                                updateTugas({
                                  pemetaanSoftSkill: tugas.pemetaanSoftSkill.filter(
                                    (x) => x.id !== row.id,
                                  ),
                                })
                              }
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:text-red-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Deskripsi Tugas */}
                <div>
                  <label className={labelCls}>Deskripsi Soal / Instruksi Tugas (satu poin per baris)</label>
                  <textarea
                    rows={4}
                    className={inputCls}
                    value={tugas.deskripsiTugas.join('\n')}
                    onChange={(e) =>
                      updateTugas({ deskripsiTugas: e.target.value.split('\n') })
                    }
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (mode === 'rubrik') {
    return (
      <div className="space-y-6">
        <div className="border-b border-slate-200 pb-3">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Instrumen Penilaian (Rubrik Tabel R1 – R8)
          </h2>
          <p className="text-sm text-slate-500">
            Rubrik standar penilaian soft skill, analisis teori, laporan praktikum, video, dan poster yang terlampir dalam dokumen RPS.
          </p>
        </div>

        <div className="space-y-6">
          {doc.rubrikPenilaian.map((rubrik, rIdx) => (
            <div key={rubrik.id} className="rounded-lg border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  <span className="font-mono-code text-red-800 mr-2">{rubrik.kode}</span>
                  {rubrik.judul}
                </h3>
              </div>

              {rubrik.tipe === 'checklist-4' && rubrik.itemsChecklist && (
                <div className="space-y-2">
                  <label className={labelCls}>Aspek Penilaian Skala 1–4 (satu per baris)</label>
                  <textarea
                    rows={6}
                    className={inputCls}
                    value={rubrik.itemsChecklist.join('\n')}
                    onChange={(e) => {
                      const next = [...doc.rubrikPenilaian];
                      next[rIdx] = { ...rubrik, itemsChecklist: e.target.value.split('\n') };
                      onChange({ ...doc, rubrikPenilaian: next });
                    }}
                  />
                </div>
              )}

              {rubrik.tipe === 'matriks-5' && rubrik.aspekMatriks && (
                <div className="space-y-2">
                  <label className={labelCls}>Aspek Penilaian Skala 0–100 (satu per baris)</label>
                  <textarea
                    rows={5}
                    className={inputCls}
                    value={rubrik.aspekMatriks.map((a) => a.aspek).join('\n')}
                    onChange={(e) => {
                      const next = [...doc.rubrikPenilaian];
                      next[rIdx] = {
                        ...rubrik,
                        aspekMatriks: e.target.value.split('\n').map((txt, idx) => ({
                          id: rubrik.aspekMatriks?.[idx]?.id || `r5-${idx}`,
                          aspek: txt,
                        })),
                      };
                      onChange({ ...doc, rubrikPenilaian: next });
                    }}
                  />
                </div>
              )}

              {rubrik.tipe === 'indikator-4' && rubrik.aspekIndikator && (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <th className="p-2 w-48">Aspek Penilaian</th>
                        <th className="p-2">Skor 4</th>
                        <th className="p-2">Skor 3</th>
                        <th className="p-2">Skor 2</th>
                        <th className="p-2">Skor 1</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {rubrik.aspekIndikator.map((asp) => (
                        <tr key={asp.id} className="align-top">
                          <td className="p-2 font-medium text-slate-800">{asp.aspek}</td>
                          <td className="p-2 text-slate-600">{asp.indikatorSkor4}</td>
                          <td className="p-2 text-slate-600">{asp.indikatorSkor3}</td>
                          <td className="p-2 text-slate-600">{asp.indikatorSkor2}</td>
                          <td className="p-2 text-slate-600">{asp.indikatorSkor1}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Pengesahan & Riwayat Revisi
  const updatePerson = (
    key: keyof RpsDocument['pengesahan'],
    field: 'nama' | 'jabatan',
    val: string,
  ) => {
    onChange({
      ...doc,
      pengesahan: {
        ...doc.pengesahan,
        [key]: { ...doc.pengesahan[key], [field]: val },
      },
    });
  };

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <div className="border-b border-slate-200 pb-3">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Lembar Pengesahan RPS
          </h2>
          <p className="text-sm text-slate-500">
            Pejabat penandatangan dokumen RPS sesuai alur penjaminan mutu fakultas.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(
            [
              ['disiapkan', 'Disiapkan Oleh'],
              ['diperiksa', 'Diperiksa Oleh'],
              ['disetujui', 'Disetujui Oleh'],
              ['disahkan', 'Disahkan Oleh'],
            ] as const
          ).map(([key, title]) => (
            <div key={key} className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
              <h3 className="text-xs font-semibold text-slate-700">{title}</h3>
              <div>
                <label className={labelCls}>Nama Lengkap &amp; Gelar</label>
                <input
                  type="text"
                  className={inputCls}
                  value={doc.pengesahan[key].nama}
                  onChange={(e) => updatePerson(key, 'nama', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Jabatan</label>
                <input
                  type="text"
                  className={inputCls}
                  value={doc.pengesahan[key].jabatan}
                  onChange={(e) => updatePerson(key, 'jabatan', e.target.value)}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Lampiran Riwayat Perubahan Rekaman
            </h2>
          </div>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...doc,
                riwayatRevisi: [
                  ...doc.riwayatRevisi,
                  {
                    id: `rev-${Date.now()}`,
                    revisiKe: String(doc.riwayatRevisi.length + 1),
                    tanggalRevisi: getTodayIndonesianDate(),
                    uraianRevisi: '',
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Riwayat Revisi
          </button>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-3 py-2.5 w-28">Revisi Ke-</th>
                <th className="px-3 py-2.5 w-52">Tanggal Revisi</th>
                <th className="px-3 py-2.5">Uraian Revisi</th>
                <th className="px-3 py-2.5 w-12 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {doc.riwayatRevisi.map((rev, idx) => (
                <tr key={rev.id} className="align-top">
                  <td className="p-2">
                    <StringNumberSelect
                      ariaLabel={`Revisi ke-${rev.revisiKe}`}
                      className={`${inputCls} text-xs`}
                      value={rev.revisiKe}
                      options={REVISI_NUMBERS}
                      onChange={(val) => {
                        const next = [...doc.riwayatRevisi];
                        next[idx] = { ...rev, revisiKe: val };
                        onChange({ ...doc, riwayatRevisi: next });
                      }}
                    />
                  </td>
                  <td className="p-2">
                    <IndonesianDateInput
                      ariaLabel={`Tanggal revisi ${rev.revisiKe}`}
                      className={`${inputCls} text-xs`}
                      value={rev.tanggalRevisi}
                      onChange={(val) => {
                        const next = [...doc.riwayatRevisi];
                        next[idx] = { ...rev, tanggalRevisi: val };
                        onChange({ ...doc, riwayatRevisi: next });
                      }}
                    />
                  </td>
                  <td className="p-2">
                    <input
                      type="text"
                      className={inputCls}
                      value={rev.uraianRevisi}
                      onChange={(e) => {
                        const next = [...doc.riwayatRevisi];
                        next[idx] = { ...rev, uraianRevisi: e.target.value };
                        onChange({ ...doc, riwayatRevisi: next });
                      }}
                    />
                  </td>
                  <td className="p-2 text-right">
                    <button
                      type="button"
                      aria-label="Hapus riwayat"
                      onClick={() =>
                        onChange({
                          ...doc,
                          riwayatRevisi: doc.riwayatRevisi.filter((x) => x.id !== rev.id),
                        })
                      }
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:text-red-700"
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
    </div>
  );
}
