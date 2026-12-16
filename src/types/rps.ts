export type SifatPengambilan = 'Wajib' | 'Wajib Terbatas' | 'Pilihan';
export type KetersediaanMK = 'Umum' | 'Terbatas';
export type PendekatanPembelajaran = 'Luring' | 'Daring' | 'Blended Learning (Campuran)';

export interface InstitusiInfo {
  nama: string;
  alamat: string;
  telepon: string;
  website: string;
}

export interface DokumenHeaderInfo {
  kodeDokumen: string;
  tanggalBerlaku: string;
  revisi: string;
  tanggalRevisi: string;
}

export interface IdentitasRekaman {
  revisiKe: string;
  tanggalBerlaku: string;
}

export interface IdentitasMataKuliah {
  jenis: string;
  programStudi: string;
  fakultas: string;
  namaMataKuliah: string;
  kodeMataKuliah: string;
  bobotMataKuliah: string;
  mataKuliahPrasyarat: string;
  semester: string;
  sifatPengambilan: SifatPengambilan;
  ketersediaan: KetersediaanMK;
  pendekatanPembelajaran: PendekatanPembelajaran;
}

export interface CplItem {
  id: string;
  kode: string;
  kategori: string;
  deskripsi: string;
}

export interface CpmkItem {
  id: string;
  kode: string;
  deskripsi: string;
}

export interface SubCpmkItem {
  id: string;
  kode: string;
  cpmkKode: string;
  cplKode: string;
  deskripsi: string;
}

export interface PustakaItem {
  id: string;
  kode: string;
  referensi: string;
}

export interface KomponenPenilaian {
  id: string;
  komponen: string;
  bobot: number;
}

export interface JadwalKonsultasi {
  id: string;
  hari: string;
  jam: string;
}

export interface TabelKuliahRow {
  id: string;
  pertemuanKe: string;
  pokokBahasan: string;
  tugasMembaca: string;
  soal: string;
  tipe: 'kuliah' | 'uts' | 'uas';
}

export interface SapPertemuan {
  id: string;
  nomorPertemuan: string;
  subCpmkList: string[];
  indikator: string[];
  bentukPenilaian: string[];
  kriteriaPenilaian: string[];
  luringBentuk: string;
  luringMetode: string;
  luringPenugasan: string;
  daringBentuk: string;
  daringMetode: string;
  daringPenugasan: string;
  alokasiWaktu: string;
  materiPembelajaran: string[];
  rujukan: string;
  bobotPenilaian: number;
}

export interface SapGroup {
  id: string;
  pokokBahasan: string;
  capaianPembelajaran: string[];
  pertemuan: SapPertemuan[];
}

export interface TugasPemetaanRow {
  id: string;
  cpmk: string;
  subCpmk: string;
  cpl: string;
  bobot: number;
  kriteria: string;
}

export interface RencanaTugasItem {
  id: string;
  judul: string;
  pertemuanKe: string;
  pemetaanCpmk: TugasPemetaanRow[];
  pemetaanSoftSkill: TugasPemetaanRow[];
  deskripsiTugas: string[];
}

export interface RubrikAspekSkor {
  id: string;
  aspek: string;
  indikatorSkor4: string;
  indikatorSkor3: string;
  indikatorSkor2: string;
  indikatorSkor1: string;
}

export interface RubrikSkalaR5 {
  id: string;
  aspek: string;
}

export interface RubrikPenilaian {
  id: string;
  kode: string;
  judul: string;
  tipe: 'checklist-4' | 'indikator-4' | 'matriks-5';
  itemsChecklist?: string[];
  aspekIndikator?: RubrikAspekSkor[];
  aspekMatriks?: RubrikSkalaR5[];
}

export interface PengesahanPerson {
  nama: string;
  jabatan: string;
}

export interface PengesahanInfo {
  disiapkan: PengesahanPerson;
  diperiksa: PengesahanPerson;
  disetujui: PengesahanPerson;
  disahkan: PengesahanPerson;
}

export interface RiwayatRevisiRow {
  id: string;
  revisiKe: string;
  tanggalRevisi: string;
  uraianRevisi: string;
}

export interface RpsDocument {
  id: string;
  updatedAt: string;
  institusi: InstitusiInfo;
  dokumen: DokumenHeaderInfo;
  rekaman: IdentitasRekaman;
  identitas: IdentitasMataKuliah;
  cplList: CplItem[];
  cpmkList: CpmkItem[];
  subCpmkList: SubCpmkItem[];
  bahanKajian: string[];
  deskripsiSingkat: string;
  dosenPengampu: {
    koordinator: string;
    anggota: string[];
  };
  pustaka: {
    utama: PustakaItem[];
    pendukung: PustakaItem[];
  };
  penilaian: KomponenPenilaian[];
  jadwalKonsultasi: JadwalKonsultasi[];
  sanksi: string[];
  tabelKuliah: TabelKuliahRow[];
  sapGroups: SapGroup[];
  rencanaTugas: RencanaTugasItem[];
  rubrikPenilaian: RubrikPenilaian[];
  pengesahan: PengesahanInfo;
  riwayatRevisi: RiwayatRevisiRow[];
}
