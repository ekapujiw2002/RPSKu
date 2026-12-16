import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  PageBreak,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import type { RpsDocument } from '../types/rps';

const DEFAULT_FONT = 'Times New Roman';
const DEFAULT_SIZE = 24; // 12pt in OOXML half-points

const BORDER_THIN = {
  style: BorderStyle.SINGLE,
  size: 4,
  color: '000000',
};

const TABLE_BORDERS = {
  top: BORDER_THIN,
  bottom: BORDER_THIN,
  left: BORDER_THIN,
  right: BORDER_THIN,
  insideHorizontal: BORDER_THIN,
  insideVertical: BORDER_THIN,
};

function pText(
  text: string,
  options?: {
    bold?: boolean;
    italics?: boolean;
    size?: number;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    spaceBefore?: number;
    spaceAfter?: number;
    underline?: boolean;
  },
): Paragraph {
  return new Paragraph({
    alignment: options?.align,
    spacing: {
      before: options?.spaceBefore ?? 20,
      after: options?.spaceAfter ?? 40,
    },
    children: [
      new TextRun({
        text: text || '',
        bold: options?.bold,
        italics: options?.italics,
        size: options?.size ?? DEFAULT_SIZE,
        font: DEFAULT_FONT,
        underline: options?.underline ? {} : undefined,
      }),
    ],
  });
}

function sectionTitle(text: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 180, after: 80 },
    children: [
      new TextRun({
        text,
        bold: true,
        size: DEFAULT_SIZE,
        font: DEFAULT_FONT,
        color: '0F172A',
      }),
    ],
  });
}

function cell(
  children: Paragraph[],
  options?: {
    widthPct?: number;
    shading?: string;
    colSpan?: number;
    rowSpan?: number;
    vAlign?: 'top' | 'center' | 'bottom';
  },
): TableCell {
  return new TableCell({
    width: options?.widthPct
      ? { size: options.widthPct, type: WidthType.PERCENTAGE }
      : undefined,
    shading: options?.shading
      ? { fill: options.shading, type: ShadingType.CLEAR }
      : undefined,
    columnSpan: options?.colSpan,
    rowSpan: options?.rowSpan,
    verticalAlign: options?.vAlign ?? 'top',
    margins: { top: 70, bottom: 70, left: 100, right: 100 },
    children,
  });
}

function buildKopTable(doc: RpsDocument): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: TABLE_BORDERS,
    rows: [
      new TableRow({
        children: [
          cell(
            [
              pText(doc.identitas.kodeMataKuliah || 'RPS', {
                bold: true,
                size: 26,
                align: AlignmentType.CENTER,
              }),
            ],
            { widthPct: 16, rowSpan: 3, vAlign: 'center', shading: 'F8FAFC' },
          ),
          cell(
            [
              pText(doc.institusi.nama, { bold: true, size: 26, spaceAfter: 20 }),
              pText(doc.institusi.alamat, { size: 24, spaceAfter: 10 }),
              pText(`Telp. ${doc.institusi.telepon} | website: ${doc.institusi.website}`, {
                size: 24,
              }),
            ],
            { widthPct: 84, colSpan: 3 },
          ),
        ],
      }),
      new TableRow({
        children: [
          cell(
            [pText('NAMA DOKUMEN', { bold: true, size: 24, align: AlignmentType.CENTER })],
            { widthPct: 24, vAlign: 'center' },
          ),
          cell(
            [
              pText('Rencana Pembelajaran Semester (RPS)', {
                bold: true,
                size: 26,
                align: AlignmentType.CENTER,
                spaceAfter: 20,
              }),
              pText(`Mata Kuliah ${doc.identitas.namaMataKuliah}`, {
                bold: true,
                size: 26,
                align: AlignmentType.CENTER,
              }),
            ],
            { widthPct: 60, colSpan: 2, vAlign: 'center' },
          ),
        ],
      }),
      new TableRow({
        children: [
          cell(
            [
              pText('KODE DOKUMEN:', { bold: true, size: 24, align: AlignmentType.CENTER, spaceAfter: 10 }),
              pText(doc.dokumen.kodeDokumen, { bold: true, size: 24, align: AlignmentType.CENTER }),
            ],
            { widthPct: 24 },
          ),
          cell(
            [
              pText(`Tanggal Berlaku : ${doc.dokumen.tanggalBerlaku}`, { size: 24, spaceAfter: 10 }),
              pText(`Tanggal Revisi : ${doc.dokumen.tanggalRevisi}`, { size: 24 }),
            ],
            { widthPct: 38 },
          ),
          cell([pText(`Revisi : ${doc.dokumen.revisi}`, { size: 24 })], { widthPct: 22 }),
        ],
      }),
    ],
  });
}

export async function buildRpsDocxBlob(doc: RpsDocument): Promise<Blob> {
  const children: (Paragraph | Table)[] = [];

  children.push(buildKopTable(doc));

  // A. Identitas Rekaman RPS
  children.push(sectionTitle('A. IDENTITAS REKAMAN RPS'));
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: TABLE_BORDERS,
      rows: [
        new TableRow({
          children: [
            cell([pText(`Revisi ke- : ${doc.rekaman.revisiKe || '-'}`, { size: 24 })], { widthPct: 50 }),
            cell([pText(`Tanggal Berlaku : ${doc.rekaman.tanggalBerlaku || '-'}`, { size: 24 })], { widthPct: 50 }),
          ],
        }),
      ],
    }),
  );

  // B. Identitas Mata Kuliah
  children.push(sectionTitle('B. IDENTITAS MATA KULIAH'));
  const identitasPairs: [string, string][] = [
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

  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: TABLE_BORDERS,
      rows: identitasPairs.map(
        ([k, v]) =>
          new TableRow({
            children: [
              cell([pText(k, { bold: true, size: 24 })], { widthPct: 32, shading: 'FFFBEB' }),
              cell([pText(v || '-', { size: 24 })], { widthPct: 68 }),
            ],
          }),
      ),
    }),
  );

  children.push(pText('', { spaceBefore: 60, spaceAfter: 40 }));

  // Capaian Pembelajaran Table
  const cpRows: TableRow[] = [
    new TableRow({
      children: [
        cell([pText('Capaian Pembelajaran (CP)', { bold: true, size: 24 })], {
          colSpan: 4,
          shading: 'FDE68A',
        }),
      ],
    }),
    new TableRow({
      children: [
        cell([pText('CPL-PRODI yang dibebankan pada Mata Kuliah', { bold: true, size: 24 })], {
          colSpan: 4,
          shading: 'D1FAE5',
        }),
      ],
    }),
    ...doc.cplList.map(
      (cpl) =>
        new TableRow({
          children: [
            cell([pText(cpl.kode, { bold: true, size: 24 })], { widthPct: 16 }),
            cell(
              [
                pText(cpl.kategori, { bold: true, size: 24, spaceAfter: 20 }),
                pText(cpl.deskripsi, { size: 24 }),
              ],
              { colSpan: 3, widthPct: 84 },
            ),
          ],
        }),
    ),
    new TableRow({
      children: [
        cell([pText('Capaian Pembelajaran Mata Kuliah (CPMK)', { bold: true, size: 24 })], {
          colSpan: 4,
          shading: 'D1FAE5',
        }),
      ],
    }),
    ...doc.cpmkList.map(
      (cpmk) =>
        new TableRow({
          children: [
            cell([pText(cpmk.kode, { bold: true, size: 24 })], { widthPct: 16 }),
            cell([pText(cpmk.deskripsi, { size: 24 })], { colSpan: 3, widthPct: 84 }),
          ],
        }),
    ),
    new TableRow({
      children: [
        cell([pText('CPMK ==> Sub-CPMK ==> CPL', { bold: true, size: 24 })], {
          colSpan: 4,
          shading: 'FEF3C7',
        }),
      ],
    }),
    ...doc.subCpmkList.map(
      (sub) =>
        new TableRow({
          children: [
            cell([pText(sub.cpmkKode, { bold: true, size: 24 })], { widthPct: 16 }),
            cell([pText(sub.kode, { bold: true, size: 24 })], { widthPct: 18 }),
            cell([pText(sub.deskripsi, { size: 24 })], { widthPct: 54 }),
            cell([pText(sub.cplKode, { bold: true, size: 24, align: AlignmentType.CENTER })], {
              widthPct: 12,
            }),
          ],
        }),
    ),
    new TableRow({
      children: [
        cell([pText('Bahan Kajian', { bold: true, size: 24, align: AlignmentType.CENTER })], {
          colSpan: 4,
          shading: 'ECFDF5',
        }),
      ],
    }),
    new TableRow({
      children: [
        cell(
          doc.bahanKajian.map((bk, idx) => pText(`${idx + 1}. ${bk}`, { size: 24, spaceAfter: 20 })),
          { colSpan: 4 },
        ),
      ],
    }),
    new TableRow({
      children: [
        cell(
          [
            pText('Deskripsi Singkat Mata Kuliah', {
              bold: true,
              size: 24,
              align: AlignmentType.CENTER,
            }),
          ],
          { colSpan: 4, shading: 'D1FAE5' },
        ),
      ],
    }),
    new TableRow({
      children: [
        cell([pText(doc.deskripsiSingkat || '-', { size: 24 })], { colSpan: 4 }),
      ],
    }),
  ];

  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: TABLE_BORDERS,
      rows: cpRows,
    }),
  );

  // C. Dosen Pengampu
  children.push(sectionTitle('C. DOSEN PENGAMPU'));
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: TABLE_BORDERS,
      rows: [
        new TableRow({
          children: [
            cell([pText('Koordinator Mata Kuliah', { bold: true, size: 24 })], { widthPct: 32 }),
            cell([pText(doc.dosenPengampu.koordinator || '-', { size: 24 })], { widthPct: 68 }),
          ],
        }),
        new TableRow({
          children: [
            cell([pText('Anggota', { bold: true, size: 24 })], { widthPct: 32 }),
            cell(
              doc.dosenPengampu.anggota.length > 0
                ? doc.dosenPengampu.anggota.map((a, i) => pText(`${i + 1}. ${a}`, { size: 24 }))
                : [pText('-', { size: 24 })],
              { widthPct: 68 },
            ),
          ],
        }),
      ],
    }),
  );

  // D. Pustaka
  children.push(sectionTitle('D. PUSTAKA'));
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: TABLE_BORDERS,
      rows: [
        new TableRow({
          children: [
            cell([pText('Utama', { bold: true, size: 24 })], { widthPct: 20 }),
            cell(
              doc.pustaka.utama.map((p, i) =>
                pText(`${i + 1}. [${p.kode}] ${p.referensi}`, { size: 24, spaceAfter: 20 }),
              ),
              { widthPct: 80 },
            ),
          ],
        }),
        new TableRow({
          children: [
            cell([pText('Pendukung', { bold: true, size: 24 })], { widthPct: 20 }),
            cell(
              doc.pustaka.pendukung.map((p, i) =>
                pText(`${i + 1}. [${p.kode}] ${p.referensi}`, { size: 24, spaceAfter: 20 }),
              ),
              { widthPct: 80 },
            ),
          ],
        }),
      ],
    }),
  );

  // E. Penilaian
  children.push(sectionTitle('E. PENILAIAN'));
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: TABLE_BORDERS,
      rows: [
        new TableRow({
          children: doc.penilaian.map((p) =>
            cell(
              [
                pText(`${p.komponen} : ${p.bobot}%`, {
                  bold: true,
                  size: 24,
                  align: AlignmentType.CENTER,
                }),
              ],
              { widthPct: Math.floor(100 / Math.max(1, doc.penilaian.length)) },
            ),
          ),
        }),
      ],
    }),
  );

  // F. Jadwal Konsultasi
  children.push(sectionTitle('F. JADWAL KONSULTASI'));
  children.push(
    new Table({
      width: { size: 50, type: WidthType.PERCENTAGE },
      borders: TABLE_BORDERS,
      rows: [
        new TableRow({
          children: [
            cell([pText('Hari', { bold: true, size: 24 })], { widthPct: 50, shading: 'D1FAE5' }),
            cell([pText('Jam', { bold: true, size: 24 })], { widthPct: 50, shading: 'D1FAE5' }),
          ],
        }),
        ...doc.jadwalKonsultasi.map(
          (jk) =>
            new TableRow({
              children: [
                cell([pText(jk.hari, { size: 24 })], { widthPct: 50 }),
                cell([pText(jk.jam, { size: 24 })], { widthPct: 50 }),
              ],
            }),
        ),
      ],
    }),
  );

  // G. Sanksi
  children.push(sectionTitle('G. SANKSI'));
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: TABLE_BORDERS,
      rows: [
        new TableRow({
          children: [
            cell(
              doc.sanksi.map((s, idx) => pText(`${idx + 1}. ${s}`, { size: 24, spaceAfter: 20 })),
              { widthPct: 100 },
            ),
          ],
        }),
      ],
    }),
  );

  // H. Tabel Kuliah
  children.push(new Paragraph({ children: [new PageBreak()] }));
  children.push(sectionTitle('H. TABEL KULIAH, POKOK BAHASAN DAN TUGAS MEMBACA'));
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: TABLE_BORDERS,
      rows: [
        new TableRow({
          children: [
            cell([pText('Pertemuan Ke-', { bold: true, size: 24, align: AlignmentType.CENTER })], {
              widthPct: 14,
              shading: 'D1FAE5',
            }),
            cell([pText('POKOK BAHASAN', { bold: true, size: 24 })], {
              widthPct: 44,
              shading: 'D1FAE5',
            }),
            cell([pText('Tugas Membaca', { bold: true, size: 24 })], {
              widthPct: 28,
              shading: 'D1FAE5',
            }),
            cell([pText('Soal', { bold: true, size: 24, align: AlignmentType.CENTER })], {
              widthPct: 14,
              shading: 'D1FAE5',
            }),
          ],
        }),
        ...doc.tabelKuliah.map((row) =>
          row.tipe !== 'kuliah'
            ? new TableRow({
                children: [
                  cell(
                    [
                      pText(`${row.pertemuanKe}. ${row.pokokBahasan}`, {
                        bold: true,
                        size: 24,
                        align: AlignmentType.CENTER,
                      }),
                    ],
                    { colSpan: 4, shading: 'F1F5F9' },
                  ),
                ],
              })
            : new TableRow({
                children: [
                  cell([pText(row.pertemuanKe, { size: 24, align: AlignmentType.CENTER })], {
                    widthPct: 14,
                  }),
                  cell([pText(row.pokokBahasan, { size: 24 })], { widthPct: 44 }),
                  cell([pText(row.tugasMembaca, { size: 24 })], { widthPct: 28 }),
                  cell([pText(row.soal, { size: 24, align: AlignmentType.CENTER })], {
                    widthPct: 14,
                  }),
                ],
              }),
        ),
      ],
    }),
  );

  // I. Satuan Acara Pengajaran
  children.push(new Paragraph({ children: [new PageBreak()] }));
  children.push(sectionTitle('I. SATUAN ACARA PENGAJARAN (SAP)'));
  for (const group of doc.sapGroups) {
    children.push(pText(`Pokok Bahasan: ${group.pokokBahasan}`, { bold: true, size: 24, spaceBefore: 120 }));
    group.capaianPembelajaran.forEach((cp, idx) => {
      children.push(pText(`${idx + 1}. ${cp}`, { size: 24, spaceAfter: 20 }));
    });
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: TABLE_BORDERS,
        rows: [
          new TableRow({
            children: [
              cell([pText('No.', { bold: true, size: 24, align: AlignmentType.CENTER })], { widthPct: 7, shading: 'FDE68A' }),
              cell([pText('Sub-CPMK', { bold: true, size: 24 })], { widthPct: 14, shading: 'FDE68A' }),
              cell([pText('Indikator & Kriteria', { bold: true, size: 24 })], { widthPct: 28, shading: 'FDE68A' }),
              cell([pText('Luring / Daring', { bold: true, size: 24 })], { widthPct: 20, shading: 'FDE68A' }),
              cell([pText('Waktu', { bold: true, size: 24, align: AlignmentType.CENTER })], { widthPct: 9, shading: 'FDE68A' }),
              cell([pText('Materi & Rujukan', { bold: true, size: 24 })], { widthPct: 15, shading: 'FDE68A' }),
              cell([pText('Bobot', { bold: true, size: 24, align: AlignmentType.CENTER })], { widthPct: 7, shading: 'FDE68A' }),
            ],
          }),
          ...group.pertemuan.map(
            (p) =>
              new TableRow({
                children: [
                  cell([pText(p.nomorPertemuan, { bold: true, size: 24, align: AlignmentType.CENTER })], { widthPct: 7 }),
                  cell([pText(p.subCpmkList.join(', '), { size: 24 })], { widthPct: 14 }),
                  cell(
                    [
                      pText('Indikator:', { bold: true, size: 24, spaceAfter: 10 }),
                      ...p.indikator.filter(Boolean).map((i) => pText(`• ${i}`, { size: 24, spaceAfter: 10 })),
                      pText('Kriteria:', { bold: true, size: 24, spaceBefore: 30, spaceAfter: 10 }),
                      ...p.kriteriaPenilaian.filter(Boolean).map((k) => pText(`• ${k}`, { size: 24, spaceAfter: 10 })),
                    ],
                    { widthPct: 28 },
                  ),
                  cell(
                    [
                      pText(`Luring: ${p.luringBentuk} (${p.luringMetode})`, { size: 24, spaceAfter: 20 }),
                      pText(`Penugasan: ${p.luringPenugasan}`, { size: 24, spaceAfter: 20 }),
                      ...(p.daringBentuk !== '-' ? [pText(`Daring: ${p.daringBentuk}`, { size: 24 })] : []),
                    ],
                    { widthPct: 20 },
                  ),
                  cell([pText(p.alokasiWaktu, { size: 24, align: AlignmentType.CENTER })], { widthPct: 9 }),
                  cell(
                    [
                      ...p.materiPembelajaran.filter(Boolean).map((m, i) => pText(`${i + 1}. ${m}`, { size: 24, spaceAfter: 10 })),
                      pText(`Rujukan: ${p.rujukan}`, { bold: true, size: 24, spaceBefore: 20 }),
                    ],
                    { widthPct: 15 },
                  ),
                  cell([pText(`${p.bobotPenilaian}%`, { bold: true, size: 24, align: AlignmentType.CENTER })], { widthPct: 7 }),
                ],
              }),
          ),
        ],
      }),
    );
  }

  // Pengesahan
  children.push(sectionTitle('LEMBAR PENGESAHAN'));
  const signList = [
    { label: 'Disiapkan Oleh,', person: doc.pengesahan.disiapkan },
    { label: 'Diperiksa Oleh,', person: doc.pengesahan.diperiksa },
    { label: 'Disetujui Oleh,', person: doc.pengesahan.disetujui },
    { label: 'Disahkan Oleh,', person: doc.pengesahan.disahkan },
  ];
  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: TABLE_BORDERS,
      rows: [
        new TableRow({
          children: signList.map((s) =>
            cell([pText(s.label, { bold: true, size: 24, align: AlignmentType.CENTER })], {
              widthPct: 25,
              shading: 'D1FAE5',
            }),
          ),
        }),
        new TableRow({
          children: signList.map((s) =>
            cell(
              [
                pText('', { spaceBefore: 240, spaceAfter: 240 }),
                pText(s.person.nama || '-', {
                  bold: true,
                  underline: true,
                  size: 24,
                  align: AlignmentType.CENTER,
                }),
                pText(s.person.jabatan, { size: 24, align: AlignmentType.CENTER }),
              ],
              { widthPct: 25, vAlign: 'bottom' },
            ),
          ),
        }),
      ],
    }),
  );

  // Rencana Tugas
  if (doc.rencanaTugas.length > 0) {
    children.push(new Paragraph({ children: [new PageBreak()] }));
    children.push(sectionTitle('RENCANA TUGAS DAN PENILAIAN'));
    for (const tugas of doc.rencanaTugas) {
      children.push(pText('', { spaceBefore: 40, spaceAfter: 20 }));
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          borders: TABLE_BORDERS,
          rows: [
            new TableRow({
              children: [
                cell([pText(tugas.judul, { bold: true, size: 24 })], { colSpan: 3, shading: 'FCD34D' }),
                cell([pText(tugas.pertemuanKe, { bold: true, size: 24 })], { colSpan: 2, shading: 'FCD34D' }),
              ],
            }),
            new TableRow({
              children: [
                cell([pText('CPMK', { bold: true, size: 24 })], { widthPct: 16, shading: 'FEF3C7' }),
                cell([pText('Sub-CPMK', { bold: true, size: 24 })], { widthPct: 18, shading: 'FEF3C7' }),
                cell([pText('CPL', { bold: true, size: 24 })], { widthPct: 12, shading: 'FEF3C7' }),
                cell([pText('Bobot', { bold: true, size: 24, align: AlignmentType.CENTER })], { widthPct: 12, shading: 'FEF3C7' }),
                cell([pText('Kriteria Penilaian', { bold: true, size: 24 })], { widthPct: 42, shading: 'FEF3C7' }),
              ],
            }),
            ...[...tugas.pemetaanCpmk, ...tugas.pemetaanSoftSkill].map(
              (row) =>
                new TableRow({
                  children: [
                    cell([pText(row.cpmk, { size: 24 })], { widthPct: 16 }),
                    cell([pText(row.subCpmk, { size: 24 })], { widthPct: 18 }),
                    cell([pText(row.cpl, { size: 24 })], { widthPct: 12 }),
                    cell([pText(`${row.bobot}%`, { size: 24, align: AlignmentType.CENTER })], { widthPct: 12 }),
                    cell([pText(row.kriteria, { size: 24 })], { widthPct: 42 }),
                  ],
                }),
            ),
            new TableRow({
              children: [
                cell([pText('Deskripsi Tugas', { bold: true, size: 24 })], { colSpan: 5, shading: 'FEF3C7' }),
              ],
            }),
            new TableRow({
              children: [
                cell(
                  tugas.deskripsiTugas.map((d, i) => pText(`${i + 1}. ${d}`, { size: 24, spaceAfter: 20 })),
                  { colSpan: 5 },
                ),
              ],
            }),
          ],
        }),
      );
    }
  }

  // Instrumen Penilaian Rubrik R1-R8
  if (doc.rubrikPenilaian.length > 0) {
    children.push(new Paragraph({ children: [new PageBreak()] }));
    children.push(sectionTitle('INSTRUMEN PENILAIAN (RUBRIK)'));
    for (const rubrik of doc.rubrikPenilaian) {
      children.push(pText(`${rubrik.kode} — ${rubrik.judul}`, { bold: true, size: 24, spaceBefore: 100 }));
      if (rubrik.tipe === 'checklist-4' && rubrik.itemsChecklist) {
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: TABLE_BORDERS,
            rows: [
              new TableRow({
                children: [
                  cell([pText('No', { bold: true, size: 24, align: AlignmentType.CENTER })], { widthPct: 8, shading: 'FDE68A' }),
                  cell([pText('Aspek Penilaian', { bold: true, size: 24 })], { widthPct: 52, shading: 'FDE68A' }),
                  cell([pText('1 (Jarang)', { bold: true, size: 24, align: AlignmentType.CENTER })], { widthPct: 10, shading: 'FDE68A' }),
                  cell([pText('2 (Kadang)', { bold: true, size: 24, align: AlignmentType.CENTER })], { widthPct: 10, shading: 'FDE68A' }),
                  cell([pText('3 (Sering)', { bold: true, size: 24, align: AlignmentType.CENTER })], { widthPct: 10, shading: 'FDE68A' }),
                  cell([pText('4 (Selalu)', { bold: true, size: 24, align: AlignmentType.CENTER })], { widthPct: 10, shading: 'FDE68A' }),
                ],
              }),
              ...rubrik.itemsChecklist.map(
                (item, i) =>
                  new TableRow({
                    children: [
                      cell([pText(String(i + 1), { size: 24, align: AlignmentType.CENTER })], { widthPct: 8 }),
                      cell([pText(item, { size: 24 })], { widthPct: 52 }),
                      cell([pText('', { size: 24 })], { widthPct: 10 }),
                      cell([pText('', { size: 24 })], { widthPct: 10 }),
                      cell([pText('', { size: 24 })], { widthPct: 10 }),
                      cell([pText('', { size: 24 })], { widthPct: 10 }),
                    ],
                  }),
              ),
            ],
          }),
        );
      } else if (rubrik.tipe === 'indikator-4' && rubrik.aspekIndikator) {
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: TABLE_BORDERS,
            rows: [
              new TableRow({
                children: [
                  cell([pText('No', { bold: true, size: 24, align: AlignmentType.CENTER })], { widthPct: 7, shading: 'FDE68A' }),
                  cell([pText('Aspek Penilaian', { bold: true, size: 24 })], { widthPct: 25, shading: 'FDE68A' }),
                  cell([pText('Skor', { bold: true, size: 24, align: AlignmentType.CENTER })], { widthPct: 8, shading: 'FDE68A' }),
                  cell([pText('Indikator', { bold: true, size: 24 })], { widthPct: 60, shading: 'FDE68A' }),
                ],
              }),
              ...rubrik.aspekIndikator.flatMap((asp, i) => [
                new TableRow({
                  children: [
                    cell([pText(String(i + 1), { size: 24, align: AlignmentType.CENTER })], { widthPct: 7, rowSpan: 4 }),
                    cell([pText(asp.aspek, { bold: true, size: 24 })], { widthPct: 25, rowSpan: 4 }),
                    cell([pText('4', { bold: true, size: 24, align: AlignmentType.CENTER })], { widthPct: 8 }),
                    cell([pText(asp.indikatorSkor4, { size: 24 })], { widthPct: 60 }),
                  ],
                }),
                new TableRow({
                  children: [
                    cell([pText('3', { bold: true, size: 24, align: AlignmentType.CENTER })], { widthPct: 8 }),
                    cell([pText(asp.indikatorSkor3, { size: 24 })], { widthPct: 60 }),
                  ],
                }),
                new TableRow({
                  children: [
                    cell([pText('2', { bold: true, size: 24, align: AlignmentType.CENTER })], { widthPct: 8 }),
                    cell([pText(asp.indikatorSkor2, { size: 24 })], { widthPct: 60 }),
                  ],
                }),
                new TableRow({
                  children: [
                    cell([pText('1', { bold: true, size: 24, align: AlignmentType.CENTER })], { widthPct: 8 }),
                    cell([pText(asp.indikatorSkor1, { size: 24 })], { widthPct: 60 }),
                  ],
                }),
              ]),
            ],
          }),
        );
      } else if (rubrik.tipe === 'matriks-5' && rubrik.aspekMatriks) {
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: TABLE_BORDERS,
            rows: [
              new TableRow({
                children: [
                  cell([pText('Aspek', { bold: true, size: 24 })], { widthPct: 35, shading: 'FDE68A' }),
                  cell([pText('Sangat Kurang (0-20)', { bold: true, size: 24, align: AlignmentType.CENTER })], { widthPct: 13, shading: 'FDE68A' }),
                  cell([pText('Kurang (21-40)', { bold: true, size: 24, align: AlignmentType.CENTER })], { widthPct: 13, shading: 'FDE68A' }),
                  cell([pText('Cukup (41-60)', { bold: true, size: 24, align: AlignmentType.CENTER })], { widthPct: 13, shading: 'FDE68A' }),
                  cell([pText('Baik (61-80)', { bold: true, size: 24, align: AlignmentType.CENTER })], { widthPct: 13, shading: 'FDE68A' }),
                  cell([pText('Sangat Baik (81-100)', { bold: true, size: 24, align: AlignmentType.CENTER })], { widthPct: 13, shading: 'FDE68A' }),
                ],
              }),
              ...rubrik.aspekMatriks.map(
                (asp) =>
                  new TableRow({
                    children: [
                      cell([pText(asp.aspek, { size: 24 })], { widthPct: 35 }),
                      cell([pText('', { size: 24 })], { widthPct: 13 }),
                      cell([pText('', { size: 24 })], { widthPct: 13 }),
                      cell([pText('', { size: 24 })], { widthPct: 13 }),
                      cell([pText('', { size: 24 })], { widthPct: 13 }),
                      cell([pText('', { size: 24 })], { widthPct: 13 }),
                    ],
                  }),
              ),
            ],
          }),
        );
      }
    }
  }

  // Lampiran Riwayat Perubahan
  if (doc.riwayatRevisi.length > 0) {
    children.push(sectionTitle('LAMPIRAN — RIWAYAT PERUBAHAN REKAMAN'));
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: TABLE_BORDERS,
        rows: [
          new TableRow({
            children: [
              cell([pText('Revisi Ke-', { bold: true, size: 24, align: AlignmentType.CENTER })], { widthPct: 16, shading: 'F1F5F9' }),
              cell([pText('Tanggal Revisi', { bold: true, size: 24 })], { widthPct: 28, shading: 'F1F5F9' }),
              cell([pText('Uraian Revisi', { bold: true, size: 24 })], { widthPct: 56, shading: 'F1F5F9' }),
            ],
          }),
          ...doc.riwayatRevisi.map(
            (rev) =>
              new TableRow({
                children: [
                  cell([pText(rev.revisiKe, { size: 24, align: AlignmentType.CENTER })], { widthPct: 16 }),
                  cell([pText(rev.tanggalRevisi, { size: 24 })], { widthPct: 28 }),
                  cell([pText(rev.uraianRevisi, { size: 24 })], { widthPct: 56 }),
                ],
              }),
          ),
        ],
      }),
    );
  }

  const wordDoc = new Document({
    styles: {
      default: {
        document: {
          run: {
            font: DEFAULT_FONT,
            size: DEFAULT_SIZE,
          },
        },
        heading2: {
          run: {
            font: DEFAULT_FONT,
            size: DEFAULT_SIZE,
            bold: true,
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 11906, // A4 width in twips
              height: 16838, // A4 height in twips
            },
            margin: {
              top: 720,
              right: 720,
              bottom: 720,
              left: 720,
            },
          },
        },
        children,
      },
    ],
  });

  return Packer.toBlob(wordDoc);
}

export async function downloadRpsDocx(doc: RpsDocument): Promise<void> {
  const blob = await buildRpsDocxBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const slug = (doc.identitas.kodeMataKuliah || 'rps').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  a.download = `rps-${slug}.docx`;
  a.click();
  URL.revokeObjectURL(url);
}
