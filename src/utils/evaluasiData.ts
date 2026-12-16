import type { RpsDocument, SubCpmkItem } from '../types/rps';

export type InstrumenKategori = 'Tugas' | 'Kuis' | 'UTS' | 'UAS' | 'Softskill';

export interface InstrumentSubItem {
  cpmk: string;
  subCpmk: string;
  softskill: string;
  cpl: string;
  bobot: number;
  keterangan: string;
}

export interface InstrumentGroup {
  pertemuan: string;
  nama: string;
  kategori: InstrumenKategori;
  items: InstrumentSubItem[];
}

export interface FlatInstrumentRow {
  group: InstrumentGroup;
  item: InstrumentSubItem;
  isFirstInGroup: boolean;
  groupBobot: number;
  ketCpmk: string;
  ketSubCpmk: string;
  taksonomi: string;
}

export interface KategoriRekapItem {
  kategori: InstrumenKategori;
  kelompok: 'Penilaian Formatif' | 'Penilaian Sumatif' | 'Penilaian Soft Skill';
  target: number;
  aktual: number;
  sesuai: boolean;
}

export interface SoftSkillRekapItem {
  aspek: string;
  aktual: number;
}

export interface CplRekapItem {
  kode: string;
  kategori: string;
  deskripsi: string;
  aktual: number;
}

export interface SubCpmkPertemuanRow {
  pertemuan: string;
  subCpmk: string;
  bobot: number;
  isFirstInGroup: boolean;
}

export interface SubCpmkRekapItem {
  kode: string;
  cpmkKode: string;
  cplKode: string;
  deskripsi: string;
  taksonomi: string;
  aktual: number;
}

export interface EvaluasiSummaryData {
  groups: InstrumentGroup[];
  flatRows: FlatInstrumentRow[];
  targets: Record<InstrumenKategori, number>;
  kategoriBreakdown: KategoriRekapItem[];
  softSkillBreakdown: SoftSkillRekapItem[];
  cplBreakdown: CplRekapItem[];
  bobotPerPertemuan: SubCpmkPertemuanRow[];
  subCpmkRekap: SubCpmkRekapItem[];
  detectedSoftSub: string;
  totalBobot: number;
  totalSoftSkill: number;
  totalCpl: number;
  totalSubCpmk: number;
}

export const SOFT_SKILL_LABELS = [
  'Percaya diri',
  'Komunikasi',
  'Kolaborasi',
  'Empati',
  'Kepemimpinan',
  'Problem Solving',
] as const;

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function cleanPertemuanText(raw: string): string {
  const cleaned = raw
    .replace(/pertemuan\s*ke[-\s:]*/gi, '')
    .replace(/pertemuan\s*/gi, '')
    .replace(/\s*&\s*/g, ', ')
    .trim();
  return cleaned || '-';
}

function detectSoftskillAspect(kriteria: string, fallbackIdx = 0): string {
  const lower = kriteria.toLowerCase();
  if (lower.includes('percaya diri')) return 'Percaya Diri';
  if (lower.includes('komunikasi')) return 'Komunikasi';
  if (lower.includes('kolaborasi')) return 'Kolaborasi';
  if (lower.includes('empati')) return 'Empati';
  if (lower.includes('kepemimpinan')) return 'Kepemimpinan';
  if (lower.includes('problem solving') || lower.includes('pemecahan masalah')) {
    return 'Problem Solving';
  }
  const defaults = ['Percaya Diri', 'Kolaborasi', 'Komunikasi', 'Problem Solving'];
  return defaults[fallbackIdx % defaults.length];
}

function detectKategoriFromJudul(judul: string): InstrumenKategori {
  if (/kuis|quiz/i.test(judul)) return 'Kuis';
  if (/\buts\b|ujian\s+tengah/i.test(judul)) return 'UTS';
  if (/\buas\b|ujian\s+akhir/i.test(judul)) return 'UAS';
  return 'Tugas';
}

export function extractTaksonomi(deskripsi: string): string {
  const match = deskripsi.match(/\b([CDA]F?\d)\b/i);
  return match ? match[1].toUpperCase() : '-';
}

function splitWeightCleanly(total: number, count: number): number[] {
  if (count <= 0) return [];
  if (count === 1) return [round2(total)];
  const step = 0.25;
  const rawEach = Math.floor(total / count / step) * step;
  const parts = Array.from({ length: count }, () => round2(rawEach));
  const used = parts.reduce((s, v) => s + v, 0);
  parts[parts.length - 1] = round2(total - (used - parts[parts.length - 1]));
  return parts;
}

function parseFirstMeetingNumber(text: string): number | null {
  const match = text.match(/\d+/);
  return match ? Number(match[0]) : null;
}

export function resolveCategoryTargets(doc: RpsDocument): Record<InstrumenKategori, number> {
  const targets: Record<InstrumenKategori, number> = {
    Tugas: 0,
    Kuis: 0,
    UTS: 0,
    UAS: 0,
    Softskill: 0,
  };

  for (const p of doc.penilaian) {
    const name = p.komponen.toLowerCase();
    const bobot = Number(p.bobot) || 0;
    if (name.includes('kuis') || name.includes('quiz')) {
      targets.Kuis = round2(targets.Kuis + bobot);
    } else if (name.includes('soft')) {
      targets.Softskill = round2(targets.Softskill + bobot);
    } else if (name.includes('uts') || name.includes('tengah')) {
      targets.UTS = round2(targets.UTS + bobot);
    } else if (name.includes('uas') || name.includes('akhir')) {
      targets.UAS = round2(targets.UAS + bobot);
    } else {
      targets.Tugas = round2(targets.Tugas + bobot);
    }
  }

  return targets;
}

export function buildInstrumentGroups(doc: RpsDocument): InstrumentGroup[] {
  const groups: InstrumentGroup[] = [];

  const subLookup = new Map<string, SubCpmkItem>();
  for (const s of doc.subCpmkList) {
    subLookup.set(s.kode.trim().toUpperCase(), s);
  }

  const softskillSubCodes = new Set<string>();
  for (const rt of doc.rencanaTugas) {
    for (const ss of rt.pemetaanSoftSkill) {
      if (ss.subCpmk) softskillSubCodes.add(ss.subCpmk.trim().toUpperCase());
    }
  }
  for (const s of doc.subCpmkList) {
    const d = s.deskripsi.toLowerCase();
    if (
      s.cplKode.toUpperCase().startsWith('SK') ||
      d.includes('softskill') ||
      d.includes('percaya diri') ||
      d.includes('kolaborasi')
    ) {
      softskillSubCodes.add(s.kode.trim().toUpperCase());
    }
  }

  const nonSoftSubs = doc.subCpmkList.filter(
    (s) => !softskillSubCodes.has(s.kode.trim().toUpperCase()),
  );
  const fallbackSubs = nonSoftSubs.length > 0 ? nonSoftSubs : doc.subCpmkList;

  for (const rt of doc.rencanaTugas) {
    const pert = cleanPertemuanText(rt.pertemuanKe);

    if (rt.pemetaanSoftSkill.length > 0) {
      groups.push({
        pertemuan: pert,
        nama: `Softskill (${rt.judul})`,
        kategori: 'Softskill',
        items: rt.pemetaanSoftSkill.map((row, idx) => ({
          cpmk: row.cpmk || subLookup.get(row.subCpmk.toUpperCase())?.cpmkKode || '-',
          subCpmk: row.subCpmk || '-',
          softskill: detectSoftskillAspect(row.kriteria, idx),
          cpl: row.cpl || subLookup.get(row.subCpmk.toUpperCase())?.cplKode || '-',
          bobot: round2(Number(row.bobot) || 0),
          keterangan: row.kriteria || '',
        })),
      });
    }

    if (rt.pemetaanCpmk.length > 0) {
      groups.push({
        pertemuan: pert,
        nama: rt.judul || 'Tugas',
        kategori: detectKategoriFromJudul(rt.judul),
        items: rt.pemetaanCpmk.map((row) => ({
          cpmk: row.cpmk || subLookup.get(row.subCpmk.toUpperCase())?.cpmkKode || '-',
          subCpmk: row.subCpmk || '-',
          softskill: '',
          cpl: row.cpl || subLookup.get(row.subCpmk.toUpperCase())?.cplKode || '-',
          bobot: round2(Number(row.bobot) || 0),
          keterangan: row.kriteria || '',
        })),
      });
    }
  }

  const emittedByCat: Record<InstrumenKategori, number> = {
    Tugas: 0,
    Kuis: 0,
    UTS: 0,
    UAS: 0,
    Softskill: 0,
  };
  for (const g of groups) {
    const sum = g.items.reduce((acc, it) => acc + it.bobot, 0);
    emittedByCat[g.kategori] = round2(emittedByCat[g.kategori] + sum);
  }

  const targets = resolveCategoryTargets(doc);

  const utsMeetingNum =
    parseFirstMeetingNumber(doc.tabelKuliah.find((r) => r.tipe === 'uts')?.pertemuanKe || '15') ??
    15;
  const uasMeetingNum =
    parseFirstMeetingNumber(doc.tabelKuliah.find((r) => r.tipe === 'uas')?.pertemuanKe || '30') ??
    30;

  const collectSubsForRange = (minM: number, maxM: number): SubCpmkItem[] => {
    const found = new Map<string, SubCpmkItem>();
    for (const grp of doc.sapGroups) {
      for (const p of grp.pertemuan) {
        const mNum = parseFirstMeetingNumber(p.nomorPertemuan);
        if (mNum === null || mNum < minM || mNum > maxM) continue;
        for (const subCode of p.subCpmkList) {
          const key = subCode.trim().toUpperCase();
          if (softskillSubCodes.has(key)) continue;
          const subObj = subLookup.get(key);
          if (subObj) found.set(key, subObj);
        }
      }
    }
    return Array.from(found.values());
  };

  let preUtsSubs = collectSubsForRange(1, utsMeetingNum - 1);
  if (preUtsSubs.length === 0) {
    preUtsSubs = fallbackSubs.slice(0, Math.max(1, Math.ceil(fallbackSubs.length / 2)));
  }

  let postUtsSubs = collectSubsForRange(utsMeetingNum + 1, uasMeetingNum - 1);
  if (postUtsSubs.length === 0) {
    postUtsSubs = fallbackSubs.slice(Math.floor(fallbackSubs.length / 2));
    if (postUtsSubs.length === 0) postUtsSubs = fallbackSubs;
  }

  const fillMissingCategory = (
    kategori: InstrumenKategori,
    nama: string,
    pertemuan: string,
    subs: SubCpmkItem[],
  ) => {
    const remaining = round2(targets[kategori] - emittedByCat[kategori]);
    if (remaining <= 0 || subs.length === 0) return;

    if (kategori === 'Softskill') {
      const ssSub =
        doc.subCpmkList.find((s) => softskillSubCodes.has(s.kode.trim().toUpperCase())) ||
        doc.subCpmkList[0];
      const aspects = ['Percaya Diri', 'Kolaborasi', 'Komunikasi', 'Problem Solving'];
      const weights = splitWeightCleanly(remaining, aspects.length);
      groups.push({
        pertemuan,
        nama,
        kategori,
        items: aspects.map((asp, i) => ({
          cpmk: ssSub?.cpmkKode || doc.cpmkList[0]?.kode || '-',
          subCpmk: ssSub?.kode || 'Sub-CPMK-1',
          softskill: asp,
          cpl: ssSub?.cplKode || doc.cplList[0]?.kode || '-',
          bobot: weights[i],
          keterangan: `Penilaian softskill ${asp}`,
        })),
      });
      return;
    }

    const weights = splitWeightCleanly(remaining, subs.length);
    groups.push({
      pertemuan,
      nama,
      kategori,
      items: subs.map((s, i) => ({
        cpmk: s.cpmkKode || doc.cpmkList[0]?.kode || '-',
        subCpmk: s.kode,
        softskill: '',
        cpl: s.cplKode || doc.cplList[0]?.kode || '-',
        bobot: weights[i],
        keterangan: '',
      })),
    });
  };

  if (emittedByCat.Softskill < targets.Softskill && doc.rencanaTugas.length === 0) {
    fillMissingCategory('Softskill', 'Softskill', '1 - 29', doc.subCpmkList);
  }
  if (emittedByCat.Tugas < targets.Tugas && doc.rencanaTugas.length === 0) {
    fillMissingCategory('Tugas', 'Tugas Terstruktur', '1 - 29', fallbackSubs);
  }
  if (emittedByCat.Kuis < targets.Kuis && doc.rencanaTugas.length === 0) {
    fillMissingCategory('Kuis', 'Kuis', '1 - 29', fallbackSubs);
  }

  const utsPert = cleanPertemuanText(
    doc.tabelKuliah.find((r) => r.tipe === 'uts')?.pertemuanKe || '15',
  );
  const uasPert = cleanPertemuanText(
    doc.tabelKuliah.find((r) => r.tipe === 'uas')?.pertemuanKe || '30',
  );

  if (emittedByCat.UTS < targets.UTS) {
    fillMissingCategory('UTS', 'UTS', utsPert, preUtsSubs);
  }
  if (emittedByCat.UAS < targets.UAS) {
    fillMissingCategory('UAS', 'UAS', uasPert, postUtsSubs);
  }

  const orderIndex = new Map<InstrumentGroup, number>();
  groups.forEach((g, idx) => orderIndex.set(g, idx));
  groups.sort((a, b) => {
    const ma = parseFirstMeetingNumber(a.pertemuan) ?? 999;
    const mb = parseFirstMeetingNumber(b.pertemuan) ?? 999;
    if (ma !== mb) return ma - mb;
    return (orderIndex.get(a) ?? 0) - (orderIndex.get(b) ?? 0);
  });

  return groups;
}

export function buildEvaluasiSummaryData(doc: RpsDocument): EvaluasiSummaryData {
  const targets = resolveCategoryTargets(doc);
  const groups = buildInstrumentGroups(doc);

  const cpmkDescMap = new Map(doc.cpmkList.map((c) => [c.kode.trim().toUpperCase(), c.deskripsi]));
  const subDescMap = new Map(doc.subCpmkList.map((s) => [s.kode.trim().toUpperCase(), s.deskripsi]));

  const flatRows: FlatInstrumentRow[] = [];
  for (const grp of groups) {
    const groupBobot = round2(grp.items.reduce((s, it) => s + it.bobot, 0));
    grp.items.forEach((item, idx) => {
      const ketCpmk = cpmkDescMap.get(item.cpmk.trim().toUpperCase()) || '';
      const ketSubCpmk = subDescMap.get(item.subCpmk.trim().toUpperCase()) || '';
      flatRows.push({
        group: grp,
        item,
        isFirstInGroup: idx === 0,
        groupBobot,
        ketCpmk,
        ketSubCpmk,
        taksonomi: extractTaksonomi(ketSubCpmk),
      });
    });
  }

  const kategoriOrder: {
    kategori: InstrumenKategori;
    kelompok: KategoriRekapItem['kelompok'];
  }[] = [
    { kategori: 'Tugas', kelompok: 'Penilaian Formatif' },
    { kategori: 'Kuis', kelompok: 'Penilaian Sumatif' },
    { kategori: 'UTS', kelompok: 'Penilaian Sumatif' },
    { kategori: 'UAS', kelompok: 'Penilaian Sumatif' },
    { kategori: 'Softskill', kelompok: 'Penilaian Soft Skill' },
  ];

  const kategoriBreakdown: KategoriRekapItem[] = kategoriOrder.map(({ kategori, kelompok }) => {
    const aktual = round2(
      flatRows
        .filter((x) => x.group.kategori === kategori)
        .reduce((s, x) => s + x.item.bobot, 0),
    );
    const target = targets[kategori];
    return {
      kategori,
      kelompok,
      target,
      aktual,
      sesuai: round2(aktual) === round2(target),
    };
  });

  const softSkillBreakdown: SoftSkillRekapItem[] = SOFT_SKILL_LABELS.map((aspek) => ({
    aspek,
    aktual: round2(
      flatRows
        .filter((x) => x.item.softskill.toLowerCase() === aspek.toLowerCase())
        .reduce((s, x) => s + x.item.bobot, 0),
    ),
  }));

  const cplBreakdown: CplRekapItem[] = doc.cplList.map((cpl) => ({
    kode: cpl.kode,
    kategori: cpl.kategori,
    deskripsi: cpl.deskripsi,
    aktual: round2(
      flatRows
        .filter((x) => x.item.cpl.trim().toUpperCase() === cpl.kode.trim().toUpperCase())
        .reduce((s, x) => s + x.item.bobot, 0),
    ),
  }));

  const bobotPerPertemuan: SubCpmkPertemuanRow[] = [];
  for (const grp of groups) {
    const bySub = new Map<string, number>();
    for (const item of grp.items) {
      bySub.set(item.subCpmk, round2((bySub.get(item.subCpmk) ?? 0) + item.bobot));
    }
    let first = true;
    for (const [subCpmk, bobot] of bySub.entries()) {
      bobotPerPertemuan.push({
        pertemuan: grp.pertemuan,
        subCpmk,
        bobot,
        isFirstInGroup: first,
      });
      first = false;
    }
  }

  const subCpmkRekap: SubCpmkRekapItem[] = doc.subCpmkList.map((sub) => ({
    kode: sub.kode,
    cpmkKode: sub.cpmkKode,
    cplKode: sub.cplKode,
    deskripsi: sub.deskripsi,
    taksonomi: extractTaksonomi(sub.deskripsi),
    aktual: round2(
      flatRows
        .filter((x) => x.item.subCpmk.trim().toUpperCase() === sub.kode.trim().toUpperCase())
        .reduce((s, x) => s + x.item.bobot, 0),
    ),
  }));

  const detectedSoftSub =
    doc.rencanaTugas.flatMap((rt) => rt.pemetaanSoftSkill)[0]?.subCpmk ||
    doc.subCpmkList.find((s) => s.cplKode.toUpperCase().startsWith('SK'))?.kode ||
    'Sub-CPMK-1';

  const totalBobot = round2(flatRows.reduce((s, x) => s + x.item.bobot, 0));
  const totalSoftSkill = round2(softSkillBreakdown.reduce((s, x) => s + x.aktual, 0));
  const totalCpl = round2(cplBreakdown.reduce((s, x) => s + x.aktual, 0));
  const totalSubCpmk = round2(subCpmkRekap.reduce((s, x) => s + x.aktual, 0));

  return {
    groups,
    flatRows,
    targets,
    kategoriBreakdown,
    softSkillBreakdown,
    cplBreakdown,
    bobotPerPertemuan,
    subCpmkRekap,
    detectedSoftSub,
    totalBobot,
    totalSoftSkill,
    totalCpl,
    totalSubCpmk,
  };
}
