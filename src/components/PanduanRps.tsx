const PANDUAN_ITEMS = [
  {
    no: 1,
    judul: 'Sifat Pengambilan',
    isi: 'Berisi informasi sifat pengambilan mata kuliah berupa Wajib, Wajib Terbatas, atau Pilihan. Wajib jika diwajibkan bagi seluruh mahasiswa; Wajib Terbatas jika diwajibkan bagi konsentrasi tertentu; Pilihan jika merupakan mata kuliah pilihan.',
  },
  {
    no: 2,
    judul: 'Ketersediaan',
    isi: 'Berisi informasi ketersediaan mata kuliah berupa Umum atau Terbatas. Umum jika dapat diambil oleh mahasiswa dari berbagai program studi; Terbatas jika hanya dapat diambil mahasiswa fakultas/prodi atau status tertentu.',
  },
  {
    no: 3,
    judul: 'Pendekatan Pembelajaran',
    isi: 'Pilih Luring apabila pembelajaran murni dilakukan secara tatap muka di kelas, Daring apabila murni dilakukan secara online, atau Blended Learning apabila dilakukan campuran antara tatap muka dan online.',
  },
  {
    no: 4,
    judul: 'Capaian Pembelajaran Lulusan (CPL)',
    isi: 'Sejumlah capaian pembelajaran lulusan yang dibebankan pada mata kuliah terkait, terdiri dari aspek sikap, keterampilan umum, keterampilan khusus, dan pengetahuan (diberikan oleh Program Studi).',
  },
  {
    no: 5,
    judul: 'Capaian Pembelajaran Mata Kuliah (CPMK)',
    isi: 'Rumusan CPMK merupakan jabaran CPL yang dibebankan pada mata kuliah terkait dan disusun oleh Tim Pengampu Mata Kuliah.',
  },
  {
    no: 6,
    judul: 'Sub-CPMK',
    isi: 'Kemampuan tiap tahap pembelajaran yang dijabarkan langsung dari CPMK beserta level taksonomi kognitif, afektif, atau psikomotorik.',
  },
  {
    no: 7,
    judul: 'Penilaian',
    isi: 'Proses mengidentifikasi, mengumpulkan, dan mempersiapkan data beserta bukti untuk mengevaluasi proses dan hasil belajar mahasiswa secara edukatif, otentik, objektif, akuntabel, dan transparan.',
  },
  {
    no: 8,
    judul: 'Indikator Penilaian',
    isi: 'Pernyataan spesifik dan terukur yang mengidentifikasi pencapaian hasil belajar atau kinerja mahasiswa yang disertai bukti-bukti.',
  },
  {
    no: 9,
    judul: 'Teknik Penilaian',
    isi: 'Cara melakukan penilaian antara lain observasi, penilaian diri, penilaian antar mahasiswa, partisipasi, unjuk kerja, tes tulis, tes lisan, angket, praktik, simulasi, dan praktik lapangan.',
  },
  {
    no: 10,
    judul: 'Kriteria Penilaian',
    isi: 'Patokan yang digunakan sebagai ukuran atau acuan ketercapaian pembelajaran dalam penilaian berdasarkan indikator yang telah ditetapkan (mengacu ke Tabel R1–R8).',
  },
  {
    no: 11,
    judul: 'Bahan Kajian',
    isi: 'Daftar materi pembelajaran yang berasal dari cabang keilmuan program studi dan menjadi acuan untuk setiap pertemuan perkuliahan.',
  },
  {
    no: 12,
    judul: 'Materi Pembelajaran',
    isi: 'Disajikan dalam bentuk buku ajar, modul ajar, diktat, petunjuk praktikum, modul tutorial, buku referensi, monograf, podcast, video, dan sumber belajar lain yang setara.',
  },
  {
    no: 13,
    judul: 'Bentuk Pembelajaran',
    isi: 'Meliputi kuliah, responsi, tutorial, seminar, praktikum, praktik studio, praktik bengkel, praktik lapangan, penelitian/riset, KKN tematik, pertukaran mahasiswa, magang/praktek kerja, asistensi mengajar, proyek kemanusiaan, atau kewirausahaan.',
  },
  {
    no: 14,
    judul: 'Metode Pembelajaran',
    isi: 'Meliputi diskusi kelompok, simulasi, studi kasus, pembelajaran kolaboratif, pembelajaran kooperatif, pembelajaran berbasis proyek (PjBL), pembelajaran berbasis masalah (PBL), atau metode lain yang efektif.',
  },
  {
    no: 15,
    judul: 'Penugasan',
    isi: 'Pemberian tugas khusus kepada mahasiswa di luar jam pelajaran sebuah mata kuliah (di rumah, perpustakaan, maupun laboratorium) yang hasilnya dipertanggungjawabkan.',
  },
  {
    no: 16,
    judul: 'Bobot Penilaian',
    isi: 'Ukuran dalam persen (%) yang menunjukkan persentase penilaian keberhasilan satu tahap belajar terhadap nilai keberhasilan keseluruhan dalam mata kuliah (total 100%).',
  },
];

export function PanduanRps() {
  return (
    <div className="mx-auto max-w-[1000px] px-6 py-8 space-y-6">
      <div className="border-b border-slate-200 pb-5 space-y-2">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900">
          Panduan Pengisian Komponen RPS
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Penjelasan resmi isi per poin pada formulir Rencana Pembelajaran Semester (kode dokumen
          FM-UMDP-KUR-02.02) sebagai acuan tim pengampu mata kuliah.
        </p>
      </div>

      <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
        {PANDUAN_ITEMS.map((item) => (
          <div key={item.no} className="grid grid-cols-1 gap-2 p-5 sm:grid-cols-12 sm:gap-6">
            <div className="sm:col-span-4 flex items-baseline gap-2.5">
              <span className="font-mono-code text-xs font-semibold text-red-800">
                {String(item.no).padStart(2, '0')}.
              </span>
              <h2 className="text-sm font-semibold text-slate-900">{item.judul}</h2>
            </div>
            <p className="sm:col-span-8 text-sm text-slate-600 leading-relaxed">{item.isi}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
