import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Copy,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { DEFAULT_RUBRIK_PENILAIAN } from '../../data/sampleRps';
import type { RubrikAspekSkor, RubrikPenilaian } from '../../types/rps';
import { useConfirm } from '../ConfirmDialogProvider';

interface RubrikEditorSectionProps {
  rubrikPenilaian: RubrikPenilaian[];
  onChange: (next: RubrikPenilaian[]) => void;
}

const inputCls =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/15';
const labelCls = 'block text-xs font-medium text-slate-700 mb-1';

const TIPE_LABELS: Record<RubrikPenilaian['tipe'], string> = {
  'checklist-4': 'Checklist Skala 1–4',
  'indikator-4': 'Indikator Deskriptif (Skor 4–1)',
  'matriks-5': 'Matriks Skala 0–100 (5 Rentang)',
};

function createNewRubrik(
  tipe: RubrikPenilaian['tipe'],
  nextNumber: number,
): RubrikPenilaian {
  const id = `rubrik-${Date.now()}`;
  const kode = `Tabel R${nextNumber}`;
  if (tipe === 'checklist-4') {
    return {
      id,
      kode,
      judul: 'Rubrik Penilaian Baru (Checklist)',
      tipe,
      itemsChecklist: ['Aspek penilaian ke-1'],
    };
  }
  if (tipe === 'matriks-5') {
    return {
      id,
      kode,
      judul: 'Rubrik Penilaian Baru (Skala 0–100)',
      tipe,
      aspekMatriks: [{ id: `${id}-m1`, aspek: 'Ketepatan analisis dan penyelesaian masalah' }],
    };
  }
  return {
    id,
    kode,
    judul: 'Rubrik Penilaian Baru (Indikator Skor 1–4)',
    tipe,
    aspekIndikator: [
      {
        id: `${id}-a1`,
        aspek: 'Aspek Penilaian 1',
        indikatorSkor4: 'Memenuhi seluruh kriteria dengan sangat baik.',
        indikatorSkor3: 'Memenuhi sebagian besar kriteria dengan baik.',
        indikatorSkor2: 'Memenuhi sebagian kriteria namun kurang lengkap.',
        indikatorSkor1: 'Tidak memenuhi kriteria minimal.',
      },
    ],
  };
}

function convertRubrikType(
  rubrik: RubrikPenilaian,
  nextTipe: RubrikPenilaian['tipe'],
): RubrikPenilaian {
  if (rubrik.tipe === nextTipe) return rubrik;

  // Extract aspect titles from existing data so switching type never loses aspect labels
  const existingTitles: string[] =
    rubrik.tipe === 'checklist-4'
      ? rubrik.itemsChecklist ?? []
      : rubrik.tipe === 'matriks-5'
        ? (rubrik.aspekMatriks ?? []).map((m) => m.aspek)
        : (rubrik.aspekIndikator ?? []).map((a) => a.aspek);

  const safeTitles = existingTitles.filter((t) => t.trim()).length > 0
    ? existingTitles.filter((t) => t.trim())
    : ['Aspek Penilaian 1'];

  if (nextTipe === 'checklist-4') {
    return {
      id: rubrik.id,
      kode: rubrik.kode,
      judul: rubrik.judul,
      tipe: 'checklist-4',
      itemsChecklist: safeTitles,
    };
  }
  if (nextTipe === 'matriks-5') {
    return {
      id: rubrik.id,
      kode: rubrik.kode,
      judul: rubrik.judul,
      tipe: 'matriks-5',
      aspekMatriks: safeTitles.map((aspek, idx) => ({
        id: rubrik.aspekMatriks?.[idx]?.id || `${rubrik.id}-m-${Date.now()}-${idx}`,
        aspek,
      })),
    };
  }
  return {
    id: rubrik.id,
    kode: rubrik.kode,
    judul: rubrik.judul,
    tipe: 'indikator-4',
    aspekIndikator: safeTitles.map((aspek, idx) => {
      const existing = rubrik.aspekIndikator?.[idx];
      return (
        existing ?? {
          id: `${rubrik.id}-a-${Date.now()}-${idx}`,
          aspek,
          indikatorSkor4: '',
          indikatorSkor3: '',
          indikatorSkor2: '',
          indikatorSkor1: '',
        }
      );
    }),
  };
}

function getAspectCount(rubrik: RubrikPenilaian): number {
  if (rubrik.tipe === 'checklist-4') return rubrik.itemsChecklist?.length ?? 0;
  if (rubrik.tipe === 'matriks-5') return rubrik.aspekMatriks?.length ?? 0;
  return rubrik.aspekIndikator?.length ?? 0;
}

export function RubrikEditorSection({ rubrikPenilaian, onChange }: RubrikEditorSectionProps) {
  const confirm = useConfirm();
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const [bulkModeIds, setBulkModeIds] = useState<Record<string, boolean>>({});
  const [newTipe, setNewTipe] = useState<RubrikPenilaian['tipe']>('indikator-4');
  const [templateToAdd, setTemplateToAdd] = useState('');

  const toggleCollapsed = (id: string) => {
    setCollapsedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAll = () => setCollapsedIds({});
  const collapseAll = () => {
    const next: Record<string, boolean> = {};
    rubrikPenilaian.forEach((r) => {
      next[r.id] = true;
    });
    setCollapsedIds(next);
  };

  const updateRubrikAt = (rIdx: number, updated: RubrikPenilaian) => {
    const next = [...rubrikPenilaian];
    next[rIdx] = updated;
    onChange(next);
  };

  const handleChangeRubrikFormat = async (
    rIdx: number,
    rubrik: RubrikPenilaian,
    nextTipe: RubrikPenilaian['tipe'],
  ) => {
    if (nextTipe === rubrik.tipe) return;
    const ok = await confirm({
      operation: 'update',
      title: 'Ubah Format Rubrik Penilaian?',
      message: `Ubah format "${rubrik.kode || 'Rubrik'}" dari "${TIPE_LABELS[rubrik.tipe]}" menjadi "${TIPE_LABELS[nextTipe]}"? Struktur kolom rubrik akan disesuaikan.`,
      confirmLabel: 'Ya, Ubah Format',
    });
    if (!ok) return;
    updateRubrikAt(rIdx, convertRubrikType(rubrik, nextTipe));
  };

  const moveRubrik = async (rIdx: number, dir: -1 | 1) => {
    const target = rIdx + dir;
    if (target < 0 || target >= rubrikPenilaian.length) return;
    const rubrik = rubrikPenilaian[rIdx];
    const ok = await confirm({
      operation: 'update',
      title: dir < 0 ? 'Naikkan Urutan Rubrik?' : 'Turunkan Urutan Rubrik?',
      message: `Pindahkan "${rubrik.kode || 'Rubrik'}" ${dir < 0 ? 'ke atas' : 'ke bawah'} menjadi posisi #${target + 1}?`,
      confirmLabel: 'Ya, Pindahkan',
    });
    if (!ok) return;
    const next = [...rubrikPenilaian];
    const [moved] = next.splice(rIdx, 1);
    next.splice(target, 0, moved);
    onChange(next);
  };

  const duplicateRubrik = async (rIdx: number) => {
    const src = rubrikPenilaian[rIdx];
    const ok = await confirm({
      operation: 'create',
      title: 'Duplikat Rubrik Penilaian?',
      message: `Buat salinan dari "${src.kode} — ${src.judul}" sebagai Tabel R${rubrikPenilaian.length + 1}?`,
      confirmLabel: 'Ya, Duplikat',
    });
    if (!ok) return;

    const copy: RubrikPenilaian = {
      ...structuredClone(src),
      id: `rubrik-${Date.now()}`,
      kode: `Tabel R${rubrikPenilaian.length + 1}`,
      judul: `${src.judul} (Salinan)`,
    };
    const next = [...rubrikPenilaian];
    next.splice(rIdx + 1, 0, copy);
    onChange(next);
    setCollapsedIds((prev) => ({ ...prev, [copy.id]: false }));
  };

  const deleteRubrik = async (rubrik: RubrikPenilaian) => {
    const ok = await confirm({
      operation: 'delete',
      title: 'Hapus Rubrik Penilaian?',
      message: `Hapus "${rubrik.kode || 'Rubrik'} — ${rubrik.judul || 'Tanpa Judul'}" beserta seluruh aspek penilaiannya?`,
      confirmLabel: 'Ya, Hapus Rubrik',
    });
    if (!ok) return;
    onChange(rubrikPenilaian.filter((x) => x.id !== rubrik.id));
  };

  const handleAddNew = async () => {
    const nextCode = `Tabel R${rubrikPenilaian.length + 1}`;
    const ok = await confirm({
      operation: 'create',
      title: 'Tambah Rubrik Penilaian Baru?',
      message: `Tambahkan ${nextCode} dengan format "${TIPE_LABELS[newTipe]}"?`,
      confirmLabel: 'Ya, Tambah Rubrik',
    });
    if (!ok) return;

    const created = createNewRubrik(newTipe, rubrikPenilaian.length + 1);
    onChange([...rubrikPenilaian, created]);
    setCollapsedIds((prev) => ({ ...prev, [created.id]: false }));
  };

  const handleAddFromTemplate = async (templateId: string) => {
    setTemplateToAdd('');
    const found = DEFAULT_RUBRIK_PENILAIAN.find((r) => r.id === templateId);
    if (!found) return;
    const ok = await confirm({
      operation: 'create',
      title: 'Sisipkan Template Rubrik Standar?',
      message: `Tambahkan template "${found.kode} — ${found.judul}" ke daftar rubrik RPS?`,
      confirmLabel: 'Ya, Sisipkan',
    });
    if (!ok) return;

    const clone: RubrikPenilaian = {
      ...structuredClone(found),
      id: `rubrik-${Date.now()}`,
    };
    onChange([...rubrikPenilaian, clone]);
    setCollapsedIds((prev) => ({ ...prev, [clone.id]: false }));
  };

  const handleResetDefaults = async () => {
    const ok = await confirm({
      operation: 'update',
      title: 'Pulihkan Rubrik R1–R8 Standar?',
      message:
        'Seluruh daftar rubrik saat ini akan diganti dengan set rubrik standar R1–R8 bawaan. Perubahan khusus Anda pada rubrik akan tertimpa.',
      confirmLabel: 'Ya, Pulihkan R1–R8',
    });
    if (!ok) return;

    const fresh = structuredClone(DEFAULT_RUBRIK_PENILAIAN);
    onChange(fresh);
    setCollapsedIds({});
  };

  const moveArrayItem = <T,>(arr: T[], idx: number, dir: -1 | 1): T[] => {
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return arr;
    const next = [...arr];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    return next;
  };

  return (
    <div className="space-y-6">
      {/* Header & Action Bar */}
      <div className="space-y-4 border-b border-slate-200 pb-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Instrumen Penilaian (Rubrik Tabel R1 – R8+)
            </h2>
            <p className="text-sm text-slate-500">
              Tambah, sunting, atur urutan, atau sesuaikan rubrik penilaian untuk setiap tugas dan
              proyek akhir.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={expandAll}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Buka Semua
            </button>
            <button
              type="button"
              onClick={collapseAll}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Ringkas Semua
            </button>

            <button
              type="button"
              onClick={() => void handleResetDefaults()}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Pulihkan R1–R8 Standar
            </button>
          </div>
        </div>

        {/* Add New & Quick-Add Template Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Pilih Format Rubrik Baru"
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-red-700 focus:outline-none"
              value={newTipe}
              onChange={(e) => setNewTipe(e.target.value as RubrikPenilaian['tipe'])}
            >
              <option value="indikator-4">Indikator Deskriptif (Skor 4–1)</option>
              <option value="checklist-4">Checklist Skala 1–4</option>
              <option value="matriks-5">Matriks Skala 0–100 (5 Rentang)</option>
            </select>
            <button
              type="button"
              onClick={() => void handleAddNew()}
              className="inline-flex items-center gap-1.5 rounded-md bg-red-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-900"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Rubrik Baru
            </button>
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Sisipkan Template Rubrik Standar"
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-red-700 focus:outline-none"
              value={templateToAdd}
              onChange={(e) => void handleAddFromTemplate(e.target.value)}
            >
              <option value="">+ Sisipkan dari Template R1–R8...</option>
              {DEFAULT_RUBRIK_PENILAIAN.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.kode} — {tpl.judul}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Quick Jump Index */}
        {rubrikPenilaian.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-slate-500 mr-1">Lompat ke:</span>
            {rubrikPenilaian.map((rb) => (
              <button
                key={rb.id}
                type="button"
                onClick={() => {
                  setCollapsedIds((prev) => ({ ...prev, [rb.id]: false }));
                  document.getElementById(`rubrik-card-${rb.id}`)?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start',
                  });
                }}
                className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono-code text-[11px] text-slate-700 hover:border-red-700 hover:text-red-800"
              >
                {rb.kode || 'Rubrik'}
              </button>
            ))}
          </div>
        )}
      </div>

      {rubrikPenilaian.length === 0 && (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center space-y-2">
          <p className="text-sm font-medium text-slate-700">
            Belum ada rubrik penilaian pada dokumen RPS ini.
          </p>
          <p className="text-xs text-slate-500">
            Tambahkan rubrik baru di atas atau klik &ldquo;Pulihkan R1–R8 Standar&rdquo;.
          </p>
        </div>
      )}

      {/* Rubrik Cards */}
      <div className="space-y-5">
        {rubrikPenilaian.map((rubrik, rIdx) => {
          const isCollapsed = Boolean(collapsedIds[rubrik.id]);
          const isBulkMode = Boolean(bulkModeIds[rubrik.id]);
          const aspectCount = getAspectCount(rubrik);

          return (
            <div
              key={rubrik.id}
              id={`rubrik-card-${rubrik.id}`}
              className="rounded-lg border border-slate-200 bg-white shadow-xs"
            >
              {/* Card Top Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-3">
                <button
                  type="button"
                  onClick={() => toggleCollapsed(rubrik.id)}
                  className="flex flex-1 min-w-[240px] items-center gap-2 text-left"
                >
                  {isCollapsed ? (
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
                  )}
                  <span className="font-mono-code text-xs font-bold text-red-800 shrink-0">
                    {rubrik.kode || 'Tanpa Kode'}
                  </span>
                  <span className="text-sm font-semibold text-slate-900 truncate">
                    {rubrik.judul || 'Tanpa Judul'}
                  </span>
                  <span className="ml-1 shrink-0 rounded bg-slate-200/80 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                    {TIPE_LABELS[rubrik.tipe]} · {aspectCount} aspek
                  </span>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={`Pindahkan ${rubrik.kode} ke atas`}
                    disabled={rIdx === 0}
                    onClick={() => void moveRubrik(rIdx, -1)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200/70 disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Pindahkan ${rubrik.kode} ke bawah`}
                    disabled={rIdx === rubrikPenilaian.length - 1}
                    onClick={() => void moveRubrik(rIdx, 1)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200/70 disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Duplikat ${rubrik.kode}`}
                    title="Duplikat rubrik ini"
                    onClick={() => void duplicateRubrik(rIdx)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200/70 hover:text-slate-900"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus ${rubrik.kode}`}
                    title="Hapus rubrik"
                    onClick={() => void deleteRubrik(rubrik)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {!isCollapsed && (
                <div className="p-5 space-y-5">
                  {/* Metadata Fields */}
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                    <div className="md:col-span-3">
                      <label className={labelCls}>Kode Tabel Rubrik</label>
                      <input
                        type="text"
                        aria-label={`Kode rubrik ${rIdx + 1}`}
                        placeholder="mis. Tabel R1"
                        className={`${inputCls} font-mono-code font-semibold text-red-900`}
                        value={rubrik.kode}
                        onChange={(e) =>
                          updateRubrikAt(rIdx, { ...rubrik, kode: e.target.value })
                        }
                      />
                    </div>
                    <div className="md:col-span-5">
                      <label className={labelCls}>Judul Rubrik</label>
                      <input
                        type="text"
                        aria-label={`Judul rubrik ${rIdx + 1}`}
                        placeholder="Judul instrumen penilaian"
                        className={inputCls}
                        value={rubrik.judul}
                        onChange={(e) =>
                          updateRubrikAt(rIdx, { ...rubrik, judul: e.target.value })
                        }
                      />
                    </div>
                    <div className="md:col-span-4">
                      <label className={labelCls}>Format Rubrik</label>
                      <select
                        aria-label={`Format rubrik ${rIdx + 1}`}
                        className={inputCls}
                        value={rubrik.tipe}
                        onChange={(e) =>
                          void handleChangeRubrikFormat(
                            rIdx,
                            rubrik,
                            e.target.value as RubrikPenilaian['tipe'],
                          )
                        }
                      >
                        <option value="checklist-4">Checklist Skala 1–4 (R1)</option>
                        <option value="indikator-4">Indikator Deskriptif Skor 4–1 (R2–R4, R6–R8)</option>
                        <option value="matriks-5">Matriks Skala 0–100 (R5)</option>
                      </select>
                    </div>
                  </div>

                  {/* Checklist-4 Editor */}
                  {rubrik.tipe === 'checklist-4' && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-xs font-semibold text-slate-700">
                            Daftar Aspek Penilaian (Skala 1–4: Jarang s.d. Selalu Dilakukan)
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setBulkModeIds((prev) => ({
                                ...prev,
                                [rubrik.id]: !prev[rubrik.id],
                              }))
                            }
                            className="text-xs font-medium text-slate-600 hover:text-slate-900 underline"
                          >
                            {isBulkMode ? 'Mode Baris Terstruktur' : 'Edit Cepat (Per Baris Teks)'}
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await confirm({
                                operation: 'create',
                                title: 'Tambah Aspek Checklist?',
                                message: `Tambahkan aspek penilaian baru ke dalam "${rubrik.kode}"?`,
                                confirmLabel: 'Ya, Tambah Aspek',
                              });
                              if (!ok) return;
                              updateRubrikAt(rIdx, {
                                ...rubrik,
                                itemsChecklist: [...(rubrik.itemsChecklist ?? []), ''],
                              });
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Tambah Aspek
                          </button>
                        </div>
                      </div>

                      {isBulkMode ? (
                        <textarea
                          rows={7}
                          className={inputCls}
                          value={(rubrik.itemsChecklist ?? []).join('\n')}
                          onChange={(e) =>
                            updateRubrikAt(rIdx, {
                              ...rubrik,
                              itemsChecklist: e.target.value.split('\n'),
                            })
                          }
                        />
                      ) : (
                        <div className="space-y-2">
                          {(rubrik.itemsChecklist ?? []).map((item, itemIdx) => (
                            <div key={itemIdx} className="flex items-center gap-2">
                              <span className="w-6 shrink-0 font-mono-code text-xs text-slate-500 text-right">
                                {itemIdx + 1}.
                              </span>
                              <input
                                type="text"
                                aria-label={`Aspek checklist ${itemIdx + 1}`}
                                className={inputCls}
                                value={item}
                                onChange={(e) => {
                                  const nextItems = [...(rubrik.itemsChecklist ?? [])];
                                  nextItems[itemIdx] = e.target.value;
                                  updateRubrikAt(rIdx, { ...rubrik, itemsChecklist: nextItems });
                                }}
                              />
                              <button
                                type="button"
                                aria-label="Naikkan aspek"
                                disabled={itemIdx === 0}
                                onClick={() =>
                                  updateRubrikAt(rIdx, {
                                    ...rubrik,
                                    itemsChecklist: moveArrayItem(
                                      rubrik.itemsChecklist ?? [],
                                      itemIdx,
                                      -1,
                                    ),
                                  })
                                }
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                aria-label="Turunkan aspek"
                                disabled={itemIdx === (rubrik.itemsChecklist?.length ?? 0) - 1}
                                onClick={() =>
                                  updateRubrikAt(rIdx, {
                                    ...rubrik,
                                    itemsChecklist: moveArrayItem(
                                      rubrik.itemsChecklist ?? [],
                                      itemIdx,
                                      1,
                                    ),
                                  })
                                }
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                aria-label="Hapus aspek checklist"
                                onClick={async () => {
                                  const ok = await confirm({
                                    operation: 'delete',
                                    title: 'Hapus Aspek Checklist?',
                                    message: `Hapus aspek ke-${itemIdx + 1}${item.trim() ? ` ("${item.trim()}")` : ''} dari "${rubrik.kode}"?`,
                                    confirmLabel: 'Ya, Hapus Aspek',
                                  });
                                  if (!ok) return;
                                  updateRubrikAt(rIdx, {
                                    ...rubrik,
                                    itemsChecklist: (rubrik.itemsChecklist ?? []).filter(
                                      (_, idx) => idx !== itemIdx,
                                    ),
                                  });
                                }}
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-700"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Matriks-5 Editor */}
                  {rubrik.tipe === 'matriks-5' && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="space-y-0.5">
                          <span className="text-xs font-semibold text-slate-700 block">
                            Daftar Aspek Penilaian Matriks Skala 0–100
                          </span>
                          <span className="text-[11px] text-slate-500">
                            Kolom otomatis di dokumen: Sangat Baik (≥80), Baik (70–79), Cukup (60–69),
                            Kurang (50–59), Sangat Kurang (≤49).
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await confirm({
                              operation: 'create',
                              title: 'Tambah Aspek Matriks?',
                              message: `Tambahkan aspek penilaian baru ke dalam "${rubrik.kode}"?`,
                              confirmLabel: 'Ya, Tambah Aspek',
                            });
                            if (!ok) return;
                            updateRubrikAt(rIdx, {
                              ...rubrik,
                              aspekMatriks: [
                                ...(rubrik.aspekMatriks ?? []),
                                { id: `${rubrik.id}-m-${Date.now()}`, aspek: '' },
                              ],
                            });
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Tambah Aspek
                        </button>
                      </div>

                      <div className="space-y-2">
                        {(rubrik.aspekMatriks ?? []).map((item, itemIdx) => (
                          <div key={item.id} className="flex items-center gap-2">
                            <span className="w-6 shrink-0 font-mono-code text-xs text-slate-500 text-right">
                              {itemIdx + 1}.
                            </span>
                            <input
                              type="text"
                              aria-label={`Aspek matriks ${itemIdx + 1}`}
                              className={inputCls}
                              value={item.aspek}
                              onChange={(e) => {
                                const nextList = [...(rubrik.aspekMatriks ?? [])];
                                nextList[itemIdx] = { ...item, aspek: e.target.value };
                                updateRubrikAt(rIdx, { ...rubrik, aspekMatriks: nextList });
                              }}
                            />
                            <button
                              type="button"
                              aria-label="Naikkan aspek matriks"
                              disabled={itemIdx === 0}
                              onClick={() =>
                                updateRubrikAt(rIdx, {
                                  ...rubrik,
                                  aspekMatriks: moveArrayItem(
                                    rubrik.aspekMatriks ?? [],
                                    itemIdx,
                                    -1,
                                  ),
                                })
                              }
                              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label="Turunkan aspek matriks"
                              disabled={itemIdx === (rubrik.aspekMatriks?.length ?? 0) - 1}
                              onClick={() =>
                                updateRubrikAt(rIdx, {
                                  ...rubrik,
                                  aspekMatriks: moveArrayItem(
                                    rubrik.aspekMatriks ?? [],
                                    itemIdx,
                                    1,
                                  ),
                                })
                              }
                              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label="Hapus aspek matriks"
                              onClick={async () => {
                                const ok = await confirm({
                                  operation: 'delete',
                                  title: 'Hapus Aspek Matriks?',
                                  message: `Hapus aspek ke-${itemIdx + 1}${item.aspek.trim() ? ` ("${item.aspek.trim()}")` : ''} dari "${rubrik.kode}"?`,
                                  confirmLabel: 'Ya, Hapus Aspek',
                                });
                                if (!ok) return;
                                updateRubrikAt(rIdx, {
                                  ...rubrik,
                                  aspekMatriks: (rubrik.aspekMatriks ?? []).filter(
                                    (x) => x.id !== item.id,
                                  ),
                                });
                              }}
                              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Indikator-4 Editor */}
                  {rubrik.tipe === 'indikator-4' && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-700">
                          Aspek &amp; Indikator Skor (Skala 4 hingga 1)
                        </span>
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await confirm({
                              operation: 'create',
                              title: 'Tambah Aspek Indikator?',
                              message: `Tambahkan aspek penilaian indikator skor 4–1 baru ke "${rubrik.kode}"?`,
                              confirmLabel: 'Ya, Tambah Aspek',
                            });
                            if (!ok) return;
                            const newAsp: RubrikAspekSkor = {
                              id: `${rubrik.id}-a-${Date.now()}`,
                              aspek: '',
                              indikatorSkor4: '',
                              indikatorSkor3: '',
                              indikatorSkor2: '',
                              indikatorSkor1: '',
                            };
                            updateRubrikAt(rIdx, {
                              ...rubrik,
                              aspekIndikator: [...(rubrik.aspekIndikator ?? []), newAsp],
                            });
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Tambah Aspek Indikator
                        </button>
                      </div>

                      <div className="space-y-4">
                        {(rubrik.aspekIndikator ?? []).map((asp, aspIdx) => {
                          const patchAspek = (patch: Partial<RubrikAspekSkor>) => {
                            const nextList = [...(rubrik.aspekIndikator ?? [])];
                            nextList[aspIdx] = { ...asp, ...patch };
                            updateRubrikAt(rIdx, { ...rubrik, aspekIndikator: nextList });
                          };

                          return (
                            <div
                              key={asp.id}
                              className="rounded-md border border-slate-200 bg-slate-50/60 p-3.5 space-y-3"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono-code text-xs font-semibold text-slate-500 w-6">
                                  {aspIdx + 1}.
                                </span>
                                <input
                                  type="text"
                                  aria-label={`Nama aspek indikator ${aspIdx + 1}`}
                                  placeholder="Nama aspek yang dinilai..."
                                  className={`${inputCls} flex-1 font-medium`}
                                  value={asp.aspek}
                                  onChange={(e) => patchAspek({ aspek: e.target.value })}
                                />
                                <button
                                  type="button"
                                  aria-label="Naikkan aspek indikator"
                                  disabled={aspIdx === 0}
                                  onClick={() =>
                                    updateRubrikAt(rIdx, {
                                      ...rubrik,
                                      aspekIndikator: moveArrayItem(
                                        rubrik.aspekIndikator ?? [],
                                        aspIdx,
                                        -1,
                                      ),
                                    })
                                  }
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-white hover:text-slate-700 disabled:opacity-30"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  aria-label="Turunkan aspek indikator"
                                  disabled={aspIdx === (rubrik.aspekIndikator?.length ?? 0) - 1}
                                  onClick={() =>
                                    updateRubrikAt(rIdx, {
                                      ...rubrik,
                                      aspekIndikator: moveArrayItem(
                                        rubrik.aspekIndikator ?? [],
                                        aspIdx,
                                        1,
                                      ),
                                    })
                                  }
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-white hover:text-slate-700 disabled:opacity-30"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Hapus aspek indikator ${aspIdx + 1}`}
                                  onClick={async () => {
                                    const ok = await confirm({
                                      operation: 'delete',
                                      title: 'Hapus Aspek Indikator?',
                                      message: `Hapus aspek ke-${aspIdx + 1}${asp.aspek.trim() ? ` ("${asp.aspek.trim()}")` : ''} dari "${rubrik.kode}"?`,
                                      confirmLabel: 'Ya, Hapus Aspek',
                                    });
                                    if (!ok) return;
                                    updateRubrikAt(rIdx, {
                                      ...rubrik,
                                      aspekIndikator: (rubrik.aspekIndikator ?? []).filter(
                                        (x) => x.id !== asp.id,
                                      ),
                                    });
                                  }}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-700"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>

                              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-4">
                                <div>
                                  <label className="block text-[11px] font-semibold text-emerald-800 mb-1">
                                    Skor 4 (Sangat Baik)
                                  </label>
                                  <textarea
                                    rows={3}
                                    aria-label={`${asp.aspek || `Aspek ${aspIdx + 1}`} Skor 4`}
                                    className={`${inputCls} text-xs`}
                                    value={asp.indikatorSkor4}
                                    onChange={(e) =>
                                      patchAspek({ indikatorSkor4: e.target.value })
                                    }
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] font-semibold text-sky-800 mb-1">
                                    Skor 3 (Baik)
                                  </label>
                                  <textarea
                                    rows={3}
                                    aria-label={`${asp.aspek || `Aspek ${aspIdx + 1}`} Skor 3`}
                                    className={`${inputCls} text-xs`}
                                    value={asp.indikatorSkor3}
                                    onChange={(e) =>
                                      patchAspek({ indikatorSkor3: e.target.value })
                                    }
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] font-semibold text-amber-800 mb-1">
                                    Skor 2 (Cukup)
                                  </label>
                                  <textarea
                                    rows={3}
                                    aria-label={`${asp.aspek || `Aspek ${aspIdx + 1}`} Skor 2`}
                                    className={`${inputCls} text-xs`}
                                    value={asp.indikatorSkor2}
                                    onChange={(e) =>
                                      patchAspek({ indikatorSkor2: e.target.value })
                                    }
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] font-semibold text-rose-800 mb-1">
                                    Skor 1 (Kurang)
                                  </label>
                                  <textarea
                                    rows={3}
                                    aria-label={`${asp.aspek || `Aspek ${aspIdx + 1}`} Skor 1`}
                                    className={`${inputCls} text-xs`}
                                    value={asp.indikatorSkor1}
                                    onChange={(e) =>
                                      patchAspek({ indikatorSkor1: e.target.value })
                                    }
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
