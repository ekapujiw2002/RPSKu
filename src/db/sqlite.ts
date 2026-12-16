import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { SAMPLE_RPS_SISTEM_DIGITAL } from '../data/sampleRps';
import type {
  CplItem,
  CpmkItem,
  JadwalKonsultasi,
  KomponenPenilaian,
  PustakaItem,
  RencanaTugasItem,
  RiwayatRevisiRow,
  RpsDocument,
  RubrikPenilaian,
  SapGroup,
  SapPertemuan,
  SubCpmkItem,
  TabelKuliahRow,
} from '../types/rps';

let dbInstance: DatabaseSync | null = null;
let activeDbPath: string | null = null;

export function getSqliteDbPath(): string {
  if (activeDbPath) return activeDbPath;
  return path.resolve(process.cwd(), process.env.SQLITE_DB_PATH || 'data/rpsku.sqlite');
}

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  const dbPath = getSqliteDbPath();
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');

  initSchema(db);
  dbInstance = db;
  activeDbPath = dbPath;

  const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM rps_documents').get() as { cnt: number };
  if (countRow.cnt === 0) {
    saveRpsToDb(SAMPLE_RPS_SISTEM_DIGITAL);
  }

  return db;
}

function initSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS rps_documents (
      id TEXT PRIMARY KEY,
      kode_mata_kuliah TEXT NOT NULL DEFAULT '',
      nama_mata_kuliah TEXT NOT NULL DEFAULT '',
      jenis TEXT NOT NULL DEFAULT '',
      program_studi TEXT NOT NULL DEFAULT '',
      fakultas TEXT NOT NULL DEFAULT '',
      bobot_mata_kuliah TEXT NOT NULL DEFAULT '',
      mata_kuliah_prasyarat TEXT NOT NULL DEFAULT '',
      semester TEXT NOT NULL DEFAULT '',
      sifat_pengambilan TEXT NOT NULL DEFAULT 'Wajib',
      ketersediaan TEXT NOT NULL DEFAULT 'Umum',
      pendekatan_pembelajaran TEXT NOT NULL DEFAULT 'Blended Learning (Campuran)',
      koordinator_dosen TEXT NOT NULL DEFAULT '',
      revisi_ke TEXT NOT NULL DEFAULT '1',
      tanggal_berlaku TEXT NOT NULL DEFAULT '',
      deskripsi_singkat TEXT NOT NULL DEFAULT '',
      institusi_json TEXT NOT NULL,
      dokumen_json TEXT NOT NULL,
      pengesahan_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS rps_cpl (
      id TEXT NOT NULL,
      rps_id TEXT NOT NULL REFERENCES rps_documents(id) ON DELETE CASCADE,
      urutan INTEGER NOT NULL,
      kode TEXT NOT NULL,
      kategori TEXT NOT NULL,
      deskripsi TEXT NOT NULL,
      PRIMARY KEY (rps_id, id)
    );

    CREATE TABLE IF NOT EXISTS rps_cpmk (
      id TEXT NOT NULL,
      rps_id TEXT NOT NULL REFERENCES rps_documents(id) ON DELETE CASCADE,
      urutan INTEGER NOT NULL,
      kode TEXT NOT NULL,
      deskripsi TEXT NOT NULL,
      PRIMARY KEY (rps_id, id)
    );

    CREATE TABLE IF NOT EXISTS rps_sub_cpmk (
      id TEXT NOT NULL,
      rps_id TEXT NOT NULL REFERENCES rps_documents(id) ON DELETE CASCADE,
      urutan INTEGER NOT NULL,
      kode TEXT NOT NULL,
      cpmk_kode TEXT NOT NULL,
      cpl_kode TEXT NOT NULL,
      deskripsi TEXT NOT NULL,
      PRIMARY KEY (rps_id, id)
    );

    CREATE TABLE IF NOT EXISTS rps_bahan_kajian (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      rps_id TEXT NOT NULL REFERENCES rps_documents(id) ON DELETE CASCADE,
      urutan INTEGER NOT NULL,
      uraian TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS rps_dosen_anggota (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      rps_id TEXT NOT NULL REFERENCES rps_documents(id) ON DELETE CASCADE,
      urutan INTEGER NOT NULL,
      nama TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS rps_pustaka (
      id TEXT NOT NULL,
      rps_id TEXT NOT NULL REFERENCES rps_documents(id) ON DELETE CASCADE,
      urutan INTEGER NOT NULL,
      tipe TEXT NOT NULL CHECK (tipe IN ('utama', 'pendukung')),
      kode TEXT NOT NULL,
      referensi TEXT NOT NULL,
      PRIMARY KEY (rps_id, tipe, id)
    );

    CREATE TABLE IF NOT EXISTS rps_penilaian (
      id TEXT NOT NULL,
      rps_id TEXT NOT NULL REFERENCES rps_documents(id) ON DELETE CASCADE,
      urutan INTEGER NOT NULL,
      komponen TEXT NOT NULL,
      bobot REAL NOT NULL,
      PRIMARY KEY (rps_id, id)
    );

    CREATE TABLE IF NOT EXISTS rps_jadwal_konsultasi (
      id TEXT NOT NULL,
      rps_id TEXT NOT NULL REFERENCES rps_documents(id) ON DELETE CASCADE,
      urutan INTEGER NOT NULL,
      hari TEXT NOT NULL,
      jam TEXT NOT NULL,
      PRIMARY KEY (rps_id, id)
    );

    CREATE TABLE IF NOT EXISTS rps_sanksi (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      rps_id TEXT NOT NULL REFERENCES rps_documents(id) ON DELETE CASCADE,
      urutan INTEGER NOT NULL,
      uraian TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS rps_tabel_kuliah (
      id TEXT NOT NULL,
      rps_id TEXT NOT NULL REFERENCES rps_documents(id) ON DELETE CASCADE,
      urutan INTEGER NOT NULL,
      pertemuan_ke TEXT NOT NULL,
      pokok_bahasan TEXT NOT NULL,
      tugas_membaca TEXT NOT NULL,
      soal TEXT NOT NULL,
      tipe TEXT NOT NULL CHECK (tipe IN ('kuliah', 'uts', 'uas')),
      PRIMARY KEY (rps_id, id)
    );

    CREATE TABLE IF NOT EXISTS rps_sap_groups (
      id TEXT NOT NULL,
      rps_id TEXT NOT NULL REFERENCES rps_documents(id) ON DELETE CASCADE,
      urutan INTEGER NOT NULL,
      pokok_bahasan TEXT NOT NULL,
      capaian_pembelajaran_json TEXT NOT NULL,
      PRIMARY KEY (rps_id, id)
    );

    CREATE TABLE IF NOT EXISTS rps_sap_pertemuan (
      id TEXT NOT NULL,
      group_id TEXT NOT NULL,
      rps_id TEXT NOT NULL,
      urutan INTEGER NOT NULL,
      nomor_pertemuan TEXT NOT NULL,
      sub_cpmk_json TEXT NOT NULL,
      indikator_json TEXT NOT NULL,
      bentuk_penilaian_json TEXT NOT NULL,
      kriteria_penilaian_json TEXT NOT NULL,
      luring_bentuk TEXT NOT NULL,
      luring_metode TEXT NOT NULL,
      luring_penugasan TEXT NOT NULL,
      daring_bentuk TEXT NOT NULL,
      daring_metode TEXT NOT NULL,
      daring_penugasan TEXT NOT NULL,
      alokasi_waktu TEXT NOT NULL,
      materi_json TEXT NOT NULL,
      rujukan TEXT NOT NULL,
      bobot_penilaian REAL NOT NULL,
      PRIMARY KEY (rps_id, group_id, id),
      FOREIGN KEY (rps_id, group_id) REFERENCES rps_sap_groups(rps_id, id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS rps_rencana_tugas (
      id TEXT NOT NULL,
      rps_id TEXT NOT NULL REFERENCES rps_documents(id) ON DELETE CASCADE,
      urutan INTEGER NOT NULL,
      judul TEXT NOT NULL,
      pertemuan_ke TEXT NOT NULL,
      pemetaan_cpmk_json TEXT NOT NULL,
      pemetaan_softskill_json TEXT NOT NULL,
      deskripsi_tugas_json TEXT NOT NULL,
      PRIMARY KEY (rps_id, id)
    );

    CREATE TABLE IF NOT EXISTS rps_rubrik (
      id TEXT NOT NULL,
      rps_id TEXT NOT NULL REFERENCES rps_documents(id) ON DELETE CASCADE,
      urutan INTEGER NOT NULL,
      kode TEXT NOT NULL,
      judul TEXT NOT NULL,
      tipe TEXT NOT NULL,
      konten_json TEXT NOT NULL,
      PRIMARY KEY (rps_id, id)
    );

    CREATE TABLE IF NOT EXISTS rps_riwayat_revisi (
      id TEXT NOT NULL,
      rps_id TEXT NOT NULL REFERENCES rps_documents(id) ON DELETE CASCADE,
      urutan INTEGER NOT NULL,
      revisi_ke TEXT NOT NULL,
      tanggal_revisi TEXT NOT NULL,
      uraian_revisi TEXT NOT NULL,
      PRIMARY KEY (rps_id, id)
    );

    CREATE INDEX IF NOT EXISTS idx_rps_cpl_rps ON rps_cpl(rps_id, urutan);
    CREATE INDEX IF NOT EXISTS idx_rps_cpmk_rps ON rps_cpmk(rps_id, urutan);
    CREATE INDEX IF NOT EXISTS idx_rps_sub_cpmk_rps ON rps_sub_cpmk(rps_id, urutan);
    CREATE INDEX IF NOT EXISTS idx_rps_tabel_kuliah_rps ON rps_tabel_kuliah(rps_id, urutan);
    CREATE INDEX IF NOT EXISTS idx_rps_sap_groups_rps ON rps_sap_groups(rps_id, urutan);
    CREATE INDEX IF NOT EXISTS idx_rps_sap_pertemuan_grp ON rps_sap_pertemuan(group_id, urutan);
  `);
}

function hydrateRpsDocument(db: DatabaseSync, row: Record<string, unknown>): RpsDocument {
  const rpsId = String(row.id);

  const cplList = db
    .prepare('SELECT id, kode, kategori, deskripsi FROM rps_cpl WHERE rps_id = ? ORDER BY urutan ASC')
    .all(rpsId) as unknown as CplItem[];

  const cpmkList = db
    .prepare('SELECT id, kode, deskripsi FROM rps_cpmk WHERE rps_id = ? ORDER BY urutan ASC')
    .all(rpsId) as unknown as CpmkItem[];

  const subCpmkList = db
    .prepare(
      'SELECT id, kode, cpmk_kode AS cpmkKode, cpl_kode AS cplKode, deskripsi FROM rps_sub_cpmk WHERE rps_id = ? ORDER BY urutan ASC',
    )
    .all(rpsId) as unknown as SubCpmkItem[];

  const bahanKajianRows = db
    .prepare('SELECT uraian FROM rps_bahan_kajian WHERE rps_id = ? ORDER BY urutan ASC')
    .all(rpsId) as { uraian: string }[];

  const anggotaRows = db
    .prepare('SELECT nama FROM rps_dosen_anggota WHERE rps_id = ? ORDER BY urutan ASC')
    .all(rpsId) as { nama: string }[];

  const pustakaRows = db
    .prepare('SELECT id, tipe, kode, referensi FROM rps_pustaka WHERE rps_id = ? ORDER BY urutan ASC')
    .all(rpsId) as unknown as (PustakaItem & { tipe: 'utama' | 'pendukung' })[];

  const penilaian = db
    .prepare('SELECT id, komponen, bobot FROM rps_penilaian WHERE rps_id = ? ORDER BY urutan ASC')
    .all(rpsId) as unknown as KomponenPenilaian[];

  const jadwalKonsultasi = db
    .prepare('SELECT id, hari, jam FROM rps_jadwal_konsultasi WHERE rps_id = ? ORDER BY urutan ASC')
    .all(rpsId) as unknown as JadwalKonsultasi[];

  const sanksiRows = db
    .prepare('SELECT uraian FROM rps_sanksi WHERE rps_id = ? ORDER BY urutan ASC')
    .all(rpsId) as { uraian: string }[];

  const tabelKuliah = db
    .prepare(
      'SELECT id, pertemuan_ke AS pertemuanKe, pokok_bahasan AS pokokBahasan, tugas_membaca AS tugasMembaca, soal, tipe FROM rps_tabel_kuliah WHERE rps_id = ? ORDER BY urutan ASC',
    )
    .all(rpsId) as unknown as TabelKuliahRow[];

  const sapGroupRows = db
    .prepare(
      'SELECT id, pokok_bahasan, capaian_pembelajaran_json FROM rps_sap_groups WHERE rps_id = ? ORDER BY urutan ASC',
    )
    .all(rpsId) as { id: string; pokok_bahasan: string; capaian_pembelajaran_json: string }[];

  const sapPertemuanStmt = db.prepare(`
    SELECT id, nomor_pertemuan, sub_cpmk_json, indikator_json, bentuk_penilaian_json,
           kriteria_penilaian_json, luring_bentuk, luring_metode, luring_penugasan,
           daring_bentuk, daring_metode, daring_penugasan, alokasi_waktu,
           materi_json, rujukan, bobot_penilaian
    FROM rps_sap_pertemuan
    WHERE rps_id = ? AND group_id = ?
    ORDER BY urutan ASC
  `);

  const sapGroups: SapGroup[] = sapGroupRows.map((g) => {
    const pRows = sapPertemuanStmt.all(rpsId, g.id) as Record<string, unknown>[];
    const pertemuan: SapPertemuan[] = pRows.map((p) => ({
      id: String(p.id),
      nomorPertemuan: String(p.nomor_pertemuan),
      subCpmkList: JSON.parse(String(p.sub_cpmk_json)) as string[],
      indikator: JSON.parse(String(p.indikator_json)) as string[],
      bentukPenilaian: JSON.parse(String(p.bentuk_penilaian_json)) as string[],
      kriteriaPenilaian: JSON.parse(String(p.kriteria_penilaian_json)) as string[],
      luringBentuk: String(p.luring_bentuk),
      luringMetode: String(p.luring_metode),
      luringPenugasan: String(p.luring_penugasan),
      daringBentuk: String(p.daring_bentuk),
      daringMetode: String(p.daring_metode),
      daringPenugasan: String(p.daring_penugasan),
      alokasiWaktu: String(p.alokasi_waktu),
      materiPembelajaran: JSON.parse(String(p.materi_json)) as string[],
      rujukan: String(p.rujukan),
      bobotPenilaian: Number(p.bobot_penilaian),
    }));

    return {
      id: g.id,
      pokokBahasan: g.pokok_bahasan,
      capaianPembelajaran: JSON.parse(g.capaian_pembelajaran_json) as string[],
      pertemuan,
    };
  });

  const tugasRows = db
    .prepare(
      'SELECT id, judul, pertemuan_ke, pemetaan_cpmk_json, pemetaan_softskill_json, deskripsi_tugas_json FROM rps_rencana_tugas WHERE rps_id = ? ORDER BY urutan ASC',
    )
    .all(rpsId) as Record<string, unknown>[];

  const rencanaTugas: RencanaTugasItem[] = tugasRows.map((t) => ({
    id: String(t.id),
    judul: String(t.judul),
    pertemuanKe: String(t.pertemuan_ke),
    pemetaanCpmk: JSON.parse(String(t.pemetaan_cpmk_json)),
    pemetaanSoftSkill: JSON.parse(String(t.pemetaan_softskill_json)),
    deskripsiTugas: JSON.parse(String(t.deskripsi_tugas_json)),
  }));

  const rubrikRows = db
    .prepare('SELECT id, kode, judul, tipe, konten_json FROM rps_rubrik WHERE rps_id = ? ORDER BY urutan ASC')
    .all(rpsId) as Record<string, unknown>[];

  const rubrikPenilaian: RubrikPenilaian[] = rubrikRows.map((rb) => {
    const konten = JSON.parse(String(rb.konten_json)) as Partial<RubrikPenilaian>;
    return {
      id: String(rb.id),
      kode: String(rb.kode),
      judul: String(rb.judul),
      tipe: rb.tipe as RubrikPenilaian['tipe'],
      itemsChecklist: konten.itemsChecklist,
      aspekIndikator: konten.aspekIndikator,
      aspekMatriks: konten.aspekMatriks,
    };
  });

  const riwayatRevisi = db
    .prepare(
      'SELECT id, revisi_ke AS revisiKe, tanggal_revisi AS tanggalRevisi, uraian_revisi AS uraianRevisi FROM rps_riwayat_revisi WHERE rps_id = ? ORDER BY urutan ASC',
    )
    .all(rpsId) as unknown as RiwayatRevisiRow[];

  return {
    id: rpsId,
    updatedAt: String(row.updated_at),
    institusi: JSON.parse(String(row.institusi_json)),
    dokumen: JSON.parse(String(row.dokumen_json)),
    rekaman: {
      revisiKe: String(row.revisi_ke),
      tanggalBerlaku: String(row.tanggal_berlaku),
    },
    identitas: {
      jenis: String(row.jenis),
      programStudi: String(row.program_studi),
      fakultas: String(row.fakultas),
      namaMataKuliah: String(row.nama_mata_kuliah),
      kodeMataKuliah: String(row.kode_mata_kuliah),
      bobotMataKuliah: String(row.bobot_mata_kuliah),
      mataKuliahPrasyarat: String(row.mata_kuliah_prasyarat),
      semester: String(row.semester),
      sifatPengambilan: String(row.sifat_pengambilan) as RpsDocument['identitas']['sifatPengambilan'],
      ketersediaan: String(row.ketersediaan) as RpsDocument['identitas']['ketersediaan'],
      pendekatanPembelajaran: String(
        row.pendekatan_pembelajaran,
      ) as RpsDocument['identitas']['pendekatanPembelajaran'],
    },
    cplList,
    cpmkList,
    subCpmkList,
    bahanKajian: bahanKajianRows.map((r) => r.uraian),
    deskripsiSingkat: String(row.deskripsi_singkat),
    dosenPengampu: {
      koordinator: String(row.koordinator_dosen),
      anggota: anggotaRows.map((a) => a.nama),
    },
    pustaka: {
      utama: pustakaRows
        .filter((p) => p.tipe === 'utama')
        .map(({ id, kode, referensi }) => ({ id, kode, referensi })),
      pendukung: pustakaRows
        .filter((p) => p.tipe === 'pendukung')
        .map(({ id, kode, referensi }) => ({ id, kode, referensi })),
    },
    penilaian,
    jadwalKonsultasi,
    sanksi: sanksiRows.map((r) => r.uraian),
    tabelKuliah,
    sapGroups,
    rencanaTugas,
    rubrikPenilaian,
    pengesahan: JSON.parse(String(row.pengesahan_json)),
    riwayatRevisi,
  };
}

export function listRpsFromDb(): RpsDocument[] {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM rps_documents ORDER BY updated_at DESC')
    .all() as Record<string, unknown>[];
  return rows.map((row) => hydrateRpsDocument(db, row));
}

export function getRpsByIdFromDb(id: string): RpsDocument | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM rps_documents WHERE id = ?').get(id) as
    | Record<string, unknown>
    | undefined;
  if (!row) return null;
  return hydrateRpsDocument(db, row);
}

export function saveRpsToDb(doc: RpsDocument): RpsDocument {
  const db = dbInstance ?? (() => {
    const dbPath = getSqliteDbPath();
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const instance = new DatabaseSync(dbPath);
    instance.exec('PRAGMA foreign_keys = ON;');
    instance.exec('PRAGMA journal_mode = WAL;');
    initSchema(instance);
    dbInstance = instance;
    activeDbPath = dbPath;
    return instance;
  })();

  const stamped: RpsDocument = {
    ...doc,
    updatedAt: doc.updatedAt || new Date().toISOString(),
  };

  db.exec('BEGIN IMMEDIATE;');
  try {
    db.prepare(`
      INSERT INTO rps_documents (
        id, kode_mata_kuliah, nama_mata_kuliah, jenis, program_studi, fakultas,
        bobot_mata_kuliah, mata_kuliah_prasyarat, semester, sifat_pengambilan,
        ketersediaan, pendekatan_pembelajaran, koordinator_dosen, revisi_ke,
        tanggal_berlaku, deskripsi_singkat, institusi_json, dokumen_json,
        pengesahan_json, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        kode_mata_kuliah = excluded.kode_mata_kuliah,
        nama_mata_kuliah = excluded.nama_mata_kuliah,
        jenis = excluded.jenis,
        program_studi = excluded.program_studi,
        fakultas = excluded.fakultas,
        bobot_mata_kuliah = excluded.bobot_mata_kuliah,
        mata_kuliah_prasyarat = excluded.mata_kuliah_prasyarat,
        semester = excluded.semester,
        sifat_pengambilan = excluded.sifat_pengambilan,
        ketersediaan = excluded.ketersediaan,
        pendekatan_pembelajaran = excluded.pendekatan_pembelajaran,
        koordinator_dosen = excluded.koordinator_dosen,
        revisi_ke = excluded.revisi_ke,
        tanggal_berlaku = excluded.tanggal_berlaku,
        deskripsi_singkat = excluded.deskripsi_singkat,
        institusi_json = excluded.institusi_json,
        dokumen_json = excluded.dokumen_json,
        pengesahan_json = excluded.pengesahan_json,
        updated_at = excluded.updated_at
    `).run(
      stamped.id,
      stamped.identitas.kodeMataKuliah || '',
      stamped.identitas.namaMataKuliah || '',
      stamped.identitas.jenis || '',
      stamped.identitas.programStudi || '',
      stamped.identitas.fakultas || '',
      stamped.identitas.bobotMataKuliah || '',
      stamped.identitas.mataKuliahPrasyarat || '',
      stamped.identitas.semester || '',
      stamped.identitas.sifatPengambilan || 'Wajib',
      stamped.identitas.ketersediaan || 'Umum',
      stamped.identitas.pendekatanPembelajaran || 'Blended Learning (Campuran)',
      stamped.dosenPengampu.koordinator || '',
      stamped.rekaman.revisiKe || '1',
      stamped.rekaman.tanggalBerlaku || '',
      stamped.deskripsiSingkat || '',
      JSON.stringify(stamped.institusi),
      JSON.stringify(stamped.dokumen),
      JSON.stringify(stamped.pengesahan),
      stamped.updatedAt,
    );

    const rpsId = stamped.id;
    // Clear child rows before re-inserting cleanly within the transaction
    db.prepare('DELETE FROM rps_cpl WHERE rps_id = ?').run(rpsId);
    db.prepare('DELETE FROM rps_cpmk WHERE rps_id = ?').run(rpsId);
    db.prepare('DELETE FROM rps_sub_cpmk WHERE rps_id = ?').run(rpsId);
    db.prepare('DELETE FROM rps_bahan_kajian WHERE rps_id = ?').run(rpsId);
    db.prepare('DELETE FROM rps_dosen_anggota WHERE rps_id = ?').run(rpsId);
    db.prepare('DELETE FROM rps_pustaka WHERE rps_id = ?').run(rpsId);
    db.prepare('DELETE FROM rps_penilaian WHERE rps_id = ?').run(rpsId);
    db.prepare('DELETE FROM rps_jadwal_konsultasi WHERE rps_id = ?').run(rpsId);
    db.prepare('DELETE FROM rps_sanksi WHERE rps_id = ?').run(rpsId);
    db.prepare('DELETE FROM rps_tabel_kuliah WHERE rps_id = ?').run(rpsId);
    db.prepare('DELETE FROM rps_sap_groups WHERE rps_id = ?').run(rpsId);
    db.prepare('DELETE FROM rps_rencana_tugas WHERE rps_id = ?').run(rpsId);
    db.prepare('DELETE FROM rps_rubrik WHERE rps_id = ?').run(rpsId);
    db.prepare('DELETE FROM rps_riwayat_revisi WHERE rps_id = ?').run(rpsId);

    const seenIds = (prefix: string) => {
      const used = new Set<string>();
      return (rawId: string | undefined, idx: number): string => {
        const base = rawId && rawId.trim() ? rawId.trim() : `${prefix}-${idx}`;
        let candidate = base;
        if (used.has(candidate)) {
          candidate = `${base}-${idx}`;
        }
        while (used.has(candidate)) {
          candidate = `${candidate}-x`;
        }
        used.add(candidate);
        return candidate;
      };
    };

    const nextCplId = seenIds('cpl');
    const insCpl = db.prepare(
      'INSERT INTO rps_cpl (id, rps_id, urutan, kode, kategori, deskripsi) VALUES (?, ?, ?, ?, ?, ?)',
    );
    stamped.cplList.forEach((c, idx) =>
      insCpl.run(nextCplId(c.id, idx), rpsId, idx, c.kode, c.kategori, c.deskripsi),
    );

    const nextCpmkId = seenIds('cpmk');
    const insCpmk = db.prepare(
      'INSERT INTO rps_cpmk (id, rps_id, urutan, kode, deskripsi) VALUES (?, ?, ?, ?, ?)',
    );
    stamped.cpmkList.forEach((c, idx) =>
      insCpmk.run(nextCpmkId(c.id, idx), rpsId, idx, c.kode, c.deskripsi),
    );

    const nextSubId = seenIds('sub');
    const insSub = db.prepare(
      'INSERT INTO rps_sub_cpmk (id, rps_id, urutan, kode, cpmk_kode, cpl_kode, deskripsi) VALUES (?, ?, ?, ?, ?, ?, ?)',
    );
    stamped.subCpmkList.forEach((s, idx) =>
      insSub.run(nextSubId(s.id, idx), rpsId, idx, s.kode, s.cpmkKode, s.cplKode, s.deskripsi),
    );

    const insBk = db.prepare('INSERT INTO rps_bahan_kajian (rps_id, urutan, uraian) VALUES (?, ?, ?)');
    stamped.bahanKajian.forEach((bk, idx) => insBk.run(rpsId, idx, bk));

    const insAng = db.prepare('INSERT INTO rps_dosen_anggota (rps_id, urutan, nama) VALUES (?, ?, ?)');
    stamped.dosenPengampu.anggota.forEach((nama, idx) => insAng.run(rpsId, idx, nama));

    const nextPustakaUtamaId = seenIds('bw');
    const nextPustakaPendukungId = seenIds('bp');
    const insPustaka = db.prepare(
      'INSERT INTO rps_pustaka (id, rps_id, urutan, tipe, kode, referensi) VALUES (?, ?, ?, ?, ?, ?)',
    );
    stamped.pustaka.utama.forEach((p, idx) =>
      insPustaka.run(nextPustakaUtamaId(p.id, idx), rpsId, idx, 'utama', p.kode, p.referensi),
    );
    stamped.pustaka.pendukung.forEach((p, idx) =>
      insPustaka.run(nextPustakaPendukungId(p.id, idx), rpsId, idx, 'pendukung', p.kode, p.referensi),
    );

    const nextPenilaianId = seenIds('pen');
    const insPen = db.prepare(
      'INSERT INTO rps_penilaian (id, rps_id, urutan, komponen, bobot) VALUES (?, ?, ?, ?, ?)',
    );
    stamped.penilaian.forEach((p, idx) =>
      insPen.run(nextPenilaianId(p.id, idx), rpsId, idx, p.komponen, Number(p.bobot) || 0),
    );

    const nextJkId = seenIds('jk');
    const insJk = db.prepare(
      'INSERT INTO rps_jadwal_konsultasi (id, rps_id, urutan, hari, jam) VALUES (?, ?, ?, ?, ?)',
    );
    stamped.jadwalKonsultasi.forEach((jk, idx) =>
      insJk.run(nextJkId(jk.id, idx), rpsId, idx, jk.hari, jk.jam),
    );

    const insSanksi = db.prepare('INSERT INTO rps_sanksi (rps_id, urutan, uraian) VALUES (?, ?, ?)');
    stamped.sanksi.forEach((s, idx) => insSanksi.run(rpsId, idx, s));

    const nextTkId = seenIds('tk');
    const insTk = db.prepare(
      'INSERT INTO rps_tabel_kuliah (id, rps_id, urutan, pertemuan_ke, pokok_bahasan, tugas_membaca, soal, tipe) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    );
    stamped.tabelKuliah.forEach((tk, idx) =>
      insTk.run(
        nextTkId(tk.id, idx),
        rpsId,
        idx,
        tk.pertemuanKe,
        tk.pokokBahasan,
        tk.tugasMembaca,
        tk.soal,
        tk.tipe,
      ),
    );

    const nextSapGrpId = seenIds('grp');
    const insSapGrp = db.prepare(
      'INSERT INTO rps_sap_groups (id, rps_id, urutan, pokok_bahasan, capaian_pembelajaran_json) VALUES (?, ?, ?, ?, ?)',
    );
    const insSapPert = db.prepare(`
      INSERT INTO rps_sap_pertemuan (
        id, group_id, rps_id, urutan, nomor_pertemuan, sub_cpmk_json, indikator_json,
        bentuk_penilaian_json, kriteria_penilaian_json, luring_bentuk, luring_metode,
        luring_penugasan, daring_bentuk, daring_metode, daring_penugasan, alokasi_waktu,
        materi_json, rujukan, bobot_penilaian
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stamped.sapGroups.forEach((g, gIdx) => {
      const grpDbId = nextSapGrpId(g.id, gIdx);
      insSapGrp.run(grpDbId, rpsId, gIdx, g.pokokBahasan, JSON.stringify(g.capaianPembelajaran));
      const nextPertId = seenIds('pert');
      g.pertemuan.forEach((p, pIdx) => {
        insSapPert.run(
          nextPertId(p.id, pIdx),
          grpDbId,
          rpsId,
          pIdx,
          p.nomorPertemuan,
          JSON.stringify(p.subCpmkList),
          JSON.stringify(p.indikator),
          JSON.stringify(p.bentukPenilaian),
          JSON.stringify(p.kriteriaPenilaian),
          p.luringBentuk,
          p.luringMetode,
          p.luringPenugasan,
          p.daringBentuk,
          p.daringMetode,
          p.daringPenugasan,
          p.alokasiWaktu,
          JSON.stringify(p.materiPembelajaran),
          p.rujukan,
          Number(p.bobotPenilaian) || 0,
        );
      });
    });

    const nextTugasId = seenIds('rt');
    const insTugas = db.prepare(
      'INSERT INTO rps_rencana_tugas (id, rps_id, urutan, judul, pertemuan_ke, pemetaan_cpmk_json, pemetaan_softskill_json, deskripsi_tugas_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    );
    stamped.rencanaTugas.forEach((t, idx) =>
      insTugas.run(
        nextTugasId(t.id, idx),
        rpsId,
        idx,
        t.judul,
        t.pertemuanKe,
        JSON.stringify(t.pemetaanCpmk),
        JSON.stringify(t.pemetaanSoftSkill),
        JSON.stringify(t.deskripsiTugas),
      ),
    );

    const nextRubrikId = seenIds('rub');
    const insRubrik = db.prepare(
      'INSERT INTO rps_rubrik (id, rps_id, urutan, kode, judul, tipe, konten_json) VALUES (?, ?, ?, ?, ?, ?, ?)',
    );
    stamped.rubrikPenilaian.forEach((rb, idx) =>
      insRubrik.run(
        nextRubrikId(rb.id, idx),
        rpsId,
        idx,
        rb.kode,
        rb.judul,
        rb.tipe,
        JSON.stringify({
          itemsChecklist: rb.itemsChecklist,
          aspekIndikator: rb.aspekIndikator,
          aspekMatriks: rb.aspekMatriks,
        }),
      ),
    );

    const nextRevId = seenIds('rev');
    const insRev = db.prepare(
      'INSERT INTO rps_riwayat_revisi (id, rps_id, urutan, revisi_ke, tanggal_revisi, uraian_revisi) VALUES (?, ?, ?, ?, ?, ?)',
    );
    stamped.riwayatRevisi.forEach((rev, idx) =>
      insRev.run(
        nextRevId(rev.id, idx),
        rpsId,
        idx,
        rev.revisiKe,
        rev.tanggalRevisi,
        rev.uraianRevisi,
      ),
    );

    db.exec('COMMIT;');
    return stamped;
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}

export function deleteRpsFromDb(id: string): boolean {
  const db = getDb();
  const res = db.prepare('DELETE FROM rps_documents WHERE id = ?').run(id);
  return Number(res.changes) > 0;
}

export function createBackupSnapshot(targetPath: string): void {
  const db = getDb();
  if (fs.existsSync(targetPath)) {
    fs.unlinkSync(targetPath);
  }
  const escaped = targetPath.replace(/'/g, "''");
  db.exec(`VACUUM INTO '${escaped}';`);
}

export function getDbStats(): {
  engine: string;
  dbPath: string;
  sizeBytes: number;
  rpsCount: number;
} {
  const db = getDb();
  const dbPath = getSqliteDbPath();
  db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
  const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM rps_documents').get() as { cnt: number };
  const sizeBytes = fs.existsSync(dbPath) ? fs.statSync(dbPath).size : 0;
  const rel = path.relative(process.cwd(), dbPath);
  const displayPath = rel && !rel.startsWith('..') && !path.isAbsolute(rel) ? rel : dbPath;
  return {
    engine: 'SQLite (node:sqlite)',
    dbPath: displayPath || 'data/rpsku.sqlite',
    sizeBytes,
    rpsCount: countRow.cnt,
  };
}
