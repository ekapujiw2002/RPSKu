import type { RpsDocument } from '../types/rps';

function mdCell(text: string): string {
  return String(text ?? '')
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, '<br/>')
    .trim();
}

export function buildRpsMarkdown(doc: RpsDocument): string {
  const lines: string[] = [];

  // Kop & Metadata Dokumen
  lines.push(`# Rencana Pembelajaran Semester (RPS)`);
  lines.push(`## Mata Kuliah: ${doc.identitas.namaMataKuliah || '-'} (${doc.identitas.kodeMataKuliah || '-'})`);
  lines.push('');
  lines.push(`**${doc.institusi.nama}**  `);
  lines.push(`${doc.institusi.alamat}  `);
  lines.push(`Telp. ${doc.institusi.telepon} | Website: ${doc.institusi.website}`);
  lines.push('');
  lines.push(`| Kode Dokumen | Tanggal Berlaku | Revisi | Tanggal Revisi |`);
  lines.push(`| --- | --- | --- | --- |`);
  lines.push(
    `| ${mdCell(doc.dokumen.kodeDokumen)} | ${mdCell(doc.dokumen.tanggalBerlaku)} | ${mdCell(doc.dokumen.revisi)} | ${mdCell(doc.dokumen.tanggalRevisi)} |`,
  );
  lines.push('');

  // A. Identitas Rekaman
  lines.push(`## A. Identitas Rekaman RPS`);
  lines.push(`- **Revisi ke-**: ${doc.rekaman.revisiKe || '-'}`);
  lines.push(`- **Tanggal Berlaku**: ${doc.rekaman.tanggalBerlaku || '-'}`);
  lines.push('');

  // B. Identitas Mata Kuliah
  lines.push(`## B. Identitas Mata Kuliah`);
  lines.push(`| Atribut | Keterangan |`);
  lines.push(`| --- | --- |`);
  const identitasRows: [string, string][] = [
    ['Jenis', doc.identitas.jenis],
    ['Program Studi', doc.identitas.programStudi],
    ['Fakultas', doc.identitas.fakultas],
    ['Nama Mata Kuliah', doc.identitas.namaMataKuliah],
    ['Kode Mata Kuliah', doc.identitas.kodeMataKuliah],
    ['Bobot Mata Kuliah', doc.identitas.bobotMataKuliah],
    ['Mata Kuliah Prasyarat', doc.identitas.mataKuliahPrasyarat],
    ['Semester', doc.identitas.semester],
    ['Sifat Pengambilan', doc.identitas.sifatPengambilan],
    ['Ketersediaan', doc.identitas.ketersediaan],
    ['Pendekatan Pembelajaran', doc.identitas.pendekatanPembelajaran],
  ];
  for (const [k, v] of identitasRows) {
    lines.push(`| **${mdCell(k)}** | ${mdCell(v || '-')} |`);
  }
  lines.push('');

  // Capaian Pembelajaran
  lines.push(`### CPL-PRODI yang Dibebankan pada Mata Kuliah`);
  lines.push(`| Kode CPL | Kategori | Deskripsi |`);
  lines.push(`| --- | --- | --- |`);
  for (const cpl of doc.cplList) {
    lines.push(`| **${mdCell(cpl.kode)}** | ${mdCell(cpl.kategori)} | ${mdCell(cpl.deskripsi)} |`);
  }
  lines.push('');

  lines.push(`### Capaian Pembelajaran Mata Kuliah (CPMK)`);
  lines.push(`| Kode CPMK | Rumusan CPMK |`);
  lines.push(`| --- | --- |`);
  for (const cpmk of doc.cpmkList) {
    lines.push(`| **${mdCell(cpmk.kode)}** | ${mdCell(cpmk.deskripsi)} |`);
  }
  lines.push('');

  lines.push(`### Pemetaan CPMK → Sub-CPMK → CPL`);
  lines.push(`| CPMK | Sub-CPMK | Kemampuan Akhir Tahapan Belajar | CPL |`);
  lines.push(`| --- | --- | --- | --- |`);
  for (const sub of doc.subCpmkList) {
    lines.push(
      `| ${mdCell(sub.cpmkKode)} | **${mdCell(sub.kode)}** | ${mdCell(sub.deskripsi)} | ${mdCell(sub.cplKode)} |`,
    );
  }
  lines.push('');

  lines.push(`### Bahan Kajian`);
  doc.bahanKajian.forEach((bk, idx) => {
    lines.push(`${idx + 1}. ${bk}`);
  });
  lines.push('');

  lines.push(`### Deskripsi Singkat Mata Kuliah`);
  lines.push(doc.deskripsiSingkat || '-');
  lines.push('');

  // C. Dosen Pengampu
  lines.push(`## C. Dosen Pengampu`);
  lines.push(`- **Koordinator Mata Kuliah**: ${doc.dosenPengampu.koordinator || '-'}`);
  if (doc.dosenPengampu.anggota.length > 0) {
    lines.push(`- **Anggota**:`);
    doc.dosenPengampu.anggota.forEach((a, idx) => {
      lines.push(`  ${idx + 1}. ${a}`);
    });
  } else {
    lines.push(`- **Anggota**: -`);
  }
  lines.push('');

  // D. Pustaka
  lines.push(`## D. Pustaka`);
  lines.push(`### Pustaka Utama`);
  doc.pustaka.utama.forEach((p, idx) => {
    lines.push(`${idx + 1}. **[${p.kode}]** ${p.referensi}`);
  });
  lines.push('');
  lines.push(`### Pustaka Pendukung`);
  doc.pustaka.pendukung.forEach((p, idx) => {
    lines.push(`${idx + 1}. **[${p.kode}]** ${p.referensi}`);
  });
  lines.push('');

  // E. Penilaian
  lines.push(`## E. Penilaian`);
  lines.push(`| Komponen | Bobot (%) |`);
  lines.push(`| --- | ---: |`);
  let totalBobot = 0;
  for (const p of doc.penilaian) {
    totalBobot += Number(p.bobot) || 0;
    lines.push(`| ${mdCell(p.komponen)} | ${p.bobot}% |`);
  }
  lines.push(`| **Total** | **${totalBobot}%** |`);
  lines.push('');

  // F. Jadwal Konsultasi
  lines.push(`## F. Jadwal Konsultasi`);
  lines.push(`| Hari | Jam |`);
  lines.push(`| --- | --- |`);
  for (const jk of doc.jadwalKonsultasi) {
    lines.push(`| ${mdCell(jk.hari)} | ${mdCell(jk.jam)} |`);
  }
  lines.push('');

  // G. Sanksi
  lines.push(`## G. Sanksi`);
  doc.sanksi.forEach((s, idx) => {
    lines.push(`${idx + 1}. ${s}`);
  });
  lines.push('');

  // H. Tabel Kuliah
  lines.push(`## H. Tabel Kuliah, Pokok Bahasan dan Tugas Membaca`);
  lines.push(`| Pertemuan Ke- | Pokok Bahasan | Tugas Membaca | Soal |`);
  lines.push(`| --- | --- | --- | --- |`);
  for (const row of doc.tabelKuliah) {
    if (row.tipe !== 'kuliah') {
      lines.push(`| **${mdCell(row.pertemuanKe)}** | **${mdCell(row.pokokBahasan)}** | - | **${mdCell(row.soal)}** |`);
    } else {
      lines.push(
        `| ${mdCell(row.pertemuanKe)} | ${mdCell(row.pokokBahasan)} | ${mdCell(row.tugasMembaca)} | ${mdCell(row.soal)} |`,
      );
    }
  }
  lines.push('');

  // I. Satuan Acara Pengajaran
  lines.push(`## I. Satuan Acara Pengajaran (SAP)`);
  for (const group of doc.sapGroups) {
    lines.push(`### Pokok Bahasan: ${group.pokokBahasan}`);
    lines.push(`**Capaian Pembelajaran:**`);
    group.capaianPembelajaran.forEach((cp, idx) => {
      lines.push(`${idx + 1}. ${cp}`);
    });
    lines.push('');
    lines.push(`| No. | Sub-CPMK | Indikator & Kriteria | Luring / Daring | Alokasi Waktu | Materi & Rujukan | Bobot |`);
    lines.push(`| --- | --- | --- | --- | --- | --- | ---: |`);
    for (const p of group.pertemuan) {
      const indText = p.indikator.filter(Boolean).map((x) => `- ${x}`).join('<br/>');
      const kritText = p.kriteriaPenilaian.filter(Boolean).map((x) => `- ${x}`).join('<br/>');
      const indKrit = `**Indikator:**<br/>${indText || '-'}<br/>**Kriteria:**<br/>${kritText || '-'}`;
      const metode = [
        `**Luring:** ${p.luringBentuk} (${p.luringMetode})`,
        `**Penugasan:** ${p.luringPenugasan}`,
        p.daringBentuk !== '-' ? `**Daring:** ${p.daringBentuk} (${p.daringMetode})` : '',
      ]
        .filter(Boolean)
        .join('<br/>');
      const materi = p.materiPembelajaran.filter(Boolean).map((m, i) => `${i + 1}. ${m}`).join('<br/>');
      const matRuj = `${materi || '-'}<br/>**Rujukan:** ${p.rujukan || '-'}`;
      lines.push(
        `| ${mdCell(p.nomorPertemuan)} | ${mdCell(p.subCpmkList.join(', '))} | ${indKrit} | ${metode} | ${mdCell(p.alokasiWaktu)} | ${matRuj} | ${p.bobotPenilaian}% |`,
      );
    }
    lines.push('');
  }

  // Pengesahan
  lines.push(`## Lembar Pengesahan`);
  lines.push(`| Disiapkan Oleh | Diperiksa Oleh | Disetujui Oleh | Disahkan Oleh |`);
  lines.push(`| --- | --- | --- | --- |`);
  lines.push(
    `| ${mdCell(doc.pengesahan.disiapkan.nama)}<br/>_${mdCell(doc.pengesahan.disiapkan.jabatan)}_ | ${mdCell(doc.pengesahan.diperiksa.nama)}<br/>_${mdCell(doc.pengesahan.diperiksa.jabatan)}_ | ${mdCell(doc.pengesahan.disetujui.nama)}<br/>_${mdCell(doc.pengesahan.disetujui.jabatan)}_ | ${mdCell(doc.pengesahan.disahkan.nama)}<br/>_${mdCell(doc.pengesahan.disahkan.jabatan)}_ |`,
  );
  lines.push('');

  // Rencana Tugas
  if (doc.rencanaTugas.length > 0) {
    lines.push(`## Rencana Tugas dan Penilaian`);
    for (const tugas of doc.rencanaTugas) {
      lines.push(`### ${tugas.judul} (${tugas.pertemuanKe})`);
      lines.push(`| CPMK | Sub-CPMK | CPL | Bobot | Kriteria Penilaian |`);
      lines.push(`| --- | --- | --- | ---: | --- |`);
      for (const row of [...tugas.pemetaanCpmk, ...tugas.pemetaanSoftSkill]) {
        lines.push(
          `| ${mdCell(row.cpmk)} | ${mdCell(row.subCpmk)} | ${mdCell(row.cpl)} | ${row.bobot}% | ${mdCell(row.kriteria)} |`,
        );
      }
      lines.push('');
      lines.push(`**Deskripsi Tugas:**`);
      tugas.deskripsiTugas.forEach((d, idx) => {
        lines.push(`${idx + 1}. ${d}`);
      });
      lines.push('');
    }
  }

  // Instrumen Penilaian
  if (doc.rubrikPenilaian.length > 0) {
    lines.push(`## Instrumen Penilaian (Rubrik)`);
    for (const rubrik of doc.rubrikPenilaian) {
      lines.push(`### ${rubrik.kode} — ${rubrik.judul}`);
      if (rubrik.tipe === 'checklist-4' && rubrik.itemsChecklist) {
        lines.push(`| No | Aspek Penilaian | 1 (Jarang) | 2 (Kadang) | 3 (Sering) | 4 (Selalu) |`);
        lines.push(`| --- | --- | --- | --- | --- | --- |`);
        rubrik.itemsChecklist.forEach((item, idx) => {
          lines.push(`| ${idx + 1} | ${mdCell(item)} | | | | |`);
        });
      } else if (rubrik.tipe === 'indikator-4' && rubrik.aspekIndikator) {
        lines.push(`| No | Aspek Penilaian | Skor 4 | Skor 3 | Skor 2 | Skor 1 |`);
        lines.push(`| --- | --- | --- | --- | --- | --- |`);
        rubrik.aspekIndikator.forEach((asp, idx) => {
          lines.push(
            `| ${idx + 1} | ${mdCell(asp.aspek)} | ${mdCell(asp.indikatorSkor4)} | ${mdCell(asp.indikatorSkor3)} | ${mdCell(asp.indikatorSkor2)} | ${mdCell(asp.indikatorSkor1)} |`,
          );
        });
      } else if (rubrik.tipe === 'matriks-5' && rubrik.aspekMatriks) {
        lines.push(`| Aspek | Sangat Kurang (0-20) | Kurang (21-40) | Cukup (41-60) | Baik (61-80) | Sangat Baik (81-100) |`);
        lines.push(`| --- | --- | --- | --- | --- | --- |`);
        rubrik.aspekMatriks.forEach((asp) => {
          lines.push(`| ${mdCell(asp.aspek)} | | | | | |`);
        });
      }
      lines.push('');
    }
  }

  // Riwayat Perubahan
  if (doc.riwayatRevisi.length > 0) {
    lines.push(`## Lampiran — Riwayat Perubahan Rekaman`);
    lines.push(`| Revisi Ke- | Tanggal Revisi | Uraian Revisi |`);
    lines.push(`| --- | --- | --- |`);
    for (const rev of doc.riwayatRevisi) {
      lines.push(`| ${mdCell(rev.revisiKe)} | ${mdCell(rev.tanggalRevisi)} | ${mdCell(rev.uraianRevisi)} |`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

export function downloadRpsMarkdown(doc: RpsDocument): void {
  const md = buildRpsMarkdown(doc);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const slug = (doc.identitas.kodeMataKuliah || 'rps').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  a.download = `rps-${slug}.md`;
  a.click();
  URL.revokeObjectURL(url);
}
