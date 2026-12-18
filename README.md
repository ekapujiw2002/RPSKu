# RPSKu

**RPSKu** adalah aplikasi web full-stack berbasis Node.js, React, TypeScript, dan SQLite untuk menyusun, mengelola, memvalidasi, serta mengekspor dokumen **Rencana Pembelajaran Semester (RPS)** dan **Evaluasi Ketercapaian CPL** mata kuliah secara terstruktur sesuai standar akademik perguruan tinggi (mengacu pada format dokumen mutu `FM-UMDP-KUR-02.02` dan `FM-UMDP-KUR-02.04`).

Aplikasi ini mendukung alur penyusunan RPS dari awal hingga siap cetak/bagikan—mulai dari identitas mata kuliah, pemetaan **CPL → CPMK → Sub-CPMK**, tabel jadwal 30 pertemuan (termasuk UTS/UAS), **Satuan Acara Pengajaran (SAP)** luring & daring (dengan pemilihan Capaian Pembelajaran langsung dari daftar CPMK), rencana tugas, editor **Rubrik Penilaian R1–R8+** interaktif, pengesahan & riwayat revisi, **Pratinjau Evaluasi Ketercapaian CPL** interaktif 5 tab, dialog **Konfirmasi CRUD** untuk mencegah salah aksi, hingga ekspor ke **PDF (Cetak F4 Portrait/Landscape)**, **Microsoft Word (`.docx`)** identik dengan `rps-sample.pdf`, **Excel Evaluasi Ketercapaian (`.xlsx`)** identik dengan `sample-evaluasi-ketercapaian-rps.xlsx`, **Markdown (`.md`)**, **JSON**, dan cadangan database **SQLite (`.sqlite`)**, serta dukungan hosting pada *relative subpath* (`APP_BASE_PATH`).

---

## Fitur & Tampilan Antarmuka (UI)

### 1. Daftar RPS & Manajemen Dokumen (`Daftar RPS`)
![Daftar RPS](docs/screenshots/01-daftar-rps.png)

Halaman utama pustaka dokumen RPS menyediakan:
- **Pencarian & Filter Cepat**: Cari berdasarkan nama mata kuliah, kode MK, program studi, atau nama dosen koordinator, serta filter sifat pengambilan (*Semua*, *Wajib*, *Wajib Terbatas*, *Pilihan*).
- **Indikator Kelengkapan Bobot**: Menampilkan jumlah sesi pertemuan dan total bobot penilaian tiap mata kuliah secara ringkas.
- **Manajemen Dokumen & Ekspor Langsung**: Tombol aksi per baris untuk **Sunting**, **Cetak (Pratinjau Dokumen)**, **Evaluasi (Pratinjau Evaluasi CPL)**, **Duplikasi RPS**, **Ekspor DOCX**, **Ekspor Markdown**, **Ekspor Evaluasi Ketercapaian (`.xlsx`)**, **Ekspor JSON**, dan **Hapus RPS**.
- **Utilitas Global & Keamanan Aksi**: Akses cepat ke **Muat Ulang** data dari SQLite, **PDF Contoh Asli** (`/api/sample-pdf`), **Unduh SQLite** (`/api/db/backup`), **Impor JSON**, dan **Buat RPS Baru**. Setiap aksi **Create, Read, Update, dan Delete (CRUD)** dilindungi oleh **dialog konfirmasi** agar pengguna tidak salah mengeksekusi aksi.

---

### 2. Editor Terstruktur A–B: Identitas & Capaian Pembelajaran (`Editor RPS`)
![Editor RPS Identitas dan CP](docs/screenshots/02-editor-rps.png)

Ruang kerja penyuntingan RPS dengan navigasi 7 bagian di panel kiri, kontrol masukan tervalidasi, dan ringkasan kelengkapan otomatis:
- **Header & Rekaman Dokumen**: Pengisian kop institusi, kode dokumen, tanggal berlaku dengan pemilih tanggal (`date` picker berformat tanggal Indonesia), dan dropdown nomor revisi.
- **Identitas Mata Kuliah**: Pengaturan prodi, fakultas, pecahan SKS Teori/Praktikum, prasyarat, dropdown semester (`1–8`), sifat pengambilan, ketersediaan, dan pendekatan pembelajaran.
- **Pemetaan CPL, CPMK, & Sub-CPMK**: Pengelolaan daftar capaian pembelajaran yang saling terhubung hingga bahan kajian dan deskripsi singkat mata kuliah dengan konfirmasi modal saat menambah atau menghapus item.
- **Simpan Otomatis & Terkonfirmasi ke SQLite**: Perubahan tersinkron otomatis (*debounce*) ke database SQLite melalui API disertai tombol **Simpan** manual berkonfirmasi serta menu ekspor & evaluasi terpadu (**Pratinjau Evaluasi CPL**, **Evaluasi Ketercapaian `.xlsx`**, **DOCX**, **Markdown**, **JSON**).

---

### 3. Editor Jadwal Kuliah, SAP, Tugas, & Rubrik (`Satuan Acara Pengajaran`)
![Editor SAP](docs/screenshots/03-editor-sap.png)

Bagian penyusunan operasional perkuliahan dengan kontrol UI terstruktur guna meminimalkan kesalahan input:
- **H. Tabel Kuliah (30 Sesi)**: Pengaturan pertemuan reguler, UTS, dan UAS dengan dropdown rentang pertemuan, jenis sesi, pemilih kode pustaka (`BW`/`BP`), dan soal evaluasi.
- **I. Satuan Acara Pengajaran (SAP)**: Pengelompokan pokok bahasan di mana **Capaian Pembelajaran dipilih langsung dari daftar CPMK** yang telah diisikan sebelumnya, lengkap dengan Sub-CPMK multi-pilih, indikator, bentuk/kriteria penilaian, aktivitas **Luring (Offline)** & **Daring (Online)**, dropdown alokasi waktu (`x Menit`), rujukan pustaka, dan validasi **Total Bobot SAP 100%**.
- **Rencana Tugas, Rubrik R1–R8+, & Pengesahan**: Pengisian deskripsi tugas/kuis, pemetaan soft-skill, tanda tangan pengesahan, tabel riwayat revisi bertanggal, serta **Editor Rubrik Penilaian Interaktif** yang mendukung tambah rubrik baru, sisipkan template R1–R8 standar, duplikasi, ubah urutan, konversi format (*Checklist 1–4*, *Indikator Skor 4–1*, *Matriks 0–100*), sunting aspek/indikator per skor, mode edit cepat per baris teks, dan pemulihan standar R1–R8 berkonfirmasi.

---

### 4. Pratinjau Dokumen Resmi Siap Cetak F4 (`Pratinjau Dokumen`)
![Pratinjau Dokumen F4](docs/screenshots/04-pratinjau-dokumen.png)

Menampilkan pratinjau dokumen formal sesuai tata letak standar cetak **F4 (`215.9mm × 330.2mm`)** yang selaras dengan `rps-sample.pdf`:
- **Tata Letak Resmi Portrait & Landscape**: Kop surat institusi, tabel identitas mata kuliah berbingkai terakota, matriks CP berkode warna, pustaka, kontrak/sanksi, jadwal perkuliahan (F4 Portrait), dilanjutkan halaman SAP otomatis berorientasi **F4 Landscape** serta rubrik penilaian dan blok tanda tangan pengesahan (kembali F4 Portrait).
- **Multi-Format Ekspor & Evaluasi**:
  - **Pratinjau Evaluasi**: Beralih langsung ke halaman pratinjau Evaluasi Ketercapaian CPL untuk mata kuliah yang sedang dibuka.
  - **Cetak / Simpan PDF**: Memicu dialog cetak browser dengan stylesheet `@media print` F4 Portrait/Landscape menggunakan tipografi **Cambria** (dan **Arial** untuk nama institusi pada kop).
  - **Simpan DOCX (`.docx`)**: Menghasilkan berkas Word dengan tata letak, lebar kolom, warna header/tabel, dan font **Cambria** yang sesuai persis dengan `rps-sample.pdf`.
  - **Simpan Markdown (`.md`)**: Menghasilkan dokumen Markdown terstruktur yang mudah dikelola di Git atau repositori dokumentasi.

---

### 5. Pratinjau & Ekspor Evaluasi Ketercapaian CPL (`Evaluasi CPL`)

Fitur **Evaluasi Ketercapaian** (`FM-UMDP-KUR-02.04`) menghitung dan memvisualisasikan distribusi bobot penilaian terhadap CPMK, Sub-CPMK, Soft Skill, dan CPL secara otomatis dari data RPS yang disusun, menggunakan mesin kalkulasi bersama antara pratinjau browser dan generator berkas Excel `.xlsx`.

#### 5a. Tab Summary (`Summary (Rekapitulasi)`)
![Pratinjau Evaluasi Summary](docs/screenshots/06-evaluasi-summary.png)

- **Kop Mutu & Identitas Mata Kuliah**: Menampilkan logo institusi, nomor dokumen `FM-UMDP-KUR-02.04`, identitas MK, dan tautan navigasi cepat antar lembar kerja (*sheet*).
- **Tabel 1. Kategori Penilaian**: Rekapitulasi persentase bobot untuk kategori Tugas, Kuis, Softskill, UTS, dan UAS.
- **Tabel 2. Soft Skill Kecirian MDP**: Pemetaan bobot atribut soft skill (disiplin, tanggung jawab, etika, kerja sama, komunikasi, berpikir kritis, kreativitas, kepemimpinan).
- **Tabel 3. Ketercapaian CPL & Indikator Keseimbangan**: Agregasi persentase ketercapaian tiap CPL beserta status validasi total bobot `100%`.

#### 5b. Tab Instrumen Penilaian (`Instrumen (Tabel 4)`)
![Pratinjau Evaluasi Instrumen](docs/screenshots/07-evaluasi-instrumen.png)

- **Matriks Instrumen 10 Kolom**: Menampilkan pemetaan tiap instrumen penilaian (*Tugas*, *Kuis*, *Softskill*, *UTS*, *UAS*) lengkap dengan pertemuan, bentuk penilaian, CPL, CPMK, Sub-CPMK, indikator, tingkat taksonomi, dan bobot.
- **Pewarnaan Kategori Sesuai Template Excel**: Baris diberi warna pembeda (**Softskill** hijau lembut, **Kuis** kuning lembut, **Tugas** putih, **UTS/UAS** abu-abu lembut) lengkap dengan legenda warna dan baris total `100%`.

#### 5c. Tab Bobot Sub-CPMK, Template Instrument, & Riwayat Revisi
![Pratinjau Evaluasi Bobot Sub-CPMK](docs/screenshots/08-evaluasi-subcpmk.png)

- **`Bobot Sub-CPMK (Tabel 5)`**: Rincian distribusi bobot penilaian per pertemuan dan rekapitulasi total per kode Sub-CPMK hingga genap `100%`.
- **`Template Instrument` & `Riwayat Revisi`**: Referensi datar instrumen (*Ket CPMK*, *Ket Sub CPMK*, *Taksonomi*, *CPL*, *Bobot*) serta tabel lampiran riwayat revisi, disertai tombol **Unduh Evaluasi (.xlsx)** untuk menghasilkan file Excel terformat sesuai `sample-evaluasi-ketercapaian-rps.xlsx`.

---

### 6. Panduan Pengisian Resmi (`Panduan Pengisian`)
![Panduan Pengisian RPS](docs/screenshots/05-panduan-pengisian.png)

Halaman referensi berisi **16 poin panduan resmi** pengisian komponen formulir RPS (mulai dari sifat pengambilan, ketersediaan, CPL/CPMK/Sub-CPMK, hingga aturan penyusunan tugas dan rubrik) sebagai acuan langsung bagi tim dosen pengampu.

---

## Struktur Proyek

```text
rpsku/
├── .env.example                          # Contoh konfigurasi env (PORT, NODE_ENV, SQLITE_DB_PATH, APP_BASE_PATH)
├── .gitignore                            # Aturan pengabaian node_modules, dist, .env, dan file runtime SQLite
├── LICENSE                               # Lisensi GPLv3
├── README.md                             # Dokumentasi proyek
├── index.html                            # Entry HTML untuk Vite + metadata halaman
├── metadata.json                         # Metadata aplikasi (nama & deskripsi)
├── package.json                          # Daftar dependensi & skrip npm (dev, build, start, dist:win, lint)
├── tsconfig.json                         # Konfigurasi TypeScript frontend & server web
├── tsconfig.electron.json                # Konfigurasi TypeScript proses main & preload Electron
├── electron-builder.yml                  # Konfigurasi paket Windows 10/11 64-bit (Portable .exe & Setup NSIS)
├── vite.config.ts                        # Konfigurasi Vite (base path dinamis dari env, watch ignore SQLite, React & Tailwind v4)
├── eslint.config.js                      # Konfigurasi ESLint
├── rps-sample.pdf                        # Berkas PDF contoh asli RPS (Sistem Digital E1204)
├── sample-evaluasi-ketercapaian-rps.xlsx # Template acuan workbook Excel Evaluasi Ketercapaian (FM-UMDP-KUR-02.04)
├── server.ts                             # Entry server web Express (subpath mounting, Vite dev middleware / static dist)
├── build/
│   ├── icon.png                          # Ikon aplikasi desktop (512x512 PNG)
│   └── icon.ico                          # Ikon aplikasi Windows multi-resolusi (.ico)
├── electron/
│   ├── main.ts                           # Proses utama Electron (embedded Express + SQLite, menu, & window)
│   └── preload.ts                        # Preload script aman via contextBridge
├── data/
│   └── rpsku.sqlite                      # Database SQLite runtime (otomatis dibuat saat startup)
├── docs/
│   └── screenshots/                      # Aset tangkapan layar UI untuk dokumentasi
│       ├── 01-daftar-rps.png
│       ├── 02-editor-rps.png
│       ├── 03-editor-sap.png
│       ├── 04-pratinjau-dokumen.png
│       ├── 05-panduan-pengisian.png
│       ├── 06-evaluasi-summary.png
│       ├── 07-evaluasi-instrumen.png
│       └── 08-evaluasi-subcpmk.png
└── src/
    ├── main.tsx                          # Root mounting React
    ├── index.css                         # Konfigurasi Tailwind CSS v4 & aturan cetak F4 Portrait/Landscape (@media print)
    ├── vite-env.d.ts                     # Deklarasi tipe modul aset statis Vite (*.png, dll.)
    ├── App.tsx                           # State utama aplikasi, konfirmasi navigasi/CRUD, sinkronisasi API ↔ SQLite, fallback localStorage
    ├── assets/
    │   └── umdp-logo.png                 # Logo institusi untuk pratinjau dokumen & header evaluasi
    ├── types/
    │   └── rps.ts                        # Definisi tipe TypeScript lengkap untuk RpsDocument
    ├── data/
    │   └── sampleRps.ts                  # Data bawaan (SAMPLE_RPS_SISTEM_DIGITAL), rubrik default R1–R8, & factory RPS kosong
    ├── db/
    │   └── sqlite.ts                     # Lapisan akses database SQLite (skema 16 tabel, CRUD transaksi, backup snapshot)
    ├── server/
    │   ├── env.ts                        # Loader .env tanpa dependensi eksternal & normalisasi APP_BASE_PATH
    │   └── createApp.ts                  # Factory Express REST API + static handler bersama mode Web & Electron
    ├── utils/
    │   ├── basePath.ts                   # Helper prefix API/asset URL sesuai import.meta.env.BASE_URL (subpath)
    │   ├── evaluasiData.ts               # Mesin kalkulasi evaluasi ketercapaian bersama klien & server (Tabel 1–5)
    │   ├── evaluasiXlsxServer.ts         # Pembentuk workbook ExcelJS (.xlsx) Evaluasi Ketercapaian di server
    │   ├── exportEvaluasiXlsx.ts         # Helper klien untuk mengunduh berkas evaluasi-ketercapaian-*.xlsx via API
    │   ├── exportDocx.ts                 # Generator dokumen Word (.docx) F4 Portrait/Landscape Cambria identik rps-sample.pdf
    │   └── exportMarkdown.ts             # Generator dokumen Markdown (.md)
    └── components/
        ├── ConfirmDialogProvider.tsx     # Modal dialog konfirmasi global terakses untuk seluruh aksi Create, Read, Update, Delete
        ├── RpsLibrary.tsx                # Halaman Daftar RPS, filter, muat ulang, impor JSON, ekspor, & backup SQLite
        ├── RpsEditor.tsx                 # Shell editor RPS 7-bagian, indikator status simpan, & menu ekspor
        ├── RpsDocumentPreview.tsx        # Tampilan pratinjau dokumen cetak F4 + aksi DOCX/Markdown/PDF/Evaluasi
        ├── EvaluasiPreview.tsx           # Pratinjau interaktif Evaluasi Ketercapaian CPL 5 tab + unduh XLSX
        ├── PanduanRps.tsx                # Halaman panduan pengisian 16 poin
        └── editor/
            ├── FieldControls.tsx                 # Kontrol input tervalidasi (Tanggal ID, Angka, SKS, Jam, Pertemuan, Pemilih CPMK/Sub-CPMK)
            ├── IdentitasCpSection.tsx            # Form bagian A–B (Kop, Identitas MK, CPL, CPMK, Sub-CPMK, Bahan Kajian)
            ├── PengampuPustakaSection.tsx        # Form bagian C–G (Dosen Pengampu, Pustaka, Penilaian, Konsultasi, Sanksi)
            ├── TabelKuliahSapSection.tsx         # Form bagian H–I (Tabel 30 Pertemuan & Grup SAP Luring/Daring + pemilih CPMK)
            ├── RubrikEditorSection.tsx           # Editor interaktif Rubrik Penilaian R1–R8+ (tambah, template, konversi, edit skor)
            └── TugasRubrikPengesahanSection.tsx  # Form Rencana Tugas, integrasi RubrikEditorSection, Pengesahan, & Riwayat Revisi
```

---

## Arsitektur Sistem

RPSKu menggunakan arsitektur **Full-Stack Monolith** dalam satu proses Node.js, di mana Express bertindak sekaligus sebagai penyedia REST API dan server frontend (Vite middleware saat development, atau static file server `dist/` saat produksi), lengkap dengan dukungan mounting pada *base path* root (`/`) maupun *subpath* (`/rpsku`):

```text
+-----------------------------------------------------------------------------+
|                          Browser (React 19 SPA)                             |
|                                                                             |
|  [ConfirmDialogProvider] --> Konfirmasi Create / Read / Update / Delete     |
|  [RpsLibrary]  [RpsEditor]  [RpsDocumentPreview]  [EvaluasiPreview] [Panduan]|
|       |             |                 |                   |                 |
|       |      Export Client-Side:      |     Shared Logic: evaluasiData.ts   |
|       |      - DOCX (docx v9, F4)     |     - Tabel 1-5 & Validasi 100%     |
|       |      - Markdown (.md)         |                   |                 |
|       |      - JSON & Print F4 PDF    |                   |                 |
|       +-------------+-----------------+-------------------+                 |
|                     | fetch(apiUrl('/api/*')) + localStorage cache          |
+---------------------|-------------------------------------------------------+
                      v
+-----------------------------------------------------------------------------+
|                     Node.js 22 + Express Server                             |
|                  (server.ts :3000, subpath: APP_BASE_PATH)                  |
|                                                                             |
|  REST Endpoints (di bawah BASE_PATH):                                       |
|  - GET/POST/PUT/DELETE  /api/rps, /api/rps/:id                              |
|  - POST/GET             /api/rps/evaluasi-xlsx, /api/rps/:id/evaluasi-xlsx  |
|  - GET                  /api/db/info, /api/db/backup, /api/health           |
|  - GET                  /api/sample-pdf                                     |
|  - Dev: Vite Middleware | Prod: express.static('dist')                      |
+---------------------|-------------------------------------------------------+
                      |---> [ ExcelJS Generator (evaluasiXlsxServer.ts) ]
                      v
+-----------------------------------------------------------------------------+
|                   SQLite Engine (node:sqlite)                               |
|                     (src/db/sqlite.ts)                                      |
|                                                                             |
|  - 16 Tabel Relasional (rps_documents + 15 tabel anak)                      |
|  - PRAGMA journal_mode = WAL & PRAGMA foreign_keys = ON                     |
|  - Transaksi atomik (BEGIN IMMEDIATE ... COMMIT / ROLLBACK)                 |
|  - Snapshot backup konsisten via VACUUM INTO                                |
+-----------------------------------------------------------------------------+
                      |
                      v
             [ data/rpsku.sqlite ]
```

### Alur Kerja Data & Persistensi
1. **Inisialisasi**: Saat server menyala, `getDb()` membuka berkas SQLite, mengaktifkan `WAL` dan `foreign_keys`, membuat 16 tabel jika belum ada, dan otomatis mengisi data contoh *Sistem Digital (`E1204`)* apabila tabel `rps_documents` masih kosong.
2. **Sinkronisasi Klien–Server & Konfirmasi CRUD**: Aplikasi memuat daftar RPS dari `/api/rps` (SQLite sebagai sumber utama) via helper `apiUrl()` yang mengikuti `APP_BASE_PATH`, dan menyimpannya ke `localStorage` (`rpsku_documents_v1`) sebagai cache cadangan apabila koneksi terputus. Setiap penyuntingan pada editor melakukan *auto-save* tertunda (*debounce* 650 ms) via `PUT /api/rps/:id`, sedangkan seluruh aksi eksplisit **Create, Read, Update, dan Delete** meminta konfirmasi pengguna terlebih dahulu melalui `ConfirmDialogProvider`.
3. **Pratinjau & Ekspor Dokumen**:
   - **Browser**: Pembuatan berkas `.docx` (F4 Portrait/Landscape Cambria identik `rps-sample.pdf`), `.md`, `.json`, pencetakan PDF F4, dan kalkulasi pratinjau `EvaluasiPreview` diproses langsung di browser menggunakan `src/utils/evaluasiData.ts`.
   - **Server**: Pembuatan berkas `evaluasi-ketercapaian-*.xlsx` menggunakan `exceljs` (`/api/rps/evaluasi-xlsx` dan `/api/rps/:id/evaluasi-xlsx` dengan logika kalkulasi yang sama dari `evaluasiData.ts` dan styling Cambria sesuai `sample-evaluasi-ketercapaian-rps.xlsx`), serta cadangan `.sqlite` via `VACUUM INTO` untuk menghasilkan berkas database yang utuh dan konsisten.

---

## Tech Stack

| Lapisan | Teknologi | Versi | Peran |
| :--- | :--- | :--- | :--- |
| **Runtime** | Node.js | `>= 22.13` | Menjalankan server & menyediakan modul `node:sqlite` bawaan |
| **Backend** | Express | `^4.21.2` | REST API, streaming PDF/backup SQLite, & hosting SPA (root/subpath) |
| **Database** | SQLite (`node:sqlite`) | Built-in | Penyimpanan relasional lokal berbasis berkas tanpa kompilasi addon C++ |
| **Frontend** | React + React DOM | `^19.0.0` | Antarmuka SPA interaktif |
| **Bahasa** | TypeScript | `^5.7.3` | Type safety penuh di sisi klien dan server |
| **Styling** | Tailwind CSS (`@tailwindcss/vite`) | `^4.0.9` | Utility-first styling & aturan cetak F4 Portrait/Landscape `@media print` |
| **Ekspor Word** | `docx` | `^9.17.0` | Generator berkas `.docx` native identik `rps-sample.pdf` |
| **Ekspor Excel** | `exceljs` | `^4.4.0` | Generator workbook Evaluasi Ketercapaian CPL (`.xlsx`) terformat |
| **Ikon** | `lucide-react` | `^0.475.0` | Set ikon UI konsisten |
| **Bundler & Runner** | Vite + `tsx` + `esbuild` | `^6.2.0` / `^4.19.3` / `^0.28.0` | Build frontend, runner server TS, & bundling main process Electron |
| **Desktop Wrapper** | Electron + `electron-builder` | `^45.7.0` / `^26.18.0` | Aplikasi desktop standalone Windows 10/11 64-bit (Portable & Setup NSIS) |
| **Linter** | ESLint + `typescript-eslint` | `^9.21.0` | Pemeriksaan kualitas & konsistensi kode |

---

## Konfigurasi Database (SQLite)

Aplikasi menggunakan SQLite bawaan Node.js (`DatabaseSync` dari `node:sqlite`) sehingga **tidak membutuhkan instalasi server database terpisah** maupun kompilasi native addon (`node-gyp`).

### Variabel Lingkungan
Konfigurasikan melalui file `.env` (salin dari `.env.example`):

```env
PORT=3000
NODE_ENV=development
SQLITE_DB_PATH=data/rpsku.sqlite
APP_BASE_PATH=/rpsku
```

- `PORT`: Port HTTP server Express (default `3000`).
- `NODE_ENV`: Mode runtime (`development` untuk Vite HMR/middleware atau `production` untuk melayani `dist/`).
- `SQLITE_DB_PATH`: Lokasi berkas database SQLite (relatif terhadap root proyek atau path absolut). Secara default mengarah ke `data/rpsku.sqlite`.
- `APP_BASE_PATH`: Relative path / subpath hosting aplikasi (default `/` untuk root apabila `.env` tidak diset; isi `/rpsku` pada `.env` apabila aplikasi dihosting di `https://sw.mdp.net.id/rpsku`). Setelah mengubah nilai ini pada `.env`, jalankan ulang `npm run build` sebelum `npm run start`.

### Skema Tabel Relasional
Database terdiri dari **16 tabel** dengan relasi *cascade delete* (`ON DELETE CASCADE`) dan kunci utama komposit `(rps_id, id)` untuk menjaga isolasi data antar dokumen:

| Kategori | Nama Tabel | Isi Data |
| :--- | :--- | :--- |
| **Induk** | `rps_documents` | Metadata dokumen, institusi, rekaman, identitas MK, deskripsi singkat, pengesahan |
| **Capaian** | `rps_cpl`, `rps_cpmk`, `rps_sub_cpmk`, `rps_bahan_kajian` | Pemetaan CPL-CPMK-Sub-CPMK dan daftar bahan kajian |
| **Pengampu & Aturan** | `rps_dosen_anggota`, `rps_pustaka`, `rps_penilaian`, `rps_jadwal_konsultasi`, `rps_sanksi` | Anggota dosen, pustaka utama/pendukung, komponen bobot, jadwal konsultasi, sanksi |
| **Perkuliahan** | `rps_tabel_kuliah` | Jadwal pertemuan 1–30 (kuliah, UTS, UAS) |
| **SAP** | `rps_sap_groups`, `rps_sap_pertemuan` | Kelompok pokok bahasan dan rincian metode luring/daring per pertemuan |
| **Evaluasi & Revisi** | `rps_rencana_tugas`, `rps_rubrik`, `rps_riwayat_revisi` | Daftar rencana tugas, rubrik penilaian R1–R8, dan riwayat revisi |

### Endpoint Manajemen Database
- `GET /api/health` — Cek status server serta ringkasan statistik SQLite.
- `GET /api/db/info` — Menampilkan engine (`SQLite (node:sqlite)`), path berkas, ukuran byte, dan jumlah dokumen RPS.
- `GET /api/db/backup` — Membuat snapshot bersih (`VACUUM INTO`) dan mengunduh berkas `rpsku-backup.sqlite`.

---

## Cara Build & Deploy

### Prasyarat
- **Node.js `v22.13.0` atau lebih baru** (wajib untuk dukungan `node:sqlite` dan definisi tipe `@types/node` v22).
- **npm** (termasuk dalam instalasi Node.js).

---

### A. Mode Local (Pengembangan & Produksi Lokal)

#### 1. Instalasi & Konfigurasi Awal
```bash
git clone https://github.com/ekapujiw2002/RPSKu
cd rpsku
npm install
cp .env.example .env
```

#### 2. Menjalankan Mode Pengembangan (Local Development)
Menjalankan Express backend sekaligus Vite dev middleware pada port `3000`:
```bash
npm run dev
```
Buka browser ke `http://localhost:3000`. Database `data/rpsku.sqlite` akan dibuat otomatis saat server dijalankan pertama kali.

#### 3. Pemeriksaan Kode & Build Produksi Lokal
Validasi tipe TypeScript, linting, dan kompilasi aset frontend ke folder `dist/`:
```bash
npx tsc --noEmit
npm run lint
npm run build
```

#### 4. Menjalankan Hasil Build Produksi di Lokal
```bash
npm run start
```
Perintah di atas menjalankan `NODE_ENV=production tsx server.ts`, melayani aset statis dari `dist/` sekaligus seluruh API SQLite pada `http://localhost:3000`.

---

### B. Build Aplikasi Desktop Standalone Windows 10/11 64-bit (Electron)

Aplikasi dapat dikemas menjadi aplikasi desktop Windows 10/11 64-bit (`x64`) yang menjalankan Express + SQLite secara internal tanpa perlu Node.js terpasang di komputer pengguna:

1. **Kompilasi sekaligus menghasilkan installer Setup + Portable `.exe`** (disarankan dijalankan langsung di Windows 10/11 64-bit):
   ```bash
   npm run dist:win
   ```
   Hasil berada di folder `release/`:
   - `RPSKu-1.0.0-win-x64-portable.exe` — **1 file executable standalone** (portabel; database disimpan di `data/rpsku.sqlite` di sebelah `.exe` jika foldernya dapat ditulisi).
   - `RPSKu-1.0.0-win-x64-setup.exe` — **Installer Windows (NSIS)** lengkap dengan pintasan Desktop & Start Menu (database otomatis disimpan di `%APPDATA%\RPSKu\rpsku.sqlite`).

2. **Hanya membuat 1 file Portable `.exe`**:
   ```bash
   npm run dist:win:portable
   ```

3. **Build dari Linux/macOS menggunakan Docker Wine**:
   ```bash
   docker run --rm -v ${PWD}:/project electronuserland/builder:wine \
     /bin/bash -c "npm ci && npm run dist:win"
   ```

---

### C. Mode Remote Deployment

Karena seluruh data disimpan di berkas `SQLITE_DB_PATH` (`data/rpsku.sqlite`), **pastikan lingkungan remote memiliki penyimpanan persisten (*persistent disk/volume*)** agar data RPS tidak hilang saat container atau server dimulai ulang.

#### Opsi 1: Deploy ke VPS / Server Linux (Ubuntu/Debian + PM2 + Nginx)
1. **Pasang Node.js 22 LTS** di server, lalu kloning proyek dan pasang dependensi:
   ```bash
   npm ci
   npm run build
   ```
2. **Siapkan file `.env` produksi**:
   ```env
   PORT=3000
   NODE_ENV=production
   SQLITE_DB_PATH=/var/lib/rpsku/rpsku.sqlite
   APP_BASE_PATH=/rpsku
   ```
   *(Gunakan `APP_BASE_PATH=/` jika dihosting di domain root, atau `/rpsku` untuk `https://sw.mdp.net.id/rpsku`. Jalankan ulang `npm run build` setiap kali mengubah `APP_BASE_PATH`, dan pastikan direktori `/var/lib/rpsku` dapat ditulisi oleh user aplikasi).*
3. **Jalankan dengan PM2** agar tetap aktif di latar belakang:
   ```bash
   npm install -g pm2
   pm2 start "npm run start" --name rpsku
   pm2 save
   pm2 startup
   ```
4. **Konfigurasi Reverse Proxy Nginx** (contoh hosting pada subpath `https://sw.mdp.net.id/rpsku`):
   ```nginx
   server {
       listen 443 ssl;
       server_name sw.mdp.net.id;

       client_max_body_size 10M;

       location = /rpsku {
           return 301 /rpsku/;
       }

       location /rpsku/ {
           proxy_pass http://127.0.0.1:3000/rpsku/;
           proxy_http_version 1.1;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```

#### Opsi 2: Deploy dengan Docker (Container + Persistent Volume)
Buat `Dockerfile` pada root proyek:

```dockerfile
FROM node:22-alpine

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000
ENV SQLITE_DB_PATH=/app/data/rpsku.sqlite

RUN mkdir -p /app/data
VOLUME ["/app/data"]
EXPOSE 3000

CMD ["npm", "run", "start"]
```

Jalankan container dengan *named volume* agar database SQLite bertahan di luar siklus hidup container:
```bash
docker build -t rpsku:latest .
docker run -d \
  --name rpsku \
  -p 3000:3000 \
  -v rpsku_sqlite_data:/app/data \
  --restart unless-stopped \
  rpsku:latest
```

#### Opsi 3: Deploy ke PaaS (Railway / Render / Fly.io / Cloud Run)
1. Atur **Build Command**: `npm install && npm run build`
2. Atur **Start Command**: `npm run start`
3. Tambahkan **Environment Variables**:
   - `NODE_ENV=production`
   - `PORT=3000` (atau biarkan platform menyuntikkan `PORT`; `server.ts` otomatis membaca `process.env.PORT`)
   - `SQLITE_DB_PATH=/data/rpsku.sqlite`
   - `APP_BASE_PATH=/` (atau `/rpsku` bila dihosting pada subpath — wajib diset sebelum menjalankan *build command* agar aset Vite cocok)
4. **Mount Persistent Disk / Volume** ke direktori `/data` (misalnya Render Persistent Disk, Fly Volume, Railway Volume, atau Cloud Storage FUSE/NFS). Tanpa volume persisten, platform *stateless* akan mengembalikan database ke kondisi awal setiap kali deploy ulang.
5. Gunakan tombol **Unduh SQLite** di halaman utama secara berkala untuk menyimpan salinan cadangan luring.

---

## Lisensi

Proyek ini dirilis di bawah lisensi **GNU General Public License v3.0** — lihat berkas [LICENSE](LICENSE) untuk detail lengkap.
