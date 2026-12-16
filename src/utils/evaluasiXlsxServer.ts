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

const FILL_TUGAS: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFFFFFFF' },
};

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FF000000' } },
  left: { style: 'thin', color: { argb: 'FF000000' } },
  bottom: { style: 'thin', color: { argb: 'FF000000' } },
  right: { style: 'thin', color: { argb: 'FF000000' } },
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

export async function buildEvaluasiKetercapaianXlsxBuffer(doc: RpsDocument): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = doc.dosenPengampu.koordinator || 'RPSKu';
  wb.created = new Date();
  wb.modified = new Date();

  const targets = resolveCategoryTargets(doc);
  const instrumentGroups = buildInstrumentGroups(doc);

  // Create sheets in the exact order of sample-evaluasi-ketercapaian-rps.xlsx
  const wsTemplate = wb.addWorksheet('template Instrument');
  const wsSummary = wb.addWorksheet('summary');
  const wsInstrumen = wb.addWorksheet('instrumen');
  const wsBobotSub = wb.addWorksheet('bobot sub-CPMK');
  const wsRiwayat = wb.addWorksheet('Riwayat Revisi');
  const wsMasterCpl = wb.addWorksheet('Master CPL', { state: 'hidden' });
  const wsMasterCpmk = wb.addWorksheet('Master CPMK', { state: 'hidden' });

  // Active tab on open: summary
  wb.views = [
    {
      x: 0,
      y: 0,
      width: 20000,
      height: 12000,
      firstSheet: 1,
      activeTab: 1,
      visibility: 'visible',
    },
  ];

  // =========================================================================
  // 1. Sheet: instrumen (built early so we know exact row bounds for formulas)
  // =========================================================================
  wsInstrumen.columns = [
    { width: 12 },
    { width: 24 },
    { width: 10 },
    { width: 13 },
    { width: 13 },
    { width: 15 },
    { width: 22 },
    { width: 10 },
    { width: 10 },
    { width: 34 },
  ];

  wsInstrumen.getCell('A1').value = 'Tabel 4. Instrumen Penilaian Capaian Pembelajaran';
  wsInstrumen.getCell('A1').font = { name: 'Cambria', size: 12, bold: true };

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
    const c = wsInstrumen.getCell(3 + idx, 1);
    c.value = line;
    c.font = {
      name: 'Cambria',
      size: 10,
      bold: idx === 0,
      italic: idx === instrInstructions.length - 1,
    };
  });

  // Table header rows 16..18
  wsInstrumen.mergeCells('A16:D16');
  wsInstrumen.mergeCells('E16:I16');
  wsInstrumen.mergeCells('J16:J17');

  wsInstrumen.getCell('A16').value = 'Penilaian';
  wsInstrumen.getCell('E16').value = 'Capaian Pembelajaran yang Dinilai';
  wsInstrumen.getCell('J16').value = 'Keterangan';

  const subHeaders = [
    'Pertemuan ke-',
    'Instrumen',
    'Bobot (%)',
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
      cell.font = { name: 'Cambria', size: r === 18 ? 10 : 11, bold: true };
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
            : FILL_TUGAS;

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
      r.getCell(10).value = item.keterangan;

      for (let col = 1; col <= 10; col++) {
        const c = r.getCell(col);
        c.fill = rowFill;
        c.border = THIN_BORDER;
        c.font = { name: 'Cambria', size: 11 };
        c.alignment = {
          horizontal:
            col === 1 || col === 3 || col === 4 || col === 5 || col === 6 || col === 8 || col === 9
              ? 'center'
              : 'left',
          vertical: 'middle',
          wrapText: true,
        };
        if (col === 3 || col === 9) {
          c.numFmt = '0.##';
        }
      }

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

  // Total row on instrumen
  const totalInstrRow = lastDataRow + 1;
  wsInstrumen.mergeCells(totalInstrRow, 1, totalInstrRow, 8);
  const totalLabelCell = wsInstrumen.getCell(totalInstrRow, 1);
  totalLabelCell.value = 'Total Bobot (%)';
  totalLabelCell.font = { name: 'Cambria', size: 12, bold: true };
  totalLabelCell.alignment = { horizontal: 'right', vertical: 'middle' };

  const grandTotal = round2(flatInstrRows.reduce((s, x) => s + x.item.bobot, 0));
  const totalValCell = wsInstrumen.getCell(totalInstrRow, 9);
  totalValCell.value = {
    formula: `SUM(I${firstDataRow}:I${lastDataRow})`,
    result: grandTotal,
  };
  totalValCell.font = { name: 'Cambria', size: 12, bold: true };
  totalValCell.alignment = { horizontal: 'center', vertical: 'middle' };
  totalValCell.numFmt = '0.##';

  for (let col = 1; col <= 10; col++) {
    wsInstrumen.getCell(totalInstrRow, col).border = THIN_BORDER;
  }

  // Color legend
  const legendStart = totalInstrRow + 3;
  wsInstrumen.getCell(legendStart, 1).value = 'Keterangan warna;';
  wsInstrumen.getCell(legendStart, 1).font = { name: 'Cambria', size: 10, bold: true };

  const legends: [ExcelJS.Fill, string][] = [
    [FILL_KUIS, 'menandakan baris kuis'],
    [FILL_SOFTSKILL, 'menandakan baris softskill'],
    [FILL_EXAM, 'menandakan baris UTS atau UAS'],
  ];
  legends.forEach(([fill, label], i) => {
    const r = legendStart + 1 + i;
    wsInstrumen.getCell(r, 1).fill = fill;
    wsInstrumen.getCell(r, 1).border = THIN_BORDER;
    wsInstrumen.getCell(r, 2).value = label;
    wsInstrumen.getCell(r, 2).font = { name: 'Cambria', size: 10 };
  });

  // =========================================================================
  // 2. Sheet: template Instrument
  // =========================================================================
  wsTemplate.columns = [
    { width: 22 },
    { width: 12 },
    { width: 14 },
    { width: 42 },
    { width: 15 },
    { width: 46 },
    { width: 18 },
    { width: 11 },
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
  tplHeaders.forEach((h, i) => {
    const cell = wsTemplate.getCell(1, i + 1);
    cell.value = h;
    cell.font = { name: 'Cambria', size: 11, bold: true };
    cell.fill = FILL_HEADER_BLUE;
    cell.border = THIN_BORDER;
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
  });

  const cpmkDescMap = new Map(doc.cpmkList.map((c) => [c.kode.trim().toUpperCase(), c.deskripsi]));
  const subDescMap = new Map(doc.subCpmkList.map((s) => [s.kode.trim().toUpperCase(), s.deskripsi]));

  flatInstrRows.forEach(({ group, item }, idx) => {
    const row = wsTemplate.getRow(2 + idx);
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
      c.font = { name: 'Cambria', size: 10 };
      c.border = THIN_BORDER;
      c.alignment = { vertical: 'top', wrapText: true };
    }
  });

  // =========================================================================
  // 3. Sheet: summary
  // =========================================================================
  wsSummary.columns = [
    { width: 15 },
    { width: 14 },
    { width: 3 },
    { width: 38 },
    { width: 12 },
    { width: 22 },
  ];

  const logoBuf = loadInstitutionLogo();
  if (logoBuf) {
    const imgId = wb.addImage({
      buffer: logoBuf as unknown as ExcelJS.Buffer,
      extension: 'png',
    });
    wsSummary.addImage(imgId, {
      tl: { col: 0.45, row: 0.1 },
      ext: { width: 95, height: 69 },
    });
  }

  wsSummary.getCell('C1').value = doc.institusi.nama || 'Universitas Multi Data Palembang';
  wsSummary.getCell('C1').font = { name: 'Cambria', size: 14, bold: true };
  wsSummary.getCell('C2').value = doc.institusi.alamat || '';
  wsSummary.getCell('C2').font = { name: 'Cambria', size: 12 };
  wsSummary.getCell('C3').value = `Telp. ${doc.institusi.telepon || '-'} | website: ${doc.institusi.website || '-'}`;
  wsSummary.getCell('C3').font = { name: 'Cambria', size: 12 };

  wsSummary.mergeCells('A4:B4');
  wsSummary.mergeCells('C4:F4');
  wsSummary.mergeCells('A5:B5');
  wsSummary.mergeCells('A6:B6');

  wsSummary.getCell('A4').value = 'NAMA DOKUMEN';
  wsSummary.getCell('A4').font = { name: 'Cambria', size: 12, bold: true };
  wsSummary.getCell('A4').alignment = { horizontal: 'center', vertical: 'middle' };

  wsSummary.getCell('C4').value = 'Penilaian dan Evaluasi Ketercapaian CPL Mahasiswa';
  wsSummary.getCell('C4').font = { name: 'Cambria', size: 16, bold: true };
  wsSummary.getCell('C4').alignment = { horizontal: 'center', vertical: 'middle' };

  wsSummary.getCell('A5').value = 'KODE DOKUMEN';
  wsSummary.getCell('A5').font = { name: 'Cambria', size: 12, bold: true };
  wsSummary.getCell('A5').alignment = { horizontal: 'center', vertical: 'middle' };

  wsSummary.getCell('C5').value = `Tanggal Berlaku : ${doc.dokumen.tanggalBerlaku || '-'}`;
  wsSummary.getCell('C5').font = { name: 'Cambria', size: 11 };
  wsSummary.getCell('F5').value = `Revisi : ${doc.dokumen.revisi || '0'}`;
  wsSummary.getCell('F5').font = { name: 'Cambria', size: 11 };

  wsSummary.getCell('A6').value = 'FM-UMDP-KUR-02.04';
  wsSummary.getCell('A6').font = { name: 'Cambria', size: 12, bold: true };
  wsSummary.getCell('A6').alignment = { horizontal: 'center', vertical: 'middle' };

  wsSummary.getCell('C6').value = `Tanggal Revisi : ${doc.dokumen.tanggalRevisi || '-'}`;
  wsSummary.getCell('C6').font = { name: 'Cambria', size: 11 };
  wsSummary.getCell('F6').value = 'Halaman : 1';
  wsSummary.getCell('F6').font = { name: 'Cambria', size: 11 };

  for (let r = 1; r <= 6; r++) {
    for (let col = 1; col <= 6; col++) {
      wsSummary.getCell(r, col).border = {
        top: r === 1 || r === 4 || r === 5 || r === 6 ? { style: 'thin' } : undefined,
        bottom: r === 3 || r === 4 || r === 5 || r === 6 ? { style: 'thin' } : undefined,
        left: col === 1 || col === 3 || (r >= 5 && col === 6) ? { style: 'thin' } : undefined,
        right: col === 6 || col === 2 || (r >= 5 && col === 5) ? { style: 'thin' } : undefined,
      };
    }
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
    wsSummary.getCell(r, 1).value = label;
    wsSummary.getCell(r, 1).font = { name: 'Cambria', size: 12 };
    wsSummary.getCell(r, 3).value = ':';
    wsSummary.getCell(r, 3).font = { name: 'Cambria', size: 12 };
    wsSummary.getCell(r, 4).value = value || '-';
    wsSummary.getCell(r, 4).font = { name: 'Cambria', size: 12, bold: label === 'Nama Mata Kuliah' };
  });

  // Row 20: Kode Sub-CPMK untuk softskill
  const detectedSoftSub =
    doc.rencanaTugas.flatMap((rt) => rt.pemetaanSoftSkill)[0]?.subCpmk ||
    doc.subCpmkList.find((s) => s.cplKode.toUpperCase().startsWith('SK'))?.kode ||
    'Sub-CPMK-1';
  wsSummary.getCell('A20').value = 'Kode Sub-CPMK untuk softskill';
  wsSummary.getCell('A20').font = { name: 'Cambria', size: 12 };
  wsSummary.getCell('C20').value = ':';
  wsSummary.getCell('D20').value = detectedSoftSub;
  wsSummary.getCell('D20').font = { name: 'Cambria', size: 12, bold: true };
  wsSummary.mergeCells('E20:H20');
  wsSummary.getCell('E20').value = {
    formula: 'IF(D20="","-->Mohon mengisi kode Sub-CPMK untuk softskill","")',
    result: '',
  };

  // Rows 22..26: Hyperlink shortcuts
  wsSummary.getCell('A22').value = 'Mohon mengisi tabel berikut';
  wsSummary.getCell('A22').font = { name: 'Cambria', size: 12, bold: true };

  wsSummary.mergeCells('A23:D23');
  wsSummary.getCell('A23').value = {
    text: '1. Tabel instrumen penilaian capaian pembelajaran',
    hyperlink: '#instrumen!A1',
  };
  wsSummary.getCell('A23').font = { name: 'Cambria', size: 12, color: { argb: 'FF0563C1' }, underline: true };

  wsSummary.mergeCells('A24:D24');
  wsSummary.getCell('A24').value = {
    text: '2. Tabel bobot penilaian masing-masing Sub-CPMK',
    hyperlink: "#'bobot sub-CPMK'!A1",
  };
  wsSummary.getCell('A24').font = { name: 'Cambria', size: 12, color: { argb: 'FF0563C1' }, underline: true };

  wsSummary.mergeCells('A26:D26');
  wsSummary.getCell('A26').value = 'Keterangan: Silakan mengklik tautan untuk mengisi tabel di atas';
  wsSummary.getCell('A26').font = { name: 'Cambria', size: 10, italic: true };

  // Rows 28..31: Rekapitulasi header
  wsSummary.getCell('A28').value = 'Tabel Rekapitulasi Penilaian';
  wsSummary.getCell('A28').font = { name: 'Cambria', size: 14, bold: true };
  wsSummary.getCell('A29').value =
    'Tabel rekapitulasi penilaian ini terdiri dari tiga tabel yang nilai bobotnya terisi secara otomatis.';
  wsSummary.getCell('A29').font = { name: 'Cambria', size: 11 };
  wsSummary.mergeCells('A31:D31');
  wsSummary.getCell('A31').value =
    'Keterangan pengisian:\n- Tabel 1, Tabel 2, dan Tabel 3 ada di worksheet summary.\n- Tabel 1 dan Tabel 2 tidak perlu diubah.\n- Tabel 3, mohon mengisi kode CPL yang dibebankan pada mata kuliah.\n- Warna merah yang muncul menandakan bobot belum sesuai dengan ketentuan.';
  wsSummary.getCell('A31').font = { name: 'Cambria', size: 10 };
  wsSummary.getCell('A31').alignment = { wrapText: true, vertical: 'top' };
  wsSummary.getRow(31).height = 68;

  // Tabel 1. Kategori Penilaian (Rows 33..43)
  wsSummary.getCell('A33').value = 'Tabel 1. Kategori Penilaian';
  wsSummary.getCell('A33').font = { name: 'Cambria', size: 12, bold: true };
  wsSummary.getCell('A34').value = 'Kategori';
  wsSummary.getCell('B34').value = 'Bobot (%)';
  for (const col of [1, 2]) {
    const c = wsSummary.getCell(34, col);
    c.fill = FILL_HEADER_BLUE;
    c.font = { name: 'Cambria', size: 12, bold: true };
    c.border = THIN_BORDER;
    c.alignment = { horizontal: 'center', vertical: 'middle' };
  }

  const computeCategorySum = (cat: InstrumenKategori) =>
    round2(
      flatInstrRows.filter((x) => x.group.kategori === cat).reduce((s, x) => s + x.item.bobot, 0),
    );

  wsSummary.getCell('A35').value = 'Penilaian Formatif';
  wsSummary.getCell('A35').font = { name: 'Cambria', size: 12, bold: true };
  wsSummary.getCell('A35').border = THIN_BORDER;
  wsSummary.getCell('B35').border = THIN_BORDER;

  const setCatRow = (rowNum: number, cat: InstrumenKategori, target: number) => {
    const actual = computeCategorySum(cat);
    const aCell = wsSummary.getCell(rowNum, 1);
    const bCell = wsSummary.getCell(rowNum, 2);
    const dCell = wsSummary.getCell(rowNum, 4);

    aCell.value = cat;
    aCell.font = { name: 'Cambria', size: 12 };
    aCell.border = THIN_BORDER;

    bCell.value = {
      formula: `SUMIF(instrumen!D:D,summary!A${rowNum},instrumen!C:C)`,
      result: actual,
    };
    bCell.font = { name: 'Cambria', size: 12 };
    bCell.border = THIN_BORDER;
    bCell.alignment = { horizontal: 'center', vertical: 'middle' };
    bCell.numFmt = '0.##';

    const warn = actual !== target ? `Bobot kategori ${cat.toLowerCase()} perlu diperbaiki` : '';
    dCell.value = {
      formula: `IF(ROUND(B${rowNum},2)<>${target},"Bobot kategori ${cat.toLowerCase()} perlu diperbaiki","")`,
      result: warn,
    };
    dCell.font = { name: 'Cambria', size: 10, color: { argb: 'FFC00000' } };
  };

  setCatRow(36, 'Tugas', targets.Tugas);
  wsSummary.getCell('A37').value = 'Penilaian Sumatif';
  wsSummary.getCell('A37').font = { name: 'Cambria', size: 12, bold: true };
  wsSummary.getCell('A37').border = THIN_BORDER;
  wsSummary.getCell('B37').border = THIN_BORDER;

  setCatRow(38, 'Kuis', targets.Kuis);
  setCatRow(39, 'UTS', targets.UTS);
  setCatRow(40, 'UAS', targets.UAS);

  wsSummary.getCell('A41').value = 'Penilaian Soft Skill';
  wsSummary.getCell('A41').font = { name: 'Cambria', size: 12, bold: true };
  wsSummary.getCell('A41').border = THIN_BORDER;
  wsSummary.getCell('B41').border = THIN_BORDER;

  setCatRow(42, 'Softskill', targets.Softskill);

  wsSummary.getCell('A43').value = 'Total';
  wsSummary.getCell('A43').font = { name: 'Cambria', size: 12, bold: true };
  wsSummary.getCell('A43').border = THIN_BORDER;
  wsSummary.getCell('B43').value = { formula: 'SUM(B36:B42)', result: grandTotal };
  wsSummary.getCell('B43').font = { name: 'Cambria', size: 12, bold: true };
  wsSummary.getCell('B43').border = THIN_BORDER;
  wsSummary.getCell('B43').alignment = { horizontal: 'center', vertical: 'middle' };
  wsSummary.getCell('B43').numFmt = '0.##';

  // Tabel 2. Soft Skill Kecirian MDP (Rows 45..53)
  wsSummary.getCell('A45').value = 'Tabel 2. Soft Skill Kecirian MDP';
  wsSummary.getCell('A45').font = { name: 'Cambria', size: 12, bold: true };
  wsSummary.getCell('A46').value = 'Nama';
  wsSummary.getCell('B46').value = 'Bobot (%)';
  for (const col of [1, 2]) {
    const c = wsSummary.getCell(46, col);
    c.fill = FILL_HEADER_BLUE;
    c.font = { name: 'Cambria', size: 12, bold: true };
    c.border = THIN_BORDER;
    c.alignment = { horizontal: 'center', vertical: 'middle' };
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
    wsSummary.getCell(r, 1).font = { name: 'Cambria', size: 12 };
    wsSummary.getCell(r, 1).border = THIN_BORDER;

    wsSummary.getCell(r, 2).value = {
      formula: `SUMIF(instrumen!G:G,summary!A${r},instrumen!I:I)`,
      result: sumAspect,
    };
    wsSummary.getCell(r, 2).font = { name: 'Cambria', size: 12 };
    wsSummary.getCell(r, 2).border = THIN_BORDER;
    wsSummary.getCell(r, 2).alignment = { horizontal: 'center', vertical: 'middle' };
    wsSummary.getCell(r, 2).numFmt = '0.##';
  });

  wsSummary.getCell('A53').value = 'Total';
  wsSummary.getCell('A53').font = { name: 'Cambria', size: 12, bold: true };
  wsSummary.getCell('A53').border = THIN_BORDER;
  wsSummary.getCell('B53').value = { formula: 'SUM(B47:B52)', result: softTotal };
  wsSummary.getCell('B53').font = { name: 'Cambria', size: 12, bold: true };
  wsSummary.getCell('B53').border = THIN_BORDER;
  wsSummary.getCell('B53').alignment = { horizontal: 'center', vertical: 'middle' };
  wsSummary.getCell('B53').numFmt = '0.##';
  wsSummary.getCell('D53').value = {
    formula: `IF(ROUND(B53,2)<>${targets.Softskill},"Bobot penilaian softskill perlu diperbaiki","")`,
    result: softTotal !== targets.Softskill ? 'Bobot penilaian softskill perlu diperbaiki' : '',
  };
  wsSummary.getCell('D53').font = { name: 'Cambria', size: 10, color: { argb: 'FFC00000' } };

  // Tabel 3. Ketercapaian CPL (Rows 55..74+)
  wsSummary.getCell('A55').value = 'Tabel 3. Ketercapaian CPL';
  wsSummary.getCell('A55').font = { name: 'Cambria', size: 12, bold: true };
  wsSummary.mergeCells('A56:D56');
  wsSummary.getCell('A56').value =
    'Keterangan pengisian:\n- Satu baris diisi dengan satu kode CPL yang dibebankan di mata kuliah.\n- Baris sisa dibiarkan, tidak perlu dihapus.\n- Bobot akan terisi otomatis.';
  wsSummary.getCell('A56').font = { name: 'Cambria', size: 10 };
  wsSummary.getCell('A56').alignment = { wrapText: true, vertical: 'top' };
  wsSummary.getRow(56).height = 55;

  wsSummary.getCell('A58').value = 'CPL';
  wsSummary.getCell('B58').value = 'Bobot (%)';
  for (const col of [1, 2]) {
    const c = wsSummary.getCell(58, col);
    c.fill = FILL_HEADER_BLUE;
    c.font = { name: 'Cambria', size: 12, bold: true };
    c.border = THIN_BORDER;
    c.alignment = { horizontal: 'center', vertical: 'middle' };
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

    wsSummary.getCell(r, 1).value = cplKode;
    wsSummary.getCell(r, 1).font = { name: 'Cambria', size: 12 };
    wsSummary.getCell(r, 1).border = THIN_BORDER;

    wsSummary.getCell(r, 2).value = {
      formula: `SUMIF(instrumen!H:H,summary!A${r},instrumen!I:I)`,
      result: sumCpl,
    };
    wsSummary.getCell(r, 2).font = { name: 'Cambria', size: 12 };
    wsSummary.getCell(r, 2).border = THIN_BORDER;
    wsSummary.getCell(r, 2).alignment = { horizontal: 'center', vertical: 'middle' };
    wsSummary.getCell(r, 2).numFmt = '0.##';
  }

  const cplEndRow = cplStartRow + cplSlotCount - 1;
  const cplTotalRow = cplEndRow + 1;
  wsSummary.getCell(cplTotalRow, 1).value = 'Total';
  wsSummary.getCell(cplTotalRow, 1).font = { name: 'Cambria', size: 12, bold: true };
  wsSummary.getCell(cplTotalRow, 1).border = THIN_BORDER;
  wsSummary.getCell(cplTotalRow, 2).value = {
    formula: `SUM(B${cplStartRow}:B${cplEndRow})`,
    result: cplTotalSum,
  };
  wsSummary.getCell(cplTotalRow, 2).font = { name: 'Cambria', size: 12, bold: true };
  wsSummary.getCell(cplTotalRow, 2).border = THIN_BORDER;
  wsSummary.getCell(cplTotalRow, 2).alignment = { horizontal: 'center', vertical: 'middle' };
  wsSummary.getCell(cplTotalRow, 2).numFmt = '0.##';

  wsSummary.getCell(cplTotalRow, 4).value = {
    formula: `IF(ROUND(B${cplTotalRow},2)<>100,"Bobot penilaian CPL perlu diperbaiki","")`,
    result: round2(cplTotalSum) !== 100 ? 'Bobot penilaian CPL perlu diperbaiki' : '',
  };
  wsSummary.getCell(cplTotalRow, 4).font = { name: 'Cambria', size: 10, color: { argb: 'FFC00000' } };

  // =========================================================================
  // 4. Sheet: bobot sub-CPMK (Tabel 5)
  // =========================================================================
  wsBobotSub.columns = [{ width: 18 }, { width: 20 }, { width: 18 }];
  wsBobotSub.getCell('A1').value = 'Tabel 5. Bobot Penilaian Masing-Masing Sub-CPMK';
  wsBobotSub.getCell('A1').font = { name: 'Cambria', size: 12, bold: true };

  const bobotNotes = [
    'Petunjuk pengisian:',
    'Jumlah baris Tabel 5 disesuaikan dengan kebutuhan (silakan tambah atau hapus baris).',
    'Bobot masing-masing Sub-CPMK menjadi dasar bobot penilaian di kolom ke-8 Tabel SAP yang ada di dokumen RPS.',
  ];
  bobotNotes.forEach((line, idx) => {
    const c = wsBobotSub.getCell(3 + idx, 1);
    c.value = line;
    c.font = { name: 'Cambria', size: 10, bold: idx === 0 };
  });

  ['Pertemuan', 'Sub-CPMK', 'Bobot Sub-CPMK'].forEach((h, i) => {
    const c = wsBobotSub.getCell(7, i + 1);
    c.value = h;
    c.fill = FILL_HEADER_BLUE;
    c.font = { name: 'Cambria', size: 11, bold: true };
    c.border = THIN_BORDER;
    c.alignment = { horizontal: 'center', vertical: 'middle' };
  });

  // Group instrument items by (pertemuan, subCpmk) for per-meeting breakdown
  let subRow = 8;
  for (const grp of instrumentGroups) {
    const bySub = new Map<string, number>();
    for (const item of grp.items) {
      bySub.set(item.subCpmk, round2((bySub.get(item.subCpmk) ?? 0) + item.bobot));
    }
    let firstInGroup = true;
    for (const [subCode, bobot] of bySub.entries()) {
      const r = wsBobotSub.getRow(subRow);
      r.getCell(1).value = firstInGroup ? grp.pertemuan : '';
      r.getCell(2).value = subCode;
      r.getCell(3).value = bobot;

      for (let col = 1; col <= 3; col++) {
        const c = r.getCell(col);
        c.font = { name: 'Cambria', size: 11 };
        c.border = THIN_BORDER;
        c.alignment = { horizontal: 'center', vertical: 'middle' };
      }
      r.getCell(3).numFmt = '0.##';
      firstInGroup = false;
      subRow++;
    }
  }

  // Rekapitulasi per Sub-CPMK with live SUMIF formulas referencing sheet `instrumen`
  const rekapHeaderRow = subRow + 1;
  wsBobotSub.mergeCells(rekapHeaderRow, 1, rekapHeaderRow, 3);
  wsBobotSub.getCell(rekapHeaderRow, 1).value =
    'Rekapitulasi Total Bobot per Sub-CPMK (Otomatis dari Sheet instrumen)';
  wsBobotSub.getCell(rekapHeaderRow, 1).font = { name: 'Cambria', size: 11, bold: true };

  const rekapStartRow = rekapHeaderRow + 1;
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
    r.getCell(1).value = '';
    r.getCell(2).value = sub.kode;
    r.getCell(3).value = {
      formula: `SUMIF(instrumen!$F$${firstDataRow}:$F$${lastDataRow},'bobot sub-CPMK'!B${rekapCur},instrumen!$I$${firstDataRow}:$I$${lastDataRow})`,
      result: actualSubSum,
    };

    for (let col = 1; col <= 3; col++) {
      const c = r.getCell(col);
      c.font = { name: 'Cambria', size: 11 };
      c.border = THIN_BORDER;
      c.alignment = { horizontal: 'center', vertical: 'middle' };
    }
    r.getCell(3).numFmt = '0.##';
    rekapCur++;
  }

  const rekapEndRow = Math.max(rekapStartRow, rekapCur - 1);
  wsBobotSub.getCell(rekapCur, 1).border = THIN_BORDER;
  wsBobotSub.getCell(rekapCur, 2).value = 'Total';
  wsBobotSub.getCell(rekapCur, 2).font = { name: 'Cambria', size: 11, bold: true };
  wsBobotSub.getCell(rekapCur, 2).border = THIN_BORDER;
  wsBobotSub.getCell(rekapCur, 2).alignment = { horizontal: 'center', vertical: 'middle' };

  wsBobotSub.getCell(rekapCur, 3).value = {
    formula: `SUM(C${rekapStartRow}:C${rekapEndRow})`,
    result: rekapSum,
  };
  wsBobotSub.getCell(rekapCur, 3).font = { name: 'Cambria', size: 11, bold: true };
  wsBobotSub.getCell(rekapCur, 3).border = THIN_BORDER;
  wsBobotSub.getCell(rekapCur, 3).alignment = { horizontal: 'center', vertical: 'middle' };
  wsBobotSub.getCell(rekapCur, 3).numFmt = '0.##';

  // =========================================================================
  // 5. Sheet: Riwayat Revisi
  // =========================================================================
  wsRiwayat.columns = [{ width: 14 }, { width: 22 }, { width: 48 }];
  wsRiwayat.mergeCells('A1:C1');
  wsRiwayat.mergeCells('A2:C2');
  wsRiwayat.getCell('A1').value = 'LAMPIRAN';
  wsRiwayat.getCell('A1').font = { name: 'Cambria', size: 12, bold: true };
  wsRiwayat.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };

  wsRiwayat.getCell('A2').value = 'Riwayat Perubahan Dokumen/ Rekaman *Diisi Oleh BPM';
  wsRiwayat.getCell('A2').font = { name: 'Cambria', size: 11, italic: true };
  wsRiwayat.getCell('A2').alignment = { horizontal: 'center', vertical: 'middle' };

  ['Revisi Ke-', 'Tanggal Revisi', 'Uraian Revisi'].forEach((h, i) => {
    const c = wsRiwayat.getCell(4, i + 1);
    c.value = h;
    c.fill = FILL_HEADER_BLUE;
    c.font = { name: 'Cambria', size: 11, bold: true };
    c.border = THIN_BORDER;
    c.alignment = { horizontal: 'center', vertical: 'middle' };
  });

  const revList =
    doc.riwayatRevisi.length > 0
      ? doc.riwayatRevisi
      : [{ id: 'rev-0', revisiKe: '0', tanggalRevisi: '-', uraianRevisi: 'Terbitan Pertama' }];

  revList.forEach((rev, i) => {
    const r = wsRiwayat.getRow(5 + i);
    r.values = [rev.revisiKe, rev.tanggalRevisi, rev.uraianRevisi];
    for (let col = 1; col <= 3; col++) {
      const c = r.getCell(col);
      c.font = { name: 'Cambria', size: 11 };
      c.border = THIN_BORDER;
      c.alignment = {
        horizontal: col === 3 ? 'left' : 'center',
        vertical: 'middle',
        wrapText: true,
      };
    }
  });

  // =========================================================================
  // 6 & 7. Hidden Master Sheets: Master CPL & Master CPMK
  // =========================================================================
  wsMasterCpl.columns = [{ width: 14 }, { width: 60 }];
  doc.cplList.forEach((c, i) => {
    wsMasterCpl.getCell(i + 1, 1).value = c.kode;
    wsMasterCpl.getCell(i + 1, 2).value = c.deskripsi;
  });

  wsMasterCpmk.columns = [{ width: 16 }, { width: 70 }];
  doc.cpmkList.forEach((c, i) => {
    wsMasterCpmk.getCell(i + 1, 1).value = c.kode;
    wsMasterCpmk.getCell(i + 1, 2).value = c.deskripsi;
  });

  const out = await wb.xlsx.writeBuffer();
  return Buffer.from(out);
}
