import fs from 'node:fs';
import path from 'node:path';
import ExcelJS from 'exceljs';
import type { RpsDocument } from '../types/rps';
import {
  SOFT_SKILL_LABELS,
  buildInstrumentGroups,
  extractTaksonomi,
  resolveCategoryTargets,
  round2,
  type InstrumenKategori,
  type InstrumentGroup,
  type InstrumentSubItem,
} from './evaluasiData';

const FONT_CAMBRIA = 'Cambria';

const FILL_HEADER_BLUE: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FF9CC2E5' },
};

const FILL_KUIS: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFFEF2CB' },
};

const FILL_SOFTSKILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFE2EFD9' },
};

const FILL_EXAM: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFF2F2F2' },
};

const FILL_WHITE: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFFFFFFF' },
};

const FILL_STATUS_OK: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FF00B050' },
};

const FILL_STATUS_ERR: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFFF0000' },
};

const THIN_BLACK: ExcelJS.Border = {
  style: 'thin',
  color: { argb: 'FF000000' },
};

const THIN_NOTE_BLUE: ExcelJS.Border = {
  style: 'thin',
  color: { argb: 'FF4472C4' },
};

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: THIN_BLACK,
  left: THIN_BLACK,
  bottom: THIN_BLACK,
  right: THIN_BLACK,
};

function loadInstitutionLogo(): Buffer | null {
  const candidates = [
    process.env.RPSKU_LOGO_PATH,
    path.resolve(process.cwd(), 'src/assets/umdp-logo.png'),
    path.resolve(process.cwd(), 'assets/umdp-logo.png'),
  ].filter((p): p is string => Boolean(p));
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      return fs.readFileSync(p);
    }
  }
  return null;
}

function estimateWrappedHeight(text: string, colWidthChars: number, linePt = 15.75): number {
  if (!text) return linePt;
  const effectiveChars = Math.max(8, colWidthChars - 2);
  const lines = text
    .split('\n')
    .reduce((sum, part) => sum + Math.max(1, Math.ceil(part.length / effectiveChars)), 0);
  return Math.max(linePt, lines * linePt);
}

export async function buildEvaluasiKetercapaianXlsxBuffer(doc: RpsDocument): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = doc.dosenPengampu.koordinator || 'RPSKu';
  wb.created = new Date();
  wb.modified = new Date();

  const targets = resolveCategoryTargets(doc);
  const instrumentGroups = buildInstrumentGroups(doc);

  // Create sheets in the exact order of sample-evaluasi-ketercapaian-rps.xlsx
  const wsTemplate = wb.addWorksheet('template Instrument', {
    views: [
      {
        state: 'frozen',
        xSplit: 0,
        ySplit: 1,
        topLeftCell: 'A2',
        showGridLines: true,
        zoomScale: 55,
        zoomScaleNormal: 55,
      },
    ],
    pageSetup: {
      margins: { left: 0.7, right: 0.7, top: 0.75, bottom: 0.75, header: 0.3, footer: 0.3 },
    },
  });

  const wsSummary = wb.addWorksheet('summary', {
    views: [
      {
        state: 'normal',
        showGridLines: false,
        zoomScale: 100,
        zoomScaleNormal: 100,
      },
    ],
    pageSetup: {
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 1,
      margins: { left: 0.7, right: 0.7, top: 0.75, bottom: 0.75, header: 0, footer: 0 },
    },
  });

  const wsInstrumen = wb.addWorksheet('instrumen', {
    views: [
      {
        state: 'normal',
        showGridLines: false,
        zoomScale: 85,
        zoomScaleNormal: 85,
      },
    ],
    pageSetup: {
      orientation: 'portrait',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 1,
      margins: { left: 0.7, right: 0.7, top: 0.75, bottom: 0.75, header: 0, footer: 0 },
    },
  });

  const wsBobotSub = wb.addWorksheet('bobot sub-CPMK', {
    views: [
      {
        state: 'normal',
        showGridLines: false,
        zoomScale: 100,
        zoomScaleNormal: 100,
      },
    ],
    pageSetup: {
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 1,
      margins: { left: 0.7, right: 0.7, top: 0.75, bottom: 0.75, header: 0, footer: 0 },
    },
  });

  const wsRiwayat = wb.addWorksheet('Riwayat Revisi', {
    views: [
      {
        state: 'normal',
        showGridLines: false,
        zoomScale: 100,
        zoomScaleNormal: 100,
      },
    ],
    pageSetup: {
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 1,
      margins: { left: 0.7, right: 0.7, top: 0.75, bottom: 0.75, header: 0, footer: 0 },
    },
  });

  const wsMasterCpl = wb.addWorksheet('Master CPL', { state: 'hidden' });
  const wsMasterCpmk = wb.addWorksheet('Master CPMK', { state: 'hidden' });

  // Active tab on open: summary (index 1)
  wb.views = [
    {
      x: -108,
      y: -108,
      width: 23256,
      height: 12720,
      firstSheet: 0,
      activeTab: 1,
      visibility: 'visible',
    },
  ];

  // =========================================================================
  // 1. Sheet: instrumen (built early so we know exact row bounds for formulas)
  // =========================================================================
  wsInstrumen.columns = [
    { width: 11.27 },
    { width: 17.91 },
    { width: 7.63 },
    { width: 11.91 },
    { width: 9.36 },
    { width: 11.82 },
    { width: 18.36 },
    { width: 7.5 },
    { width: 7.5 },
    { width: 31.36 },
  ];

  wsInstrumen.getCell('A1').value = 'Tabel 4. Instrumen Penilaian Capaian Pembelajaran';
  wsInstrumen.getCell('A1').font = { name: FONT_CAMBRIA, size: 12, bold: true };
  wsInstrumen.getRow(1).height = 15.75;

  const instrInstructions = [
    'Petunjuk pengisian:',
    'Kolom (1) diisi dengan nomor pertemuan yang melakukan penilaian (sesuaikan dengan Tabel SAP di RPS).',
    'Kolom (2) diisi dengan instrumen penilaian yang dilakukan misal: Tugas 1, Tugas 2, Kuis 1, UTS, UAS, dsb. Instrumen penilaian ini dapat terdiri dari lebih dari satu Sub-CPMK.',
    'Kolom (3) diisi dengan total persentase bobot Sub-CPMK yang dinilai oleh instrumen di kolom (2).',
    'Kolom (4) diisi dengan kategori instrumen (Tugas, Kuis, UTS, UAS, atau Softskill). Silakan memilih drop-down yang ada.',
    'Kolom (5) diisi dengan kode CPMK yang dinilai pada instrumen di kolom (2).',
    'Kolom (6) diisi dengan kode Sub-CPMK yang dinilai pada instrumen di kolom (2).',
    'Kolom (7) hanya diisi jika Sub-CPMK di kolom (6) adalah softskill. Pengisiannya dilakukan dengan cara 1 softskill ditulis di 1 baris. Jika ada lebih dari 1 softskill maka isi di baris selanjutnya.',
    'Kolom (8) diisi dengan kode CPL yang dinilai pada instrumen di kolom (2).',
    'Kolom (9) diisi dengan persentase bobot Sub-CPMK di kolom (6).',
    'Kolom (10) diisi dengan keterangan (boleh dikosongkan).',
    '* Silakan tambah dan hapus baris sesuai dengan kebutuhan.',
  ];
  instrInstructions.forEach((line, idx) => {
    const rNum = 3 + idx;
    const isTop = idx === 0;
    const isBottom = idx === instrInstructions.length - 1;
    const c = wsInstrumen.getCell(rNum, 1);
    c.value = line;
    c.font = {
      name: FONT_CAMBRIA,
      size: 10,
      bold: isTop,
    };
    wsInstrumen.getRow(rNum).height = 15.75;
    for (let col = 1; col <= 10; col++) {
      const boxCell = wsInstrumen.getCell(rNum, col);
      boxCell.border = {
        top: isTop ? THIN_NOTE_BLUE : undefined,
        bottom: isBottom ? THIN_NOTE_BLUE : undefined,
        left: col === 1 ? THIN_NOTE_BLUE : undefined,
        right: col === 10 ? THIN_NOTE_BLUE : undefined,
      };
    }
  });

  // Table header rows 16..18
  wsInstrumen.mergeCells('A16:D16');
  wsInstrumen.mergeCells('E16:I16');
  wsInstrumen.mergeCells('J16:J17');

  wsInstrumen.getCell('A16').value = 'Penilaian';
  wsInstrumen.getCell('E16').value = 'Capaian Pembelajaran yang Dinilai';
  wsInstrumen.getCell('J16').value = 'Keterangan';

  const subHeaders = [
    'Pertemuan\nke-',
    'Instrumen',
    'Bobot\n(%)',
    'Kategori',
    'CPMK',
    'Sub-CPMK',
    'Softskill yang dinilai oleh Sub-CPMK',
    'CPL',
    'Bobot (%)',
  ];
  subHeaders.forEach((h, i) => {
    wsInstrumen.getCell(17, i + 1).value = h;
  });

  for (let col = 1; col <= 10; col++) {
    wsInstrumen.getCell(18, col).value = `(${col})`;
  }

  for (let r = 16; r <= 18; r++) {
    for (let col = 1; col <= 10; col++) {
      const cell = wsInstrumen.getCell(r, col);
      cell.fill = FILL_HEADER_BLUE;
      cell.border = THIN_BORDER;
      cell.font = {
        name: FONT_CAMBRIA,
        size: r === 18 ? 10 : 12,
        bold: true,
      };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    }
  }
  wsInstrumen.getRow(17).height = 30;

  let curRow = 19;
  const firstDataRow = 19;
  const flatInstrRows: {
    group: InstrumentGroup;
    item: InstrumentSubItem;
  }[] = [];

  for (const grp of instrumentGroups) {
    const startRow = curRow;
    const endRow = curRow + grp.items.length - 1;
    const groupSum = round2(grp.items.reduce((s, it) => s + it.bobot, 0));

    const rowFill =
      grp.kategori === 'Kuis'
        ? FILL_KUIS
        : grp.kategori === 'Softskill'
          ? FILL_SOFTSKILL
          : grp.kategori === 'UTS' || grp.kategori === 'UAS'
            ? FILL_EXAM
            : FILL_WHITE;

    grp.items.forEach((item, idx) => {
      const r = wsInstrumen.getRow(curRow);
      if (idx === 0) {
        r.getCell(1).value = grp.pertemuan;
        r.getCell(2).value = grp.nama;
        r.getCell(3).value = {
          formula: startRow === endRow ? `SUM(I${startRow})` : `SUM(I${startRow}:I${endRow})`,
          result: groupSum,
        };
        r.getCell(4).value = grp.kategori;
      }
      r.getCell(5).value = item.cpmk;
      r.getCell(6).value = item.subCpmk;
      r.getCell(7).value = item.softskill || '';
      r.getCell(8).value = item.cpl;
      r.getCell(9).value = item.bobot;
      r.getCell(10).value = item.keterangan || '';

      for (let col = 1; col <= 10; col++) {
        const c = r.getCell(col);
        c.fill = rowFill;
        c.border = THIN_BORDER;
        c.font = { name: FONT_CAMBRIA, size: 12 };
        c.alignment = {
          horizontal: col === 2 || col === 10 ? 'left' : 'center',
          vertical: 'top',
          wrapText: col === 2 || col === 10,
        };
        if (col === 3 || col === 9) {
          c.numFmt = '0.##';
        }
      }

      const hNama = idx === 0 ? estimateWrappedHeight(grp.nama, 17.91, 15.75) : 15.75;
      const hKet = estimateWrappedHeight(item.keterangan || '', 31.36, 15.75);
      r.height = Math.max(15.75, hNama, hKet);

      flatInstrRows.push({ group: grp, item });
      curRow++;
    });
  }

  // Ensure at least one blank template row if empty
  if (curRow === firstDataRow) {
    curRow++;
  }
  const lastDataRow = curRow - 1;

  // Data validations for Kategori (col D) and Softskill (col G)
  const validationEndRow = Math.max(lastDataRow + 20, 92);
  for (let r = firstDataRow; r <= validationEndRow; r++) {
    wsInstrumen.getCell(r, 4).dataValidation = {
      type: 'list',
      allowBlank: true,
      showInputMessage: true,
      prompt: 'Pilih kategori penilaian dari instrumen yang digunakan.',
      formulae: ['"Tugas,Kuis,UTS,UAS,Softskill"'],
    };
    wsInstrumen.getCell(r, 7).dataValidation = {
      type: 'list',
      allowBlank: true,
      showInputMessage: true,
      prompt: 'Diisi jika Sub-CPMK yang digunakan menilai softskill.',
      formulae: ['"Empati,Kepemimpinan,Komunikasi,Kolaborasi,Percaya Diri,Problem Solving"'],
    };
  }

  // Total row on instrumen (centered bold, no gray fill)
  const totalInstrRow = lastDataRow + 1;
  wsInstrumen.mergeCells(totalInstrRow, 1, totalInstrRow, 8);
  const totalLabelCell = wsInstrumen.getCell(totalInstrRow, 1);
  totalLabelCell.value = 'Total Bobot (%)';
  totalLabelCell.font = { name: FONT_CAMBRIA, size: 12, bold: true };
  totalLabelCell.alignment = { horizontal: 'center', vertical: 'middle' };

  const grandTotal = round2(flatInstrRows.reduce((s, x) => s + x.item.bobot, 0));
  const totalValCell = wsInstrumen.getCell(totalInstrRow, 9);
  totalValCell.value = {
    formula: `SUM(I${firstDataRow}:I${lastDataRow})`,
    result: grandTotal,
  };
  totalValCell.font = { name: FONT_CAMBRIA, size: 12, bold: true };
  totalValCell.alignment = { horizontal: 'center', vertical: 'middle' };
  totalValCell.numFmt = '0.##';

  for (let col = 1; col <= 10; col++) {
    wsInstrumen.getCell(totalInstrRow, col).border = THIN_BORDER;
  }
  wsInstrumen.getRow(totalInstrRow).height = 15.75;

  // Color legend (matches exact sample rows)
  const legendStart = totalInstrRow + 3;
  wsInstrumen.getCell(legendStart, 1).value = 'Keterangan warna;';
  wsInstrumen.getCell(legendStart, 1).font = { name: FONT_CAMBRIA, size: 12 };

  const legends: [ExcelJS.Fill, string][] = [
    [FILL_KUIS, 'menandakan baris kuis'],
    [FILL_SOFTSKILL, 'menandakan baris softskill'],
    [FILL_EXAM, 'menandakan baris UTS atau UAS'],
  ];
  legends.forEach(([fill, label], i) => {
    const r = legendStart + 1 + i;
    wsInstrumen.getCell(r, 1).fill = fill;
    wsInstrumen.getCell(r, 2).value = label;
    wsInstrumen.getCell(r, 2).font = { name: FONT_CAMBRIA, size: 12 };
    wsInstrumen.getCell(r, 2).alignment = { horizontal: 'left' };
  });

  // =========================================================================
  // 2. Sheet: template Instrument (exact Calibri/Arial styling, NO blue fill)
  // =========================================================================
  wsTemplate.columns = [
    { width: 10.82 },
    { width: 13 },
    { width: 16 },
    { width: 48.91 },
    { width: 17 },
    { width: 37.09 },
    { width: 15.91 },
    { width: 14.36 },
    { width: 10 },
    { width: 10 },
  ];
  const tplHeaders = [
    'Instrument',
    'Kategori',
    'CPMK',
    'Ket CPMK',
    'Sub CPMK',
    'Ket Sub CPMK',
    'SOFTSKILL',
    'Taksonomi',
    'CPL',
    'Bobot',
  ];
  wsTemplate.getRow(1).height = 15.6;
  tplHeaders.forEach((h, i) => {
    const cell = wsTemplate.getCell(1, i + 1);
    cell.value = h;
    cell.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FF000000' } };
    cell.border = THIN_BORDER;
    cell.alignment = { wrapText: i === 3 || i === 5 };
  });

  const cpmkDescMap = new Map(doc.cpmkList.map((c) => [c.kode.trim().toUpperCase(), c.deskripsi]));
  const subDescMap = new Map(doc.subCpmkList.map((s) => [s.kode.trim().toUpperCase(), s.deskripsi]));

  flatInstrRows.forEach(({ group, item }, idx) => {
    const rowNum = 2 + idx;
    const row = wsTemplate.getRow(rowNum);
    const ketCpmk = cpmkDescMap.get(item.cpmk.trim().toUpperCase()) || '';
    const ketSub = subDescMap.get(item.subCpmk.trim().toUpperCase()) || '';
    row.values = [
      group.nama,
      group.kategori,
      item.cpmk,
      ketCpmk,
      item.subCpmk,
      ketSub,
      item.softskill || '-',
      extractTaksonomi(ketSub),
      item.cpl,
      item.bobot,
    ];
    for (let col = 1; col <= 10; col++) {
      const c = row.getCell(col);
      c.font =
        col === 7
          ? { name: 'Calibri', size: 12, color: { argb: 'FF000000' } }
          : { name: 'Arial', size: 12 };
      c.border = THIN_BORDER;
      c.alignment = {
        horizontal: col === 7 ? 'center' : undefined,
        vertical: 'middle',
        wrapText: col === 4 || col === 6,
      };
    }
    const hCpmk = estimateWrappedHeight(ketCpmk, 48.91, 15.75);
    const hSub = estimateWrappedHeight(ketSub, 37.09, 15.75);
    row.height = Math.max(45, hCpmk, hSub);
  });

  // =========================================================================
  // 3. Sheet: summary
  // =========================================================================
  wsSummary.columns = [
    { width: 14.36 },
    { width: 12.27 },
    { width: 2 },
    { width: 37.36 },
    { width: 10.63 },
    { width: 19.63 },
    { width: 11.09 },
    { width: 11.09 },
    { width: 11.09 },
  ];

  const logoBuf = loadInstitutionLogo();
  if (logoBuf) {
    const imgId = wb.addImage({
      buffer: logoBuf as unknown as ExcelJS.Buffer,
      extension: 'png',
    });
    wsSummary.addImage(imgId, {
      tl: { col: 0.42, row: 0.08 },
      ext: { width: 95, height: 59 },
    });
  }

  wsSummary.getCell('C1').value = doc.institusi.nama || 'Universitas Multi Data Palembang';
  wsSummary.getCell('C1').font = { name: FONT_CAMBRIA, size: 14, bold: true };
  wsSummary.getCell('C1').alignment = { horizontal: 'left' };

  wsSummary.getCell('C2').value = doc.institusi.alamat || '';
  wsSummary.getCell('C2').font = { name: FONT_CAMBRIA, size: 12 };
  wsSummary.getCell('C2').alignment = { horizontal: 'left' };

  wsSummary.getCell('C3').value = `Telp. ${doc.institusi.telepon || '-'} | website: ${doc.institusi.website || '-'}`;
  wsSummary.getCell('C3').font = { name: FONT_CAMBRIA, size: 12 };
  wsSummary.getCell('C3').alignment = { horizontal: 'left' };

  wsSummary.mergeCells('A4:B4');
  wsSummary.mergeCells('C4:F4');
  wsSummary.mergeCells('A5:B5');
  wsSummary.mergeCells('A6:B6');

  wsSummary.getCell('A4').value = 'NAMA DOKUMEN';
  wsSummary.getCell('A4').font = { name: FONT_CAMBRIA, size: 12, bold: true };
  wsSummary.getCell('A4').alignment = { horizontal: 'center', vertical: 'middle' };

  wsSummary.getCell('C4').value = 'Penilaian dan Evaluasi Ketercapaian CPL Mahasiswa';
  wsSummary.getCell('C4').font = { name: FONT_CAMBRIA, size: 16, bold: true };
  wsSummary.getCell('C4').alignment = { horizontal: 'center', vertical: 'middle' };

  wsSummary.getCell('A5').value = 'KODE DOKUMEN';
  wsSummary.getCell('A5').font = { name: FONT_CAMBRIA, size: 12, bold: true };
  wsSummary.getCell('A5').alignment = { horizontal: 'center', vertical: 'middle' };

  wsSummary.getCell('C5').value = `Tanggal Berlaku : ${doc.dokumen.tanggalBerlaku || '-'}`;
  wsSummary.getCell('C5').font = { name: FONT_CAMBRIA, size: 12 };
  wsSummary.getCell('C5').alignment = { horizontal: 'left' };
  wsSummary.getCell('F5').value = `Revisi : ${doc.dokumen.revisi || '0'}`;
  wsSummary.getCell('F5').font = { name: FONT_CAMBRIA, size: 12 };
  wsSummary.getCell('F5').alignment = { horizontal: 'left' };

  wsSummary.getCell('A6').value = 'FM-UMDP-KUR-02.04';
  wsSummary.getCell('A6').font = { name: FONT_CAMBRIA, size: 12, bold: true };
  wsSummary.getCell('A6').alignment = { horizontal: 'center', vertical: 'middle' };

  wsSummary.getCell('C6').value = `Tanggal Revisi : ${doc.dokumen.tanggalRevisi || '-'}`;
  wsSummary.getCell('C6').font = { name: FONT_CAMBRIA, size: 12 };
  wsSummary.getCell('C6').alignment = { horizontal: 'left' };
  wsSummary.getCell('F6').value = 'Halaman : 1';
  wsSummary.getCell('F6').font = { name: FONT_CAMBRIA, size: 12 };
  wsSummary.getCell('F6').alignment = { horizontal: 'left' };

  for (let r = 1; r <= 6; r++) {
    wsSummary.getRow(r).height = r === 4 ? 22 : 15.75;
    for (let col = 1; col <= 6; col++) {
      wsSummary.getCell(r, col).border = {
        top: r === 1 || r >= 3 ? THIN_BLACK : undefined,
        bottom: r >= 3 || r === 1 || r === 2 ? (r <= 2 && col <= 2 ? undefined : THIN_BLACK) : undefined,
        left: col === 1 || col === 3 || (r >= 5 && col === 6) ? THIN_BLACK : undefined,
        right: col === 2 || col === 6 ? THIN_BLACK : undefined,
      };
    }
  }
  // Refine Kop inner borders: R1-R3 col 3-6 share horizontal dividers, A1:B3 is single box
  for (let r = 1; r <= 3; r++) {
    wsSummary.getCell(r, 1).border = {
      left: THIN_BLACK,
      top: r === 1 ? THIN_BLACK : undefined,
      bottom: r === 3 ? THIN_BLACK : undefined,
    };
    wsSummary.getCell(r, 2).border = {
      right: THIN_BLACK,
      top: r === 1 ? THIN_BLACK : undefined,
      bottom: r === 3 ? THIN_BLACK : undefined,
    };
  }

  const identityRows: [string, string][] = [
    ['Jenis Mata Kuliah', doc.identitas.jenis],
    ['Program Studi', doc.identitas.programStudi],
    ['Fakultas', doc.identitas.fakultas],
    ['Nama Mata Kuliah', doc.identitas.namaMataKuliah],
    ['Kode Mata Kuliah', doc.identitas.kodeMataKuliah],
    ['Bobot Mata Kuliah (sks)', doc.identitas.bobotMataKuliah],
    ['Mata Kuliah Prasyarat', doc.identitas.mataKuliahPrasyarat],
    ['Semester', doc.identitas.semester],
    ['Sifat Pengambilan', doc.identitas.sifatPengambilan],
    ['Ketersediaan', doc.identitas.ketersediaan],
    ['Pendekatan Pembelajaran', doc.identitas.pendekatanPembelajaran],
  ];

  identityRows.forEach(([label, value], i) => {
    const r = 8 + i;
    const textVal = value || '-';
    wsSummary.getCell(r, 1).value = label;
    wsSummary.getCell(r, 1).font = { name: FONT_CAMBRIA, size: 12 };
    wsSummary.getCell(r, 1).alignment = { vertical: 'top' };
    wsSummary.getCell(r, 1).border = { left: THIN_BLACK, top: THIN_BLACK, bottom: THIN_BLACK };

    wsSummary.getCell(r, 2).border = { right: THIN_BLACK, top: THIN_BLACK, bottom: THIN_BLACK };

    wsSummary.getCell(r, 3).value = ':';
    wsSummary.getCell(r, 3).font = { name: FONT_CAMBRIA, size: 12 };
    wsSummary.getCell(r, 3).alignment = { vertical: 'top' };
    wsSummary.getCell(r, 3).border = { left: THIN_BLACK, top: THIN_BLACK, bottom: THIN_BLACK };

    wsSummary.getCell(r, 4).value = textVal;
    wsSummary.getCell(r, 4).font = { name: FONT_CAMBRIA, size: 12 };
    wsSummary.getCell(r, 4).alignment = { horizontal: 'left', vertical: 'top', wrapText: true };
    wsSummary.getCell(r, 4).border = { right: THIN_BLACK, top: THIN_BLACK, bottom: THIN_BLACK };

    wsSummary.getRow(r).height = estimateWrappedHeight(textVal, 37.36, 15.75);
  });

  // Row 20: Kode Sub-CPMK untuk softskill
  const detectedSoftSub =
    doc.rencanaTugas.flatMap((rt) => rt.pemetaanSoftSkill)[0]?.subCpmk ||
    doc.subCpmkList.find((s) => s.cplKode.toUpperCase().startsWith('SK'))?.kode ||
    'Sub-CPMK-1';
  wsSummary.getRow(20).height = 15.75;
  wsSummary.getCell('A20').value = 'Kode Sub-CPMK untuk softskill';
  wsSummary.getCell('A20').font = { name: FONT_CAMBRIA, size: 12 };
  wsSummary.getCell('A20').border = { left: THIN_BLACK, top: THIN_BLACK, bottom: THIN_BLACK };
  wsSummary.getCell('B20').border = { right: THIN_BLACK, top: THIN_BLACK, bottom: THIN_BLACK };
  wsSummary.getCell('C20').value = ':';
  wsSummary.getCell('C20').font = { name: FONT_CAMBRIA, size: 12 };
  wsSummary.getCell('C20').border = { left: THIN_BLACK, top: THIN_BLACK, bottom: THIN_BLACK };
  wsSummary.getCell('D20').value = detectedSoftSub;
  wsSummary.getCell('D20').font = { name: FONT_CAMBRIA, size: 12 };
  wsSummary.getCell('D20').border = { right: THIN_BLACK, top: THIN_BLACK, bottom: THIN_BLACK };

  wsSummary.mergeCells('E20:H20');
  wsSummary.getCell('E20').value = {
    formula: 'IF(D20="","-->Mohon mengisi kode Sub-CPMK untuk softskill","")',
    result: '',
  };
  wsSummary.getCell('E20').font = { name: FONT_CAMBRIA, size: 11, color: { argb: 'FFFF0000' } };
  wsSummary.getCell('E20').alignment = { vertical: 'top' };

  // Rows 22..26: Hyperlink shortcuts (14pt bold heading + 12pt underlined blue links + 10pt note)
  wsSummary.getRow(22).height = 18;
  wsSummary.getCell('A22').value = 'Mohon mengisi tabel berikut';
  wsSummary.getCell('A22').font = { name: FONT_CAMBRIA, size: 14, bold: true };

  wsSummary.mergeCells('A23:D23');
  wsSummary.getCell('A23').value = {
    text: '1. Tabel instrumen penilaian capaian pembelajaran',
    hyperlink: '#instrumen!A1',
  };
  wsSummary.getCell('A23').font = {
    name: FONT_CAMBRIA,
    size: 12,
    color: { argb: 'FF0563C1' },
    underline: true,
  };

  wsSummary.mergeCells('A24:D24');
  wsSummary.getCell('A24').value = {
    text: '2. Tabel bobot penilaian masing-masing Sub-CPMK',
    hyperlink: "#'bobot sub-CPMK'!A1",
  };
  wsSummary.getCell('A24').font = {
    name: FONT_CAMBRIA,
    size: 12,
    color: { argb: 'FF0563C1' },
    underline: true,
  };

  wsSummary.getRow(25).height = 6.75;
  wsSummary.mergeCells('A26:D26');
  wsSummary.getCell('A26').value = 'Keterangan:\nSilakan mengklik tautan untuk mengisi tabel di atas';
  wsSummary.getCell('A26').font = { name: FONT_CAMBRIA, size: 10 };
  wsSummary.getCell('A26').alignment = { wrapText: true, vertical: 'top' };
  wsSummary.getRow(26).height = 28.5;

  // Rows 28..31: Rekapitulasi header
  wsSummary.getRow(28).height = 18;
  wsSummary.getCell('A28').value = 'Tabel Rekapitulasi Penilaian';
  wsSummary.getCell('A28').font = { name: FONT_CAMBRIA, size: 14, bold: true };
  wsSummary.getCell('A29').value =
    'Tabel rekapitulasi penilaian ini terdiri dari tiga tabel yang nilai bobotnya terisi secara otomatis.';
  wsSummary.getCell('A29').font = { name: FONT_CAMBRIA, size: 12 };
  wsSummary.mergeCells('A31:D31');
  wsSummary.getCell('A31').value = {
    richText: [
      {
        font: { name: FONT_CAMBRIA, size: 10 },
        text: 'Keterangan pengisian:\n- Tabel 1, Tabel 2, dan Tabel 3 ada di worksheet summary.\n- Tabel 1 dan Tabel 2 tidak perlu diubah.\n- Tabel 3, ',
      },
      {
        font: { name: FONT_CAMBRIA, size: 10, bold: true, color: { argb: 'FF0070C0' } },
        text: 'mohon mengisi kode CPL',
      },
      {
        font: { name: FONT_CAMBRIA, size: 10 },
        text: ' yang dibebankan pada mata kuliah.\n- Warna merah yang muncul menandakan bobot belum sesuai dengan ketentuan.',
      },
    ],
  };
  wsSummary.getCell('A31').alignment = { wrapText: true, vertical: 'top' };
  wsSummary.getRow(31).height = 66.75;

  // Tabel 1. Kategori Penilaian (Rows 33..43)
  wsSummary.getCell('A33').value = 'Tabel 1. Kategori Penilaian';
  wsSummary.getCell('A33').font = { name: FONT_CAMBRIA, size: 12, bold: true };
  wsSummary.getCell('A34').value = 'Kategori';
  wsSummary.getCell('B34').value = 'Bobot (%)';
  for (const col of [1, 2]) {
    const c = wsSummary.getCell(34, col);
    c.fill = FILL_HEADER_BLUE;
    c.font = { name: FONT_CAMBRIA, size: 12, bold: true };
    c.border = THIN_BORDER;
    c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: col === 2 };
  }
  wsSummary.getRow(34).height = 15.75;

  const computeCategorySum = (cat: InstrumenKategori) =>
    round2(
      flatInstrRows.filter((x) => x.group.kategori === cat).reduce((s, x) => s + x.item.bobot, 0),
    );

  const setGroupHeadingRow = (rowNum: number, title: string) => {
    wsSummary.getCell(rowNum, 1).value = title;
    wsSummary.getCell(rowNum, 1).font = { name: FONT_CAMBRIA, size: 12, bold: true };
    wsSummary.getCell(rowNum, 1).border = { left: THIN_BLACK, top: THIN_BLACK, bottom: THIN_BLACK };
    wsSummary.getCell(rowNum, 2).border = { right: THIN_BLACK, top: THIN_BLACK, bottom: THIN_BLACK };
  };

  setGroupHeadingRow(35, 'Penilaian Formatif');

  const setCatRow = (rowNum: number, cat: InstrumenKategori, target: number) => {
    const actual = computeCategorySum(cat);
    const aCell = wsSummary.getCell(rowNum, 1);
    const bCell = wsSummary.getCell(rowNum, 2);
    const cCell = wsSummary.getCell(rowNum, 3);
    const dCell = wsSummary.getCell(rowNum, 4);

    aCell.value = cat;
    aCell.font = { name: FONT_CAMBRIA, size: 12 };
    aCell.border = THIN_BORDER;
    aCell.alignment = { horizontal: 'left' };

    bCell.value = {
      formula: `SUMIF(instrumen!D:D,summary!A${rowNum},instrumen!C:C)`,
      result: actual,
    };
    bCell.font = { name: FONT_CAMBRIA, size: 12 };
    bCell.border = THIN_BORDER;
    bCell.alignment = { horizontal: 'center' };

    const ok = round2(actual) === round2(target);
    cCell.fill = ok ? FILL_STATUS_OK : FILL_STATUS_ERR;

    const warn = !ok ? `Bobot kategori ${cat.toLowerCase()} perlu diperbaiki` : '';
    dCell.value = {
      formula: `IF(ROUND(B${rowNum},2)<>${target},"Bobot kategori ${cat.toLowerCase()} perlu diperbaiki","")`,
      result: warn,
    };
    dCell.font = { name: FONT_CAMBRIA, size: 12, color: { argb: 'FFC00000' } };
    dCell.alignment = { horizontal: 'left', vertical: 'top' };
  };

  setCatRow(36, 'Tugas', targets.Tugas);
  setGroupHeadingRow(37, 'Penilaian Sumatif');
  setCatRow(38, 'Kuis', targets.Kuis);
  setCatRow(39, 'UTS', targets.UTS);
  setCatRow(40, 'UAS', targets.UAS);
  setGroupHeadingRow(41, 'Penilaian Soft Skill');
  setCatRow(42, 'Softskill', targets.Softskill);

  wsSummary.getCell('A43').value = 'Total';
  wsSummary.getCell('A43').font = { name: FONT_CAMBRIA, size: 12, bold: true };
  wsSummary.getCell('A43').border = THIN_BORDER;
  wsSummary.getCell('A43').alignment = { horizontal: 'left' };
  wsSummary.getCell('B43').value = { formula: 'SUM(B36:B42)', result: grandTotal };
  wsSummary.getCell('B43').font = { name: FONT_CAMBRIA, size: 12, bold: true };
  wsSummary.getCell('B43').border = THIN_BORDER;
  wsSummary.getCell('B43').alignment = { horizontal: 'center' };

  // Tabel 2. Soft Skill Kecirian MDP (Rows 45..53)
  wsSummary.getCell('A45').value = 'Tabel 2. Soft Skill Kecirian MDP';
  wsSummary.getCell('A45').font = { name: FONT_CAMBRIA, size: 12, bold: true };
  wsSummary.getCell('A46').value = 'Nama';
  wsSummary.getCell('B46').value = 'Bobot (%)';
  for (const col of [1, 2]) {
    const c = wsSummary.getCell(46, col);
    c.fill = FILL_HEADER_BLUE;
    c.font = { name: FONT_CAMBRIA, size: 12, bold: true };
    c.border = THIN_BORDER;
    c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: col === 2 };
  }

  let softTotal = 0;
  SOFT_SKILL_LABELS.forEach((aspect, i) => {
    const r = 47 + i;
    const sumAspect = round2(
      flatInstrRows
        .filter((x) => x.item.softskill.toLowerCase() === aspect.toLowerCase())
        .reduce((s, x) => s + x.item.bobot, 0),
    );
    softTotal = round2(softTotal + sumAspect);

    wsSummary.getCell(r, 1).value = aspect;
    wsSummary.getCell(r, 1).font = { name: FONT_CAMBRIA, size: 12 };
    wsSummary.getCell(r, 1).border = THIN_BORDER;
    wsSummary.getCell(r, 1).alignment = { horizontal: 'left' };

    wsSummary.getCell(r, 2).value = {
      formula: `SUMIF(instrumen!G:G,summary!A${r},instrumen!I:I)`,
      result: sumAspect,
    };
    wsSummary.getCell(r, 2).font = { name: FONT_CAMBRIA, size: 12 };
    wsSummary.getCell(r, 2).border = THIN_BORDER;
    wsSummary.getCell(r, 2).alignment = { horizontal: 'center' };
    wsSummary.getCell(r, 2).numFmt = '0.00;-0;-';
  });

  wsSummary.getCell('A53').value = 'Total';
  wsSummary.getCell('A53').font = { name: FONT_CAMBRIA, size: 12, bold: true };
  wsSummary.getCell('A53').border = THIN_BORDER;
  wsSummary.getCell('A53').alignment = { horizontal: 'center' };
  wsSummary.getCell('B53').value = { formula: 'SUM(B47:B52)', result: softTotal };
  wsSummary.getCell('B53').font = { name: FONT_CAMBRIA, size: 12, bold: true };
  wsSummary.getCell('B53').border = THIN_BORDER;
  wsSummary.getCell('B53').alignment = { horizontal: 'center' };
  wsSummary.getCell('B53').numFmt = '0.00;-0;-';

  const softOk = round2(softTotal) === round2(targets.Softskill);
  wsSummary.getCell('C53').fill = softOk ? FILL_STATUS_OK : FILL_STATUS_ERR;
  wsSummary.getCell('D53').value = {
    formula: `IF(ROUND(B53,2)<>${targets.Softskill},"Bobot penilaian softskill perlu diperbaiki","")`,
    result: !softOk ? 'Bobot penilaian softskill perlu diperbaiki' : '',
  };
  wsSummary.getCell('D53').font = { name: FONT_CAMBRIA, size: 12, color: { argb: 'FFC00000' } };
  wsSummary.getCell('D53').alignment = { horizontal: 'left', vertical: 'top' };

  // Tabel 3. Ketercapaian CPL (Rows 55..74+)
  wsSummary.getCell('A55').value = 'Tabel 3. Ketercapaian CPL';
  wsSummary.getCell('A55').font = { name: FONT_CAMBRIA, size: 12, bold: true };
  wsSummary.mergeCells('A56:D56');
  wsSummary.getCell('A56').value =
    'Keterangan pengisian:\n- Satu baris diisi dengan satu kode CPL yang dibebankan di mata kuliah.\n- Baris sisa dibiarkan, tidak perlu dihapus.\n- Bobot akan terisi otomatis.';
  wsSummary.getCell('A56').font = { name: FONT_CAMBRIA, size: 10 };
  wsSummary.getCell('A56').alignment = { wrapText: true, vertical: 'top' };
  wsSummary.getRow(56).height = 54;
  wsSummary.getRow(57).height = 6.75;

  wsSummary.getCell('A58').value = 'CPL';
  wsSummary.getCell('B58').value = 'Bobot (%)';
  for (const col of [1, 2]) {
    const c = wsSummary.getCell(58, col);
    c.fill = FILL_HEADER_BLUE;
    c.font = { name: FONT_CAMBRIA, size: 12, bold: true };
    c.border = THIN_BORDER;
    c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: col === 2 };
  }

  const cplSlotCount = Math.max(15, doc.cplList.length);
  const cplStartRow = 59;
  let cplTotalSum = 0;

  for (let i = 0; i < cplSlotCount; i++) {
    const r = cplStartRow + i;
    const cpl = doc.cplList[i];
    const cplKode = cpl?.kode || '';
    const sumCpl = cplKode
      ? round2(
          flatInstrRows
            .filter((x) => x.item.cpl.trim().toUpperCase() === cplKode.trim().toUpperCase())
            .reduce((s, x) => s + x.item.bobot, 0),
        )
      : 0;
    cplTotalSum = round2(cplTotalSum + sumCpl);

    wsSummary.getCell(r, 1).value = cplKode || null;
    wsSummary.getCell(r, 1).font = { name: FONT_CAMBRIA, size: 12 };
    wsSummary.getCell(r, 1).border = THIN_BORDER;
    wsSummary.getCell(r, 1).alignment = { horizontal: 'center' };

    wsSummary.getCell(r, 2).value = {
      formula: `SUMIF(instrumen!H:H,summary!A${r},instrumen!I:I)`,
      result: sumCpl,
    };
    wsSummary.getCell(r, 2).font = { name: FONT_CAMBRIA, size: 12 };
    wsSummary.getCell(r, 2).border = THIN_BORDER;
    wsSummary.getCell(r, 2).alignment = { horizontal: 'center' };
    wsSummary.getCell(r, 2).numFmt = '0.00;-0;-';
  }

  const cplEndRow = cplStartRow + cplSlotCount - 1;
  const cplTotalRow = cplEndRow + 1;
  wsSummary.getCell(cplTotalRow, 1).value = 'Total';
  wsSummary.getCell(cplTotalRow, 1).font = { name: FONT_CAMBRIA, size: 12, bold: true };
  wsSummary.getCell(cplTotalRow, 1).border = THIN_BORDER;
  wsSummary.getCell(cplTotalRow, 1).alignment = { horizontal: 'center' };

  wsSummary.getCell(cplTotalRow, 2).value = {
    formula: `SUM(B${cplStartRow}:B${cplEndRow})`,
    result: cplTotalSum,
  };
  wsSummary.getCell(cplTotalRow, 2).font = { name: FONT_CAMBRIA, size: 12, bold: true };
  wsSummary.getCell(cplTotalRow, 2).border = THIN_BORDER;
  wsSummary.getCell(cplTotalRow, 2).alignment = { horizontal: 'center' };
  wsSummary.getCell(cplTotalRow, 2).numFmt = '0.00';

  const cplOk = round2(cplTotalSum) === 100;
  wsSummary.getCell(cplTotalRow, 3).fill = cplOk ? FILL_STATUS_OK : FILL_STATUS_ERR;
  wsSummary.getCell(cplTotalRow, 4).value = {
    formula: `IF(ROUND(B${cplTotalRow},2)<>100,"Bobot penilaian CPL perlu diperbaiki","")`,
    result: !cplOk ? 'Bobot penilaian CPL perlu diperbaiki' : '',
  };
  wsSummary.getCell(cplTotalRow, 4).font = { name: FONT_CAMBRIA, size: 12, color: { argb: 'FFC00000' } };
  wsSummary.getCell(cplTotalRow, 4).alignment = { horizontal: 'left', vertical: 'top' };

  // Dynamic Conditional Formatting matching sample workbook
  const addStatusCf = (ref: string, formula: string, okColor = true) => {
    wsSummary.addConditionalFormatting({
      ref,
      rules: [
        {
          type: 'expression',
          priority: 1,
          formulae: [formula],
          style: okColor
            ? {
                fill: {
                  type: 'pattern',
                  pattern: 'solid',
                  fgColor: { argb: 'FF00B050' },
                  bgColor: { argb: 'FF00B050' },
                },
              }
            : {
                fill: {
                  type: 'pattern',
                  pattern: 'solid',
                  fgColor: { argb: 'FFFF0000' },
                  bgColor: { argb: 'FFFF0000' },
                },
              },
        },
      ],
    });
  };
  addStatusCf('C36', `ROUND($B$36,2)=${targets.Tugas}`, true);
  addStatusCf('C36', `ROUND($B$36,2)<>${targets.Tugas}`, false);
  addStatusCf('C38', `ROUND($B$38,2)=${targets.Kuis}`, true);
  addStatusCf('C38', `ROUND($B$38,2)<>${targets.Kuis}`, false);
  addStatusCf('C39', `ROUND($B$39,2)=${targets.UTS}`, true);
  addStatusCf('C39', `ROUND($B$39,2)<>${targets.UTS}`, false);
  addStatusCf('C40', `ROUND($B$40,2)=${targets.UAS}`, true);
  addStatusCf('C40', `ROUND($B$40,2)<>${targets.UAS}`, false);
  addStatusCf('C42', `ROUND($B$42,2)=${targets.Softskill}`, true);
  addStatusCf('C42', `ROUND($B$42,2)<>${targets.Softskill}`, false);
  addStatusCf('C53', `ROUND($B$53,2)=${targets.Softskill}`, true);
  addStatusCf('C53', `ROUND($B$53,2)<>${targets.Softskill}`, false);
  addStatusCf(`C${cplTotalRow}`, `ROUND($B$${cplTotalRow},2)=100`, true);
  addStatusCf(`C${cplTotalRow}`, `ROUND($B$${cplTotalRow},2)<>100`, false);

  // =========================================================================
  // 4. Sheet: bobot sub-CPMK (Tabel 5)
  // =========================================================================
  wsBobotSub.columns = [{ width: 18.73 }, { width: 14 }, { width: 14 }, { width: 43.36 }];
  wsBobotSub.getCell('A1').value = 'Tabel 5. Bobot Penilaian Masing-Masing Sub-CPMK';
  wsBobotSub.getCell('A1').font = { name: FONT_CAMBRIA, size: 12, bold: true };
  wsBobotSub.getRow(1).height = 15.75;

  const bobotNotes = [
    'Petunjuk pengisian:',
    'Jumlah baris Tabel 5 disesuaikan dengan kebutuhan (silakan tambah atau hapus baris).',
    'Bobot masing-masing Sub-CPMK menjadi dasar bobot penilaian di kolom ke-8 Tabel SAP yang ada di dokumen RPS.',
  ];
  bobotNotes.forEach((line, idx) => {
    const rNum = 3 + idx;
    const isTop = idx === 0;
    const isBottom = idx === bobotNotes.length - 1;
    const c = wsBobotSub.getCell(rNum, 1);
    c.value = line;
    c.font = { name: FONT_CAMBRIA, size: 10, bold: isTop };
    wsBobotSub.getRow(rNum).height = 15.75;
    for (let col = 1; col <= 4; col++) {
      wsBobotSub.getCell(rNum, col).border = {
        top: isTop ? THIN_NOTE_BLUE : undefined,
        bottom: isBottom ? THIN_NOTE_BLUE : undefined,
        left: col === 1 ? THIN_NOTE_BLUE : undefined,
        right: col === 4 ? THIN_NOTE_BLUE : undefined,
      };
    }
  });

  wsBobotSub.getRow(7).height = 36.75;
  ['Pertemuan', 'Sub-CPMK', 'Bobot \nSub-CPMK'].forEach((h, i) => {
    const c = wsBobotSub.getCell(7, i + 1);
    c.value = h;
    c.fill = FILL_HEADER_BLUE;
    c.font = { name: FONT_CAMBRIA, size: 12, bold: true };
    c.border = THIN_BORDER;
    c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: i === 2 };
  });

  // Per-meeting Sub-CPMK breakdown (exact sample style: Pertemuan spans without bottom border within same meeting)
  let subRow = 8;
  for (const grp of instrumentGroups) {
    const bySub = new Map<string, number>();
    for (const item of grp.items) {
      bySub.set(item.subCpmk, round2((bySub.get(item.subCpmk) ?? 0) + item.bobot));
    }
    const entries = Array.from(bySub.entries());
    entries.forEach(([subCode, bobot], idx) => {
      const r = wsBobotSub.getRow(subRow);
      r.height = 15.75;
      r.getCell(1).value = idx === 0 ? grp.pertemuan : null;
      r.getCell(2).value = subCode;
      r.getCell(3).value = bobot;

      r.getCell(1).font = { name: FONT_CAMBRIA, size: 12 };
      r.getCell(1).alignment = { horizontal: 'center' };
      r.getCell(1).border = {
        left: THIN_BLACK,
        right: THIN_BLACK,
        top: idx === 0 ? THIN_BLACK : undefined,
        bottom: idx === entries.length - 1 ? THIN_BLACK : undefined,
      };

      for (const col of [2, 3]) {
        const c = r.getCell(col);
        c.font = { name: FONT_CAMBRIA, size: 12 };
        c.border = THIN_BORDER;
        c.alignment = { horizontal: 'center' };
      }
      r.getCell(3).numFmt = '0.00';
      subRow++;
    });
  }

  // Rekapitulasi per Sub-CPMK directly below (live SUMIF formulas referencing sheet `instrumen`, matching sample R46..R51)
  const rekapStartRow = subRow;
  let rekapCur = rekapStartRow;
  let rekapSum = 0;

  for (const sub of doc.subCpmkList) {
    const actualSubSum = round2(
      flatInstrRows
        .filter((x) => x.item.subCpmk.trim().toUpperCase() === sub.kode.trim().toUpperCase())
        .reduce((s, x) => s + x.item.bobot, 0),
    );
    rekapSum = round2(rekapSum + actualSubSum);

    const r = wsBobotSub.getRow(rekapCur);
    r.height = 15.75;
    r.getCell(1).value = null;
    r.getCell(2).value = sub.kode;
    r.getCell(3).value = {
      formula: `SUMIF(instrumen!$F$${firstDataRow}:$F$${lastDataRow},'bobot sub-CPMK'!B${rekapCur},instrumen!$I$${firstDataRow}:$I$${lastDataRow})`,
      result: actualSubSum,
    };

    for (let col = 1; col <= 3; col++) {
      const c = r.getCell(col);
      c.font = { name: FONT_CAMBRIA, size: 12 };
      c.border = THIN_BORDER;
      c.alignment = { horizontal: 'center' };
    }
    r.getCell(3).numFmt = '0.00';
    rekapCur++;
  }

  const rekapEndRow = Math.max(rekapStartRow, rekapCur - 1);
  wsBobotSub.getRow(rekapCur).height = 15.75;
  wsBobotSub.getCell(rekapCur, 1).border = { left: THIN_BLACK, top: THIN_BLACK, bottom: THIN_BLACK };
  wsBobotSub.getCell(rekapCur, 2).value = 'Total';
  wsBobotSub.getCell(rekapCur, 2).font = { name: FONT_CAMBRIA, size: 12, bold: true };
  wsBobotSub.getCell(rekapCur, 2).border = { right: THIN_BLACK, top: THIN_BLACK, bottom: THIN_BLACK };
  wsBobotSub.getCell(rekapCur, 2).alignment = { horizontal: 'right' };

  wsBobotSub.getCell(rekapCur, 3).value = {
    formula: `SUM(C${rekapStartRow}:C${rekapEndRow})`,
    result: rekapSum,
  };
  wsBobotSub.getCell(rekapCur, 3).font = { name: FONT_CAMBRIA, size: 12, bold: true };
  wsBobotSub.getCell(rekapCur, 3).border = THIN_BORDER;
  wsBobotSub.getCell(rekapCur, 3).alignment = { horizontal: 'center' };
  wsBobotSub.getCell(rekapCur, 3).numFmt = '0.00';

  // =========================================================================
  // 5. Sheet: Riwayat Revisi (NO header fill, Cambria 12, matches sample)
  // =========================================================================
  wsRiwayat.columns = [{ width: 11 }, { width: 17.63 }, { width: 65.09 }];
  wsRiwayat.mergeCells('A1:C1');
  wsRiwayat.mergeCells('A2:C2');
  wsRiwayat.getCell('A1').value = 'LAMPIRAN';
  wsRiwayat.getCell('A1').font = { name: FONT_CAMBRIA, size: 12, bold: true };
  wsRiwayat.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };

  wsRiwayat.getCell('A2').value = 'Riwayat Perubahan Dokumen/ Rekaman *Diisi Oleh BPM';
  wsRiwayat.getCell('A2').font = { name: FONT_CAMBRIA, size: 12, bold: true };
  wsRiwayat.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };

  ['Revisi Ke-', 'Tanggal Revisi', 'Uraian Revisi'].forEach((h, i) => {
    const c = wsRiwayat.getCell(4, i + 1);
    c.value = h;
    c.font = { name: FONT_CAMBRIA, size: 12, bold: true };
    c.border = THIN_BORDER;
    c.alignment = { horizontal: 'center', vertical: 'top', wrapText: true };
  });

  const revList =
    doc.riwayatRevisi.length > 0
      ? doc.riwayatRevisi
      : [{ id: 'rev-0', revisiKe: '0', tanggalRevisi: '-', uraianRevisi: 'Terbitan Pertama' }];

  const totalRevRows = Math.max(6, revList.length);
  for (let i = 0; i < totalRevRows; i++) {
    const rev = revList[i];
    const r = wsRiwayat.getRow(5 + i);
    if (rev) {
      r.values = [rev.revisiKe, rev.tanggalRevisi, rev.uraianRevisi];
    }
    for (let col = 1; col <= 3; col++) {
      const c = r.getCell(col);
      c.font = { name: FONT_CAMBRIA, size: 12 };
      c.border = THIN_BORDER;
      c.alignment = {
        horizontal: col === 3 ? 'left' : 'center',
        vertical: 'top',
        wrapText: true,
      };
    }
  }

  // =========================================================================
  // 6 & 7. Hidden Master Sheets: Master CPL & Master CPMK
  // =========================================================================
  wsMasterCpl.columns = [{ width: 16 }, { width: 64 }];
  doc.cplList.forEach((c, i) => {
    const c1 = wsMasterCpl.getCell(i + 1, 1);
    const c2 = wsMasterCpl.getCell(i + 1, 2);
    c1.value = c.kode;
    c1.font = { name: 'Tahoma', size: 12 };
    c1.border = THIN_BORDER;
    c1.alignment = { horizontal: 'center' };
    c2.value = c.deskripsi;
    c2.font = { name: 'Tahoma', size: 12 };
  });

  wsMasterCpmk.columns = [{ width: 18 }, { width: 74 }];
  doc.cpmkList.forEach((c, i) => {
    const c1 = wsMasterCpmk.getCell(i + 1, 1);
    const c2 = wsMasterCpmk.getCell(i + 1, 2);
    c1.value = c.kode;
    c1.font = { name: 'Calibri', size: 11 };
    c2.value = c.deskripsi;
    c2.font = { name: 'Calibri', size: 11 };
  });

  const out = await wb.xlsx.writeBuffer();
  return Buffer.from(out);
}
