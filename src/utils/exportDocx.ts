import {
  AlignmentType,
  BorderStyle,
  Document,
  Header,
  ImageRun,
  Packer,
  PageBreak,
  PageNumber,
  PageOrientation,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import umdpLogoUrl from '../assets/umdp-logo.png';
import type {
  RpsDocument,
  SapGroup,
  TabelKuliahRow,
  TugasPemetaanRow,
} from '../types/rps';

const FONT_CAMBRIA = 'Cambria';
const FONT_ARIAL = 'Arial';

const SIZE_SECTION = 21; // 10.5pt
const SIZE_BODY = 20; // 10pt
const SIZE_SMALL = 19; // 9.5pt
const SIZE_SAP = 17; // 8.5pt

const TERRACOTTA_HEX = 'D99594';
const GOLD_HEADER = 'FFD966';
const GREEN_HEADER = 'D9EAD3';
const BRIGHT_YELLOW = 'FFFF00';
const TUGAS_BAR = 'F7C242';
const TUGAS_SUBHEADER = 'FFE599';
const BLUE_TEXT = '0070C0';
const LINK_BLUE = '0563C1';
const GREEN_TEXT = '00B050';
const RED_TEXT = 'C00000';

// F4 / Folio dimensions in twips (215.9mm x 330.2mm)
const F4_PORTRAIT_WIDTH = 12240;
const F4_PORTRAIT_HEIGHT = 18720;
const F4_LANDSCAPE_WIDTH = 18720;
const MARGIN_LR = 794; // ~14mm
const MARGIN_TB = 680; // ~12mm
const HEADER_DIST = 360;

const PORTRAIT_CONTENT_WIDTH = F4_PORTRAIT_WIDTH - MARGIN_LR * 2; // 10652 twips
const LANDSCAPE_CONTENT_WIDTH = F4_LANDSCAPE_WIDTH - MARGIN_LR * 2; // 17132 twips

const BORDER_BLACK = {
  style: BorderStyle.SINGLE,
  size: 4,
  color: '000000',
};

const BORDER_TERRACOTTA = {
  style: BorderStyle.SINGLE,
  size: 4,
  color: TERRACOTTA_HEX,
};

const BORDER_NONE = {
  style: BorderStyle.NONE,
  size: 0,
  color: 'FFFFFF',
};

const TABLE_BORDERS_BLACK = {
  top: BORDER_BLACK,
  bottom: BORDER_BLACK,
  left: BORDER_BLACK,
  right: BORDER_BLACK,
  insideHorizontal: BORDER_BLACK,
  insideVertical: BORDER_BLACK,
};

const TABLE_BORDERS_TERRACOTTA = {
  top: BORDER_TERRACOTTA,
  bottom: BORDER_TERRACOTTA,
  left: BORDER_TERRACOTTA,
  right: BORDER_TERRACOTTA,
  insideHorizontal: BORDER_TERRACOTTA,
  insideVertical: BORDER_TERRACOTTA,
};

const TABLE_BORDERS_NONE = {
  top: BORDER_NONE,
  bottom: BORDER_NONE,
  left: BORDER_NONE,
  right: BORDER_NONE,
  insideHorizontal: BORDER_NONE,
  insideVertical: BORDER_NONE,
};

async function loadLogoBytes(overrideBytes?: Uint8Array | null): Promise<Uint8Array | null> {
  if (overrideBytes !== undefined) return overrideBytes;
  try {
    if (typeof fetch !== 'undefined' && umdpLogoUrl) {
      const res = await fetch(umdpLogoUrl);
      if (res.ok) {
        return new Uint8Array(await res.arrayBuffer());
      }
    }
  } catch {
    // Fallback below if running in non-browser environment without fetch
  }
  return null;
}

interface RunOptions {
  bold?: boolean;
  italics?: boolean;
  size?: number;
  font?: string;
  color?: string;
  underline?: boolean;
}

function tRun(text: string, opts?: RunOptions): TextRun {
  return new TextRun({
    text: text || '',
    bold: opts?.bold,
    italics: opts?.italics,
    size: opts?.size ?? SIZE_BODY,
    font: opts?.font ?? FONT_CAMBRIA,
    color: opts?.color,
    underline: opts?.underline ? {} : undefined,
  });
}

function pRuns(
  children: TextRun[],
  options?: {
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    spaceBefore?: number;
    spaceAfter?: number;
    line?: number;
  },
): Paragraph {
  return new Paragraph({
    alignment: options?.align,
    spacing: {
      before: options?.spaceBefore ?? 15,
      after: options?.spaceAfter ?? 25,
      line: options?.line,
    },
    children,
  });
}

function pText(
  text: string,
  options?: RunOptions & {
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    spaceBefore?: number;
    spaceAfter?: number;
    line?: number;
  },
): Paragraph {
  return pRuns([tRun(text, options)], options);
}

function sectionTitle(text: string, center = false): Paragraph {
  return pText(text, {
    bold: true,
    size: SIZE_SECTION,
    align: center ? AlignmentType.CENTER : AlignmentType.LEFT,
    spaceBefore: 160,
    spaceAfter: 70,
  });
}

function cell(
  children: Paragraph[],
  options?: {
    widthTwips?: number;
    shading?: string;
    colSpan?: number;
    rowSpan?: number;
    vAlign?: 'top' | 'center' | 'bottom';
    margins?: { top?: number; bottom?: number; left?: number; right?: number };
  },
): TableCell {
  return new TableCell({
    width: options?.widthTwips
      ? { size: options.widthTwips, type: WidthType.DXA }
      : undefined,
    shading: options?.shading
      ? { fill: options.shading, type: ShadingType.CLEAR }
      : undefined,
    columnSpan: options?.colSpan,
    rowSpan: options?.rowSpan,
    verticalAlign: options?.vAlign ?? 'top',
    margins: options?.margins ?? { top: 45, bottom: 45, left: 85, right: 85 },
    children,
  });
}

function colWidthsFromPcts(totalTwips: number, pcts: number[]): number[] {
  const widths = pcts.map((pct) => Math.floor((totalTwips * pct) / 100));
  const sum = widths.reduce((a, b) => a + b, 0);
  if (widths.length > 0) {
    widths[widths.length - 1] += totalTwips - sum;
  }
  return widths;
}

function computeConsecutiveSpans(values: string[]): number[] {
  const spans = new Array<number>(values.length).fill(1);
  let i = 0;
  while (i < values.length) {
    const val = values[i];
    if (!val) {
      i += 1;
      continue;
    }
    let j = i + 1;
    while (j < values.length && values[j] === val) {
      spans[j] = 0;
      j += 1;
    }
    spans[i] = j - i;
    i = j;
  }
  return spans;
}

function computeKuliahSoalSpans(rows: TabelKuliahRow[]): number[] {
  const keys = rows.map((r) => {
    const soal = (r.soal || '').trim();
    if (r.tipe !== 'kuliah' || !soal || soal === '-') return '';
    return soal.toUpperCase();
  });
  return computeConsecutiveSpans(keys);
}

function buildTextWithRubrikLinks(text: string, size = SIZE_SMALL): TextRun[] {
  const parts = text.split(/(Tabel R\s*\d+(?:\s*,\s*R\d+)*)/gi);
  return parts
    .filter((part) => part.length > 0)
    .map((part) =>
      /^Tabel R\s*\d+/i.test(part)
        ? tRun(part, { size, color: LINK_BLUE, underline: true })
        : tRun(part, { size }),
    );
}

function buildKopHeader(
  doc: RpsDocument,
  totalWidthTwips: number,
  logoBytes: Uint8Array | null,
): Header {
  const [wLogo, wKode, wTgl, wRev] = colWidthsFromPcts(totalWidthTwips, [20, 23, 35, 22]);

  const logoParagraph = logoBytes
    ? new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 10, after: 10 },
        children: [
          new ImageRun({
            type: 'png',
            data: logoBytes,
            transformation: { width: 76, height: 55 },
          }),
        ],
      })
    : pText(doc.identitas.kodeMataKuliah || 'UMDP', {
        bold: true,
        size: SIZE_BODY,
        align: AlignmentType.CENTER,
      });

  const kopTable = new Table({
    width: { size: totalWidthTwips, type: WidthType.DXA },
    columnWidths: [wLogo, wKode, wTgl, wRev],
    borders: TABLE_BORDERS_BLACK,
    rows: [
      new TableRow({
        children: [
          cell([logoParagraph], {
            widthTwips: wLogo,
            rowSpan: 4,
            vAlign: 'center',
            margins: { top: 40, bottom: 40, left: 60, right: 60 },
          }),
          cell(
            [
              pText(doc.institusi.nama, {
                font: FONT_ARIAL,
                bold: true,
                size: 24,
                spaceBefore: 10,
                spaceAfter: 15,
              }),
              pText(doc.institusi.alamat, {
                size: SIZE_SMALL,
                spaceBefore: 5,
                spaceAfter: 10,
              }),
              pRuns(
                [
                  tRun(`Telp. ${doc.institusi.telepon} | website: `, { size: SIZE_SMALL }),
                  tRun(doc.institusi.website || 'www.mdp.ac.id', {
                    size: SIZE_SMALL,
                    color: LINK_BLUE,
                    underline: true,
                  }),
                ],
                { spaceBefore: 5, spaceAfter: 15 },
              ),
            ],
            { widthTwips: wKode + wTgl + wRev, colSpan: 3, vAlign: 'center' },
          ),
        ],
      }),
      new TableRow({
        children: [
          cell(
            [pText('NAMA DOKUMEN', { bold: true, size: SIZE_BODY, align: AlignmentType.CENTER })],
            { widthTwips: wKode, vAlign: 'center' },
          ),
          cell(
            [
              pText('Rencana Pembelajaran Semester (RPS)', {
                size: 25,
                align: AlignmentType.CENTER,
                spaceBefore: 10,
                spaceAfter: 10,
              }),
              pText(`Mata Kuliah ${doc.identitas.namaMataKuliah}`, {
                size: 25,
                align: AlignmentType.CENTER,
                spaceBefore: 5,
                spaceAfter: 15,
              }),
            ],
            { widthTwips: wTgl + wRev, colSpan: 2, vAlign: 'center' },
          ),
        ],
      }),
      new TableRow({
        children: [
          cell(
            [
              pText('KODE DOKUMEN:', {
                bold: true,
                size: SIZE_SMALL,
                align: AlignmentType.CENTER,
                spaceBefore: 10,
                spaceAfter: 10,
              }),
              pText(doc.dokumen.kodeDokumen, {
                bold: true,
                size: SIZE_SMALL,
                align: AlignmentType.CENTER,
                spaceBefore: 5,
                spaceAfter: 10,
              }),
            ],
            { widthTwips: wKode, rowSpan: 2, vAlign: 'center' },
          ),
          cell(
            [pText(`Tanggal Berlaku : ${doc.dokumen.tanggalBerlaku}`, { size: SIZE_SMALL })],
            { widthTwips: wTgl, vAlign: 'center', margins: { top: 30, bottom: 30, left: 80, right: 80 } },
          ),
          cell(
            [pText(`Revisi       : ${doc.dokumen.revisi}`, { size: SIZE_SMALL })],
            { widthTwips: wRev, vAlign: 'center', margins: { top: 30, bottom: 30, left: 80, right: 80 } },
          ),
        ],
      }),
      new TableRow({
        children: [
          cell(
            [pText(`Tanggal Revisi  : ${doc.dokumen.tanggalRevisi}`, { size: SIZE_SMALL })],
            { widthTwips: wTgl, vAlign: 'center', margins: { top: 30, bottom: 30, left: 80, right: 80 } },
          ),
          cell(
            [
              pRuns([
                tRun('Halaman   : ', { size: SIZE_SMALL }),
                new TextRun({ children: [PageNumber.CURRENT], bold: true, size: SIZE_SMALL, font: FONT_CAMBRIA }),
                tRun(' dari ', { bold: true, size: SIZE_SMALL }),
                new TextRun({ children: [PageNumber.TOTAL_PAGES], bold: true, size: SIZE_SMALL, font: FONT_CAMBRIA }),
              ]),
            ],
            { widthTwips: wRev, vAlign: 'center', margins: { top: 30, bottom: 30, left: 80, right: 80 } },
          ),
        ],
      }),
    ],
  });

  return new Header({
    children: [
      kopTable,
      pText('', { size: 8, spaceBefore: 0, spaceAfter: 60 }),
    ],
  });
}

function buildSectionPortraitAH(doc: RpsDocument): (Paragraph | Table)[] {
  const out: (Paragraph | Table)[] = [];

  // A. IDENTITAS REKAMAN RPS
  out.push(sectionTitle('A. IDENTITAS REKAMAN RPS'));
  const [rekL, rekR] = colWidthsFromPcts(PORTRAIT_CONTENT_WIDTH, [50, 50]);
  out.push(
    new Table({
      width: { size: PORTRAIT_CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: [rekL, rekR],
      borders: TABLE_BORDERS_NONE,
      rows: [
        new TableRow({
          children: [
            cell([pText(`Revisi ke-  : ${doc.rekaman.revisiKe || '-'}`, { size: SIZE_BODY })], {
              widthTwips: rekL,
              margins: { top: 20, bottom: 20, left: 0, right: 80 },
            }),
            cell([pText(`Tanggal Berlaku  : ${doc.rekaman.tanggalBerlaku || '-'}`, { size: SIZE_BODY })], {
              widthTwips: rekR,
              margins: { top: 20, bottom: 20, left: 80, right: 0 },
            }),
          ],
        }),
      ],
    }),
  );

  // B. IDENTITAS MATA KULIAH
  out.push(sectionTitle('B. IDENTITAS MATA KULIAH'));
  const [idL, idColon, idVal] = colWidthsFromPcts(PORTRAIT_CONTENT_WIDTH, [26, 3, 71]);
  const identitasPairs: [string, string][] = [
    ['Jenis', doc.identitas.jenis],
    ['Program Studi', doc.identitas.programStudi],
    ['Fakultas', doc.identitas.fakultas],
    ['Nama Mata kuliah', doc.identitas.namaMataKuliah],
    ['Kode Mata Kuliah', doc.identitas.kodeMataKuliah],
    ['Bobot Mata Kuliah', doc.identitas.bobotMataKuliah],
    ['Mata Kuliah Prasyarat', doc.identitas.mataKuliahPrasyarat],
    ['Semester', doc.identitas.semester],
    ['Sifat Pengambilan', doc.identitas.sifatPengambilan],
    ['Ketersediaan', doc.identitas.ketersediaan],
    ['Pendekatan Pembelajaran', doc.identitas.pendekatanPembelajaran],
  ];

  out.push(
    new Table({
      width: { size: PORTRAIT_CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: [idL, idColon, idVal],
      borders: TABLE_BORDERS_TERRACOTTA,
      rows: identitasPairs.map(
        ([k, v]) =>
          new TableRow({
            cantSplit: true,
            children: [
              cell([pText(k, { size: SIZE_BODY })], {
                widthTwips: idL,
                margins: { top: 30, bottom: 30, left: 80, right: 60 },
              }),
              cell([pText(':', { size: SIZE_BODY, align: AlignmentType.CENTER })], {
                widthTwips: idColon,
                margins: { top: 30, bottom: 30, left: 20, right: 20 },
              }),
              cell(
                [
                  pText(v || '-', {
                    size: SIZE_BODY,
                    bold: k === 'Sifat Pengambilan',
                    underline: k === 'Sifat Pengambilan',
                  }),
                ],
                {
                  widthTwips: idVal,
                  margins: { top: 30, bottom: 30, left: 80, right: 80 },
                },
              ),
            ],
          }),
      ),
    }),
  );

  out.push(pText('', { size: 10, spaceBefore: 40, spaceAfter: 40 }));

  // Capaian Pembelajaran (CP)
  const [cp1, cp2, cp3, cp4] = colWidthsFromPcts(PORTRAIT_CONTENT_WIDTH, [15, 18, 55, 12]);
  const subCpmkCpmkSpans = computeConsecutiveSpans(doc.subCpmkList.map((s) => s.cpmkKode.trim()));
  const subCpmkCplSpans = computeConsecutiveSpans(
    doc.subCpmkList.map((s) => `${s.cpmkKode.trim()}::${s.cplKode.trim()}`),
  );

  const cpRows: TableRow[] = [
    new TableRow({
      cantSplit: true,
      children: [
        cell([pText('Capaian Pembelajaran (CP)', { bold: true, size: 22 })], {
          widthTwips: PORTRAIT_CONTENT_WIDTH,
          colSpan: 4,
          shading: GOLD_HEADER,
        }),
      ],
    }),
    new TableRow({
      cantSplit: true,
      children: [
        cell(
          [pText('CPL- PRODI yang dibebankan pada Mata Kuliah', { bold: true, size: SIZE_BODY })],
          { widthTwips: PORTRAIT_CONTENT_WIDTH, colSpan: 4, shading: GREEN_HEADER },
        ),
      ],
    }),
    ...doc.cplList.map(
      (cpl) =>
        new TableRow({
          cantSplit: true,
          children: [
            cell([pText(cpl.kode, { size: SIZE_BODY })], { widthTwips: cp1 }),
            cell(
              [
                pText(cpl.kategori, { size: SIZE_BODY, spaceAfter: 15 }),
                pText(cpl.deskripsi, { size: SIZE_BODY }),
              ],
              { widthTwips: cp2 + cp3 + cp4, colSpan: 3 },
            ),
          ],
        }),
    ),
    new TableRow({
      cantSplit: true,
      children: [
        cell(
          [pText('Capaian Pembelajaran Mata Kuliah (CPMK)', { bold: true, size: SIZE_BODY })],
          { widthTwips: PORTRAIT_CONTENT_WIDTH, colSpan: 4, shading: GREEN_HEADER },
        ),
      ],
    }),
    ...doc.cpmkList.map(
      (cpmk) =>
        new TableRow({
          cantSplit: true,
          children: [
            cell([pText(cpmk.kode, { size: SIZE_BODY })], { widthTwips: cp1 }),
            cell([pText(cpmk.deskripsi, { size: SIZE_BODY })], {
              widthTwips: cp2 + cp3 + cp4,
              colSpan: 3,
            }),
          ],
        }),
    ),
    new TableRow({
      cantSplit: true,
      children: [
        cell([pText('CPMK==> Sub-CPMK==> CPL', { bold: true, size: SIZE_BODY })], {
          widthTwips: PORTRAIT_CONTENT_WIDTH,
          colSpan: 4,
          shading: BRIGHT_YELLOW,
        }),
      ],
    }),
    ...doc.subCpmkList.map((sub, idx) => {
      const rowCells: TableCell[] = [];
      if (subCpmkCpmkSpans[idx] > 0) {
        rowCells.push(
          cell([pText(sub.cpmkKode, { size: SIZE_BODY })], {
            widthTwips: cp1,
            rowSpan: subCpmkCpmkSpans[idx],
          }),
        );
      }
      rowCells.push(cell([pText(sub.kode, { size: SIZE_BODY })], { widthTwips: cp2 }));
      rowCells.push(cell([pText(sub.deskripsi, { size: SIZE_BODY })], { widthTwips: cp3 }));
      if (subCpmkCplSpans[idx] > 0) {
        rowCells.push(
          cell([pText(sub.cplKode, { size: SIZE_BODY })], {
            widthTwips: cp4,
            rowSpan: subCpmkCplSpans[idx],
          }),
        );
      }
      return new TableRow({ cantSplit: true, children: rowCells });
    }),
    new TableRow({
      cantSplit: true,
      children: [
        cell([pText('', { size: 16, spaceBefore: 10, spaceAfter: 10 })], {
          widthTwips: PORTRAIT_CONTENT_WIDTH,
          colSpan: 4,
          shading: BRIGHT_YELLOW,
        }),
      ],
    }),
    new TableRow({
      cantSplit: true,
      children: [
        cell(
          [
            pText('Keterangan warna:', { bold: true, size: SIZE_BODY, spaceAfter: 10 }),
            pRuns([
              tRun('kemampuan; ', { bold: true, size: SIZE_BODY, color: RED_TEXT }),
              tRun('materi pembelajaran; ', { bold: true, size: SIZE_BODY, color: BLUE_TEXT }),
              tRun('konteks/ukuran', { bold: true, size: SIZE_BODY, color: GREEN_TEXT }),
            ]),
          ],
          { widthTwips: PORTRAIT_CONTENT_WIDTH, colSpan: 4 },
        ),
      ],
    }),
    new TableRow({
      cantSplit: true,
      children: [
        cell([pText('Bahan Kajian', { bold: true, size: SIZE_BODY, align: AlignmentType.CENTER })], {
          widthTwips: PORTRAIT_CONTENT_WIDTH,
          colSpan: 4,
          shading: GREEN_HEADER,
        }),
      ],
    }),
    new TableRow({
      cantSplit: true,
      children: [
        cell(
          doc.bahanKajian.map((bk, idx) =>
            pText(`${idx + 1})  ${bk}`, { size: SIZE_BODY, spaceBefore: 10, spaceAfter: 15 }),
          ),
          { widthTwips: PORTRAIT_CONTENT_WIDTH, colSpan: 4 },
        ),
      ],
    }),
    new TableRow({
      cantSplit: true,
      children: [
        cell(
          [
            pText('Deskripsi Singkat Mata Kuliah:', {
              bold: true,
              size: SIZE_BODY,
              align: AlignmentType.CENTER,
            }),
          ],
          { widthTwips: PORTRAIT_CONTENT_WIDTH, colSpan: 4, shading: GREEN_HEADER },
        ),
      ],
    }),
    new TableRow({
      cantSplit: true,
      children: [
        cell(
          [
            pText(doc.deskripsiSingkat || '-', {
              size: SIZE_BODY,
              align: AlignmentType.JUSTIFIED,
            }),
          ],
          { widthTwips: PORTRAIT_CONTENT_WIDTH, colSpan: 4 },
        ),
      ],
    }),
  ];

  out.push(
    new Table({
      width: { size: PORTRAIT_CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: [cp1, cp2, cp3, cp4],
      borders: TABLE_BORDERS_BLACK,
      rows: cpRows,
    }),
  );

  // C. DOSEN PENGAMPU
  out.push(sectionTitle('C. DOSEN PENGAMPU'));
  const anggotaList = doc.dosenPengampu.anggota.length > 0 ? doc.dosenPengampu.anggota : ['-'];
  out.push(
    new Table({
      width: { size: PORTRAIT_CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: [idL, idColon, idVal],
      borders: TABLE_BORDERS_TERRACOTTA,
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            cell([pText('Koordinator Mata Kuliah', { size: SIZE_BODY })], { widthTwips: idL }),
            cell([pText(':', { size: SIZE_BODY, align: AlignmentType.CENTER })], {
              widthTwips: idColon,
              margins: { top: 30, bottom: 30, left: 20, right: 20 },
            }),
            cell([pText(doc.dosenPengampu.koordinator || '-', { size: SIZE_BODY })], {
              widthTwips: idVal,
            }),
          ],
        }),
        ...anggotaList.map(
          (nama, idx) =>
            new TableRow({
              cantSplit: true,
              children: [
                cell([pText(idx === 0 ? 'Anggota' : '', { size: SIZE_BODY })], { widthTwips: idL }),
                cell([pText(idx === 0 ? ':' : '', { size: SIZE_BODY, align: AlignmentType.CENTER })], {
                  widthTwips: idColon,
                  margins: { top: 30, bottom: 30, left: 20, right: 20 },
                }),
                cell(
                  [
                    pText(nama === '-' && anggotaList.length === 1 ? '-' : `${idx + 1}. ${nama}`, {
                      size: SIZE_BODY,
                    }),
                  ],
                  { widthTwips: idVal },
                ),
              ],
            }),
        ),
      ],
    }),
  );

  // D. PUSTAKA
  out.push(sectionTitle('D. PUSTAKA'));
  out.push(
    new Table({
      width: { size: PORTRAIT_CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: [idL, idColon, idVal],
      borders: TABLE_BORDERS_TERRACOTTA,
      rows: [
        new TableRow({
          children: [
            cell([pText('Utama', { size: SIZE_BODY })], { widthTwips: idL }),
            cell([pText(':', { size: SIZE_BODY, align: AlignmentType.CENTER })], {
              widthTwips: idColon,
              margins: { top: 30, bottom: 30, left: 20, right: 20 },
            }),
            cell(
              doc.pustaka.utama.length > 0
                ? doc.pustaka.utama.map((p, i) =>
                    pText(`${i + 1}. ${p.kode ? `[${p.kode}] ` : ''}${p.referensi}`, {
                      size: SIZE_BODY,
                      spaceBefore: 10,
                      spaceAfter: 15,
                    }),
                  )
                : [pText('-', { size: SIZE_BODY })],
              { widthTwips: idVal },
            ),
          ],
        }),
        new TableRow({
          children: [
            cell([pText('Pendukung', { size: SIZE_BODY })], { widthTwips: idL }),
            cell([pText(':', { size: SIZE_BODY, align: AlignmentType.CENTER })], {
              widthTwips: idColon,
              margins: { top: 30, bottom: 30, left: 20, right: 20 },
            }),
            cell(
              doc.pustaka.pendukung.length > 0
                ? doc.pustaka.pendukung.map((p, i) =>
                    pText(`${i + 1}. ${p.kode ? `[${p.kode}] ` : ''}${p.referensi}`, {
                      size: SIZE_BODY,
                      spaceBefore: 10,
                      spaceAfter: 15,
                    }),
                  )
                : [pText('-', { size: SIZE_BODY })],
              { widthTwips: idVal },
            ),
          ],
        }),
      ],
    }),
  );

  // E. PENILAIAN
  out.push(sectionTitle('E. PENILAIAN'));
  const penCount = Math.max(1, doc.penilaian.length);
  const penColWidths = colWidthsFromPcts(
    PORTRAIT_CONTENT_WIDTH,
    doc.penilaian.map((_, i) => (i === penCount - 1 ? 100 - Math.floor(100 / penCount) * (penCount - 1) : Math.floor(100 / penCount))),
  );
  const letters = 'abcdefghij';
  out.push(
    new Table({
      width: { size: PORTRAIT_CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: penColWidths,
      borders: TABLE_BORDERS_BLACK,
      rows: [
        new TableRow({
          cantSplit: true,
          children: doc.penilaian.map((p, idx) =>
            cell(
              [
                pRuns([
                  tRun(`${letters[idx] ?? idx + 1}. `, { italics: true, size: SIZE_BODY }),
                  tRun(`${p.komponen} `, {
                    italics: /soft\s*skill/i.test(p.komponen),
                    size: SIZE_BODY,
                  }),
                  tRun(`: ${p.bobot}%`, { bold: true, size: SIZE_BODY }),
                ]),
              ],
              { widthTwips: penColWidths[idx] },
            ),
          ),
        }),
      ],
    }),
  );

  // F. JADWAL KONSULTASI
  out.push(sectionTitle('F. JADWAL KONSULTASI'));
  const jkWidth = Math.floor(PORTRAIT_CONTENT_WIDTH * 0.42);
  const [jk1, jk2] = colWidthsFromPcts(jkWidth, [50, 50]);
  out.push(
    new Table({
      width: { size: jkWidth, type: WidthType.DXA },
      columnWidths: [jk1, jk2],
      borders: TABLE_BORDERS_BLACK,
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            cell([pText('Hari', { bold: true, size: SIZE_BODY, align: AlignmentType.CENTER })], {
              widthTwips: jk1,
              shading: GREEN_HEADER,
            }),
            cell([pText('Jam', { bold: true, size: SIZE_BODY, align: AlignmentType.CENTER })], {
              widthTwips: jk2,
              shading: GREEN_HEADER,
            }),
          ],
        }),
        ...doc.jadwalKonsultasi.map(
          (jk) =>
            new TableRow({
              cantSplit: true,
              children: [
                cell(
                  [
                    pText(jk.hari, {
                      bold: true,
                      underline: true,
                      size: SIZE_BODY,
                      align: AlignmentType.CENTER,
                    }),
                  ],
                  { widthTwips: jk1 },
                ),
                cell(
                  [
                    pText(jk.jam, {
                      bold: true,
                      underline: true,
                      size: SIZE_BODY,
                      align: AlignmentType.CENTER,
                    }),
                  ],
                  { widthTwips: jk2 },
                ),
              ],
            }),
        ),
      ],
    }),
  );

  // G. SANKSI
  out.push(sectionTitle('G. SANKSI'));
  out.push(
    new Table({
      width: { size: PORTRAIT_CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: [PORTRAIT_CONTENT_WIDTH],
      borders: TABLE_BORDERS_BLACK,
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            cell(
              doc.sanksi.map((s, idx) =>
                pText(`${idx + 1}.  ${s}`, { size: SIZE_BODY, spaceBefore: 10, spaceAfter: 20 }),
              ),
              { widthTwips: PORTRAIT_CONTENT_WIDTH },
            ),
          ],
        }),
      ],
    }),
  );

  // H. TABEL KULIAH, POKOK BAHASAN DAN TUGAS MEMBACA
  out.push(new Paragraph({ children: [new PageBreak()] }));
  out.push(sectionTitle('H. TABEL KULIAH, POKOK BAHASAN DAN TUGAS MEMBACA'));
  const [tk1, tk2, tk3, tk4] = colWidthsFromPcts(PORTRAIT_CONTENT_WIDTH, [12, 44, 24, 20]);
  const soalSpans = computeKuliahSoalSpans(doc.tabelKuliah);

  out.push(
    new Table({
      width: { size: PORTRAIT_CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: [tk1, tk2, tk3, tk4],
      borders: TABLE_BORDERS_BLACK,
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            cell(
              [
                pText('Pertemuan', {
                  bold: true,
                  size: SIZE_SMALL,
                  align: AlignmentType.CENTER,
                  spaceAfter: 5,
                }),
                pText('Ke-', { bold: true, size: SIZE_SMALL, align: AlignmentType.CENTER }),
              ],
              { widthTwips: tk1, rowSpan: 2, shading: GREEN_HEADER, vAlign: 'center' },
            ),
            cell(
              [
                pText('POKOK', {
                  bold: true,
                  size: SIZE_SMALL,
                  align: AlignmentType.CENTER,
                  spaceAfter: 5,
                }),
                pText('BAHASAN', { bold: true, size: SIZE_SMALL, align: AlignmentType.CENTER }),
              ],
              { widthTwips: tk2, rowSpan: 2, shading: GREEN_HEADER, vAlign: 'center' },
            ),
            cell([pText('TUGAS', { bold: true, size: SIZE_SMALL, align: AlignmentType.CENTER })], {
              widthTwips: tk3 + tk4,
              colSpan: 2,
              shading: GREEN_HEADER,
              vAlign: 'center',
            }),
          ],
        }),
        new TableRow({
          tableHeader: true,
          children: [
            cell(
              [pText('Membaca *', { bold: true, size: SIZE_SMALL, align: AlignmentType.CENTER })],
              { widthTwips: tk3, shading: GREEN_HEADER, vAlign: 'center' },
            ),
            cell([pText('Soal', { bold: true, size: SIZE_SMALL, align: AlignmentType.CENTER })], {
              widthTwips: tk4,
              shading: GREEN_HEADER,
              vAlign: 'center',
            }),
          ],
        }),
        ...doc.tabelKuliah.map((row, idx) => {
          if (row.tipe !== 'kuliah') {
            return new TableRow({
              cantSplit: true,
              children: [
                cell(
                  [
                    pText(`${row.pertemuanKe}. ${row.pokokBahasan}`, {
                      bold: true,
                      size: SIZE_SMALL,
                      align: AlignmentType.CENTER,
                    }),
                  ],
                  { widthTwips: PORTRAIT_CONTENT_WIDTH, colSpan: 4 },
                ),
              ],
            });
          }
          const rowCells: TableCell[] = [
            cell(
              [pText(row.pertemuanKe, { size: SIZE_SMALL, align: AlignmentType.CENTER })],
              { widthTwips: tk1 },
            ),
            cell([pText(row.pokokBahasan, { size: SIZE_SMALL })], { widthTwips: tk2 }),
            cell([pText(row.tugasMembaca, { size: SIZE_SMALL })], { widthTwips: tk3 }),
          ];
          if (soalSpans[idx] > 0) {
            rowCells.push(
              cell(
                [pText(row.soal, { size: SIZE_SMALL, align: AlignmentType.CENTER })],
                { widthTwips: tk4, rowSpan: soalSpans[idx] },
              ),
            );
          }
          return new TableRow({ cantSplit: true, children: rowCells });
        }),
      ],
    }),
  );

  out.push(
    pText(
      'Ket*: Dapat diisi lebih dari 1 sesuai dengan kebutuhan, dimana pilihan sesuai dengan banyaknya pustaka yang dicantumkan pada Bagian C.',
      { italics: true, size: SIZE_SMALL, spaceBefore: 80, spaceAfter: 40 },
    ),
  );

  return out;
}

function buildSectionLandscapeSap(doc: RpsDocument): (Paragraph | Table)[] {
  const out: (Paragraph | Table)[] = [];
  const subCpmkByKode = new Map(doc.subCpmkList.map((s) => [s.kode.trim(), s]));
  const sapWidths = colWidthsFromPcts(LANDSCAPE_CONTENT_WIDTH, [
    6, 15, 18, 14, 13, 10, 6, 12, 6,
  ]);
  const [wNo, wSub, wInd, wBtk, wLur, wDar, wWkt, wMat, wBob] = sapWidths;

  const sapGroupBlock = (group: SapGroup, index: number) => {
    if (index > 0) {
      out.push(new Paragraph({ children: [new PageBreak()] }));
    }
    if (index === 0) {
      out.push(sectionTitle('I. SATUAN ACARA PENGAJARAN'));
    }

    out.push(
      pRuns(
        [
          tRun('Pokok Bahasan            : ', { bold: true, size: SIZE_BODY }),
          tRun(group.pokokBahasan, { size: SIZE_BODY }),
        ],
        { spaceBefore: 20, spaceAfter: 20 },
      ),
    );
    out.push(pText('Capaian Pembelajaran  :', { bold: true, size: SIZE_BODY, spaceBefore: 10, spaceAfter: 20 }));
    group.capaianPembelajaran.forEach((cp, i) => {
      out.push(pText(`${i + 1}.  ${cp}`, { size: SIZE_BODY, spaceBefore: 5, spaceAfter: 15 }));
    });
    out.push(pText('', { size: 10, spaceBefore: 20, spaceAfter: 20 }));

    out.push(
      new Table({
        width: { size: LANDSCAPE_CONTENT_WIDTH, type: WidthType.DXA },
        columnWidths: sapWidths,
        borders: TABLE_BORDERS_BLACK,
        rows: [
          new TableRow({
            tableHeader: true,
            children: [
              cell(
                [
                  pText('No.', { bold: true, size: SIZE_SAP, align: AlignmentType.CENTER, spaceAfter: 5 }),
                  pText('Pertemuan', { bold: true, size: SIZE_SAP, align: AlignmentType.CENTER }),
                ],
                { widthTwips: wNo, rowSpan: 2, shading: GOLD_HEADER, vAlign: 'center' },
              ),
              cell(
                [
                  pText('Sub-CPMK', { bold: true, size: SIZE_SAP, align: AlignmentType.CENTER, spaceAfter: 5 }),
                  pText('(Kemampuan akhir tiap tahapan belajar)', {
                    size: SIZE_SAP,
                    align: AlignmentType.CENTER,
                  }),
                ],
                { widthTwips: wSub, rowSpan: 2, shading: GOLD_HEADER, vAlign: 'center' },
              ),
              cell(
                [pText('Penilaian', { bold: true, size: SIZE_SAP, align: AlignmentType.CENTER })],
                { widthTwips: wInd + wBtk, colSpan: 2, shading: GOLD_HEADER, vAlign: 'center' },
              ),
              cell(
                [
                  pText('Bentuk Pembelajaran, Metode Pembelajaran,', {
                    bold: true,
                    size: SIZE_SAP,
                    align: AlignmentType.CENTER,
                    spaceAfter: 5,
                  }),
                  pText('Penugasan Mahasiswa', {
                    bold: true,
                    size: SIZE_SAP,
                    align: AlignmentType.CENTER,
                  }),
                ],
                { widthTwips: wLur + wDar, colSpan: 2, shading: GOLD_HEADER, vAlign: 'center' },
              ),
              cell(
                [
                  pText('Alokasi', { bold: true, size: SIZE_SAP, align: AlignmentType.CENTER, spaceAfter: 5 }),
                  pText('Waktu', { bold: true, size: SIZE_SAP, align: AlignmentType.CENTER }),
                ],
                { widthTwips: wWkt, rowSpan: 2, shading: GOLD_HEADER, vAlign: 'center' },
              ),
              cell(
                [
                  pText('Materi Pembelajaran', {
                    bold: true,
                    size: SIZE_SAP,
                    align: AlignmentType.CENTER,
                    spaceAfter: 5,
                  }),
                  pText('[Rujukan]', {
                    bold: true,
                    size: SIZE_SAP,
                    color: BLUE_TEXT,
                    align: AlignmentType.CENTER,
                  }),
                ],
                { widthTwips: wMat, rowSpan: 2, shading: GOLD_HEADER, vAlign: 'center' },
              ),
              cell(
                [
                  pText('Bobot', { bold: true, size: SIZE_SAP, align: AlignmentType.CENTER, spaceAfter: 5 }),
                  pText('Penilaian', { bold: true, size: SIZE_SAP, align: AlignmentType.CENTER, spaceAfter: 5 }),
                  pText('(%)', { bold: true, size: SIZE_SAP, align: AlignmentType.CENTER }),
                ],
                { widthTwips: wBob, rowSpan: 2, shading: GOLD_HEADER, vAlign: 'center' },
              ),
            ],
          }),
          new TableRow({
            tableHeader: true,
            children: [
              cell([pText('Indikator', { bold: true, size: SIZE_SAP, align: AlignmentType.CENTER })], {
                widthTwips: wInd,
                shading: GOLD_HEADER,
                vAlign: 'center',
              }),
              cell(
                [pText('Bentuk & Kriteria', { bold: true, size: SIZE_SAP, align: AlignmentType.CENTER })],
                { widthTwips: wBtk, shading: GOLD_HEADER, vAlign: 'center' },
              ),
              cell(
                [
                  pRuns(
                    [
                      tRun('Luring ', { bold: true, size: SIZE_SAP }),
                      tRun('(Offline)', { bold: true, italics: true, size: SIZE_SAP }),
                    ],
                    { align: AlignmentType.CENTER },
                  ),
                ],
                { widthTwips: wLur, shading: GOLD_HEADER, vAlign: 'center' },
              ),
              cell(
                [
                  pRuns(
                    [
                      tRun('Daring ', { bold: true, size: SIZE_SAP }),
                      tRun('(Online)', { bold: true, italics: true, size: SIZE_SAP }),
                    ],
                    { align: AlignmentType.CENTER },
                  ),
                ],
                { widthTwips: wDar, shading: GOLD_HEADER, vAlign: 'center' },
              ),
            ],
          }),
          new TableRow({
            tableHeader: true,
            children: sapWidths.map((w, colIdx) =>
              cell(
                [pText(`(${colIdx + 1})`, { bold: true, size: SIZE_SAP, align: AlignmentType.CENTER })],
                {
                  widthTwips: w,
                  shading: GOLD_HEADER,
                  vAlign: 'center',
                  margins: { top: 20, bottom: 20, left: 40, right: 40 },
                },
              ),
            ),
          }),
          ...group.pertemuan.map((p) => {
            const subParas = p.subCpmkList.map((subKode, i) => {
              const found = subCpmkByKode.get(subKode.trim());
              return pText(`${i + 1}. [${subKode}] ${found?.deskripsi || ''}`, {
                size: SIZE_SAP,
                spaceAfter: 20,
              });
            });

            const indikatorParas = p.indikator
              .filter(Boolean)
              .map((ind, i) => pText(`${i + 1}. ${ind}`, { size: SIZE_SAP, spaceAfter: 15 }));

            const bentukKriteriaParas: Paragraph[] = [
              pText('Bentuk:', { bold: true, color: BLUE_TEXT, size: SIZE_SAP, spaceAfter: 10 }),
              ...p.bentukPenilaian
                .filter(Boolean)
                .map((bp, i) => pText(`${i + 1}. ${bp}`, { size: SIZE_SAP, spaceAfter: 10 })),
              pText('Kriteria:', {
                bold: true,
                color: BLUE_TEXT,
                size: SIZE_SAP,
                spaceBefore: 35,
                spaceAfter: 10,
              }),
              ...p.kriteriaPenilaian
                .filter(Boolean)
                .map((kr, i) => pText(`${i + 1}. ${kr}`, { size: SIZE_SAP, spaceAfter: 10 })),
            ];

            const luringParas: Paragraph[] = [
              pText('Bentuk Pembelajaran:', { bold: true, color: BLUE_TEXT, size: SIZE_SAP, spaceAfter: 5 }),
              pText(p.luringBentuk || '-', { bold: true, size: SIZE_SAP, spaceAfter: 25 }),
              pText('Metode Pembelajaran:', { bold: true, color: BLUE_TEXT, size: SIZE_SAP, spaceAfter: 5 }),
              pText(p.luringMetode || '-', { bold: true, size: SIZE_SAP, spaceAfter: 25 }),
              pText('Penugasan:', { bold: true, color: BLUE_TEXT, size: SIZE_SAP, spaceAfter: 5 }),
              pText(p.luringPenugasan || '-', { bold: true, size: SIZE_SAP }),
            ];

            const daringParas: Paragraph[] = [
              pText('Bentuk Pembelajaran:', { bold: true, color: BLUE_TEXT, size: SIZE_SAP, spaceAfter: 5 }),
              pText(p.daringBentuk || '-', { size: SIZE_SAP, spaceAfter: 25 }),
              pText('Metode Pembelajaran:', { bold: true, color: BLUE_TEXT, size: SIZE_SAP, spaceAfter: 5 }),
              pText(p.daringMetode || '-', { size: SIZE_SAP, spaceAfter: 25 }),
              pText('Penugasan:', { bold: true, color: BLUE_TEXT, size: SIZE_SAP, spaceAfter: 5 }),
              pText(p.daringPenugasan || '-', { size: SIZE_SAP }),
            ];

            const materiItems = p.materiPembelajaran.filter(Boolean);
            const materiParas: Paragraph[] = [
              pText('Materi Pembelajaran:', { bold: true, color: BLUE_TEXT, size: SIZE_SAP, spaceAfter: 10 }),
              ...(materiItems.length === 1 && materiItems[0] === '-'
                ? [pText('-', { size: SIZE_SAP, spaceAfter: 25 })]
                : materiItems.map((m, i) =>
                    pText(`${i + 1}. ${m}`, { size: SIZE_SAP, spaceAfter: 10 }),
                  )),
              pText('Rujukan:', {
                bold: true,
                color: BLUE_TEXT,
                size: SIZE_SAP,
                spaceBefore: 25,
                spaceAfter: 5,
              }),
              pText(p.rujukan || '-', { size: SIZE_SAP }),
            ];

            return new TableRow({
              cantSplit: true,
              children: [
                cell([pText(p.nomorPertemuan, { size: SIZE_SAP, align: AlignmentType.CENTER })], {
                  widthTwips: wNo,
                }),
                cell(subParas.length > 0 ? subParas : [pText('-', { size: SIZE_SAP })], {
                  widthTwips: wSub,
                }),
                cell(
                  indikatorParas.length > 0 ? indikatorParas : [pText('-', { size: SIZE_SAP })],
                  { widthTwips: wInd },
                ),
                cell(bentukKriteriaParas, { widthTwips: wBtk }),
                cell(luringParas, { widthTwips: wLur }),
                cell(daringParas, { widthTwips: wDar }),
                cell([pText(p.alokasiWaktu, { size: SIZE_SAP, align: AlignmentType.CENTER })], {
                  widthTwips: wWkt,
                }),
                cell(materiParas, { widthTwips: wMat }),
                cell(
                  [pText(`${p.bobotPenilaian}%`, { bold: true, size: SIZE_SAP, align: AlignmentType.CENTER })],
                  { widthTwips: wBob },
                ),
              ],
            });
          }),
        ],
      }),
    );
  };

  doc.sapGroups.forEach((group, idx) => sapGroupBlock(group, idx));

  // Pengesahan on its own landscape page
  out.push(new Paragraph({ children: [new PageBreak()] }));
  const signWidths = colWidthsFromPcts(LANDSCAPE_CONTENT_WIDTH, [25, 25, 25, 25]);
  const signList = [
    { label: 'Disiapkan Oleh,', person: doc.pengesahan.disiapkan },
    { label: 'Diperiksa Oleh,', person: doc.pengesahan.diperiksa },
    { label: 'Disetujui Oleh,', person: doc.pengesahan.disetujui },
    { label: 'Disahkan Oleh,', person: doc.pengesahan.disahkan },
  ];

  out.push(
    new Table({
      width: { size: LANDSCAPE_CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: signWidths,
      borders: TABLE_BORDERS_BLACK,
      rows: [
        new TableRow({
          cantSplit: true,
          children: signList.map((s, idx) =>
            cell([pText(s.label, { bold: true, size: SIZE_BODY, align: AlignmentType.CENTER })], {
              widthTwips: signWidths[idx],
              shading: GREEN_HEADER,
            }),
          ),
        }),
        new TableRow({
          cantSplit: true,
          children: signList.map((s, idx) =>
            cell(
              [
                pText('', { spaceBefore: 360, spaceAfter: 360 }),
                pText(s.person.nama || '-', {
                  bold: true,
                  underline: true,
                  size: SIZE_BODY,
                  align: AlignmentType.CENTER,
                  spaceAfter: 15,
                }),
                pText(s.person.jabatan, {
                  size: SIZE_BODY,
                  align: AlignmentType.CENTER,
                }),
              ],
              { widthTwips: signWidths[idx], vAlign: 'bottom' },
            ),
          ),
        }),
      ],
    }),
  );

  return out;
}

function buildTugasMappingTableRows(
  rows: TugasPemetaanRow[],
  widths: [number, number, number, number, number],
): TableRow[] {
  const [tw1, tw2, tw3, tw4, tw5] = widths;
  const cpmkSpans = computeConsecutiveSpans(rows.map((r) => r.cpmk.trim()));
  const cplSpans = computeConsecutiveSpans(rows.map((r) => `${r.cpmk.trim()}::${r.cpl.trim()}`));
  const kriteriaSpans = computeConsecutiveSpans(
    rows.map((r) => `${r.cpmk.trim()}::${r.kriteria.trim()}`),
  );

  return rows.map((row, idx) => {
    const rowCells: TableCell[] = [];
    if (cpmkSpans[idx] > 0) {
      rowCells.push(
        cell([pText(row.cpmk, { size: SIZE_SMALL, align: AlignmentType.CENTER })], {
          widthTwips: tw1,
          rowSpan: cpmkSpans[idx],
          vAlign: 'center',
        }),
      );
    }
    rowCells.push(
      cell([pText(row.subCpmk, { size: SIZE_SMALL, align: AlignmentType.CENTER })], {
        widthTwips: tw2,
        vAlign: 'center',
      }),
    );
    if (cplSpans[idx] > 0) {
      rowCells.push(
        cell([pText(row.cpl, { size: SIZE_SMALL, align: AlignmentType.CENTER })], {
          widthTwips: tw3,
          rowSpan: cplSpans[idx],
          vAlign: 'center',
        }),
      );
    }
    rowCells.push(
      cell([pText(`${row.bobot}%`, { size: SIZE_SMALL, align: AlignmentType.CENTER })], {
        widthTwips: tw4,
        vAlign: 'center',
      }),
    );
    if (kriteriaSpans[idx] > 0) {
      rowCells.push(
        cell([pRuns(buildTextWithRubrikLinks(row.kriteria, SIZE_SMALL))], {
          widthTwips: tw5,
          rowSpan: kriteriaSpans[idx],
          vAlign: 'top',
        }),
      );
    }
    return new TableRow({ cantSplit: true, children: rowCells });
  });
}

function buildSectionPortraitTugasRubrikLampiran(doc: RpsDocument): (Paragraph | Table)[] {
  const out: (Paragraph | Table)[] = [];

  // RENCANA TUGAS DAN PENILAIAN
  if (doc.rencanaTugas.length > 0) {
    out.push(sectionTitle('RENCANA TUGAS DAN PENILAIAN'));
    const [tw1, tw2, tw3, tw4, tw5] = colWidthsFromPcts(PORTRAIT_CONTENT_WIDTH, [
      13, 17, 10, 12, 48,
    ]);

    for (const tugas of doc.rencanaTugas) {
      out.push(pText('', { size: 10, spaceBefore: 40, spaceAfter: 30 }));
      const tableRows: TableRow[] = [
        new TableRow({
          cantSplit: true,
          children: [
            cell([pText(tugas.judul, { bold: true, size: SIZE_SMALL })], {
              widthTwips: tw1 + tw2 + tw3,
              colSpan: 3,
              shading: TUGAS_BAR,
            }),
            cell([pText(tugas.pertemuanKe, { bold: true, size: SIZE_SMALL })], {
              widthTwips: tw4 + tw5,
              colSpan: 2,
              shading: TUGAS_BAR,
            }),
          ],
        }),
        new TableRow({
          cantSplit: true,
          children: [
            cell([pText('Capaian Pembelajaran Mata Kuliah', { bold: true, size: SIZE_SMALL })], {
              widthTwips: PORTRAIT_CONTENT_WIDTH,
              colSpan: 5,
              shading: TUGAS_SUBHEADER,
            }),
          ],
        }),
        new TableRow({
          cantSplit: true,
          children: [
            cell([pText('CPMK', { bold: true, size: SIZE_SMALL, align: AlignmentType.CENTER })], {
              widthTwips: tw1,
            }),
            cell([pText('Sub-CPMK', { bold: true, size: SIZE_SMALL, align: AlignmentType.CENTER })], {
              widthTwips: tw2,
            }),
            cell([pText('CPL', { bold: true, size: SIZE_SMALL, align: AlignmentType.CENTER })], {
              widthTwips: tw3,
            }),
            cell(
              [pText('Bobot Nilai*', { bold: true, size: SIZE_SMALL, align: AlignmentType.CENTER })],
              { widthTwips: tw4 },
            ),
            cell(
              [
                pText('Kriteria Penilaian', {
                  bold: true,
                  size: SIZE_SMALL,
                  align: AlignmentType.CENTER,
                }),
              ],
              { widthTwips: tw5 },
            ),
          ],
        }),
        ...buildTugasMappingTableRows(tugas.pemetaanCpmk, [tw1, tw2, tw3, tw4, tw5]),
      ];

      if (tugas.pemetaanSoftSkill.length > 0) {
        tableRows.push(
          new TableRow({
            cantSplit: true,
            children: [
              cell(
                [
                  pRuns([
                    tRun('Soft Skill ', { bold: true, italics: true, size: SIZE_SMALL }),
                    tRun('Kecirian MDP yang menyertai', { bold: true, size: SIZE_SMALL }),
                  ]),
                ],
                { widthTwips: PORTRAIT_CONTENT_WIDTH, colSpan: 5 },
              ),
            ],
          }),
          new TableRow({
            cantSplit: true,
            children: [
              cell([pText('CPMK', { bold: true, size: SIZE_SMALL, align: AlignmentType.CENTER })], {
                widthTwips: tw1,
              }),
              cell([pText('Sub-CPMK', { bold: true, size: SIZE_SMALL, align: AlignmentType.CENTER })], {
                widthTwips: tw2,
              }),
              cell([pText('CPL', { bold: true, size: SIZE_SMALL, align: AlignmentType.CENTER })], {
                widthTwips: tw3,
              }),
              cell(
                [pText('Bobot Nilai*', { bold: true, size: SIZE_SMALL, align: AlignmentType.CENTER })],
                { widthTwips: tw4 },
              ),
              cell(
                [
                  pText('Kriteria Penilaian', {
                    bold: true,
                    size: SIZE_SMALL,
                    align: AlignmentType.CENTER,
                  }),
                ],
                { widthTwips: tw5 },
              ),
            ],
          }),
          ...buildTugasMappingTableRows(tugas.pemetaanSoftSkill, [tw1, tw2, tw3, tw4, tw5]),
        );
      }

      tableRows.push(
        new TableRow({
          cantSplit: true,
          children: [
            cell(
              [
                pText('Keterangan:', {
                  italics: true,
                  size: SIZE_SAP,
                  align: AlignmentType.RIGHT,
                  spaceAfter: 5,
                }),
                pText('Bobot nilai dari 100% penilaian mata kuliah ini *', {
                  italics: true,
                  size: SIZE_SAP,
                  align: AlignmentType.RIGHT,
                }),
              ],
              { widthTwips: PORTRAIT_CONTENT_WIDTH, colSpan: 5 },
            ),
          ],
        }),
        new TableRow({
          cantSplit: true,
          children: [
            cell([pText('Deskripsi Tugas', { bold: true, size: SIZE_SMALL })], {
              widthTwips: PORTRAIT_CONTENT_WIDTH,
              colSpan: 5,
              shading: TUGAS_SUBHEADER,
            }),
          ],
        }),
        new TableRow({
          children: [
            cell(
              tugas.deskripsiTugas.map((d, i) =>
                pText(`${i + 1}.  ${d}`, { size: SIZE_SMALL, spaceBefore: 10, spaceAfter: 15 }),
              ),
              { widthTwips: PORTRAIT_CONTENT_WIDTH, colSpan: 5 },
            ),
          ],
        }),
      );

      out.push(
        new Table({
          width: { size: PORTRAIT_CONTENT_WIDTH, type: WidthType.DXA },
          columnWidths: [tw1, tw2, tw3, tw4, tw5],
          borders: TABLE_BORDERS_BLACK,
          rows: tableRows,
        }),
      );
    }
  }

  // INSTRUMEN PENILAIAN (Tabel R1 - R8)
  if (doc.rubrikPenilaian.length > 0) {
    if (doc.rencanaTugas.length > 0) {
      out.push(new Paragraph({ children: [new PageBreak()] }));
    }
    out.push(sectionTitle('INSTRUMEN PENILAIAN', true));

    for (const rubrik of doc.rubrikPenilaian) {
      out.push(
        pText(`${rubrik.kode} ${rubrik.judul}`, {
          bold: true,
          size: SIZE_BODY,
          spaceBefore: 100,
          spaceAfter: 40,
        }),
      );

      if (rubrik.tipe === 'checklist-4' && rubrik.itemsChecklist) {
        const wChecklist = colWidthsFromPcts(PORTRAIT_CONTENT_WIDTH, [6, 50, 11, 11, 11, 11]);
        const [wc1, wc2, wc3, wc4, wc5, wc6] = wChecklist;
        out.push(
          new Table({
            width: { size: PORTRAIT_CONTENT_WIDTH, type: WidthType.DXA },
            columnWidths: wChecklist,
            borders: TABLE_BORDERS_BLACK,
            rows: [
              new TableRow({
                tableHeader: true,
                children: [
                  cell([pText('No', { bold: true, size: SIZE_SMALL, align: AlignmentType.CENTER })], {
                    widthTwips: wc1,
                    rowSpan: 2,
                    shading: GOLD_HEADER,
                    vAlign: 'center',
                  }),
                  cell(
                    [
                      pText('Aspek Penilaian', {
                        bold: true,
                        size: SIZE_SMALL,
                        align: AlignmentType.CENTER,
                      }),
                    ],
                    { widthTwips: wc2, rowSpan: 2, shading: GOLD_HEADER, vAlign: 'center' },
                  ),
                  cell(
                    [
                      pText('Skor Penilaian', {
                        bold: true,
                        size: SIZE_SMALL,
                        align: AlignmentType.CENTER,
                      }),
                    ],
                    { widthTwips: wc3 + wc4 + wc5 + wc6, colSpan: 4, shading: GOLD_HEADER },
                  ),
                ],
              }),
              new TableRow({
                tableHeader: true,
                children: [
                  cell(
                    [
                      pText('(1)', { bold: true, size: SIZE_SAP, align: AlignmentType.CENTER, spaceAfter: 5 }),
                      pText('Jarang dilakukan', { bold: true, size: SIZE_SAP, align: AlignmentType.CENTER }),
                    ],
                    { widthTwips: wc3, shading: GOLD_HEADER, vAlign: 'center' },
                  ),
                  cell(
                    [
                      pText('(2)', { bold: true, size: SIZE_SAP, align: AlignmentType.CENTER, spaceAfter: 5 }),
                      pText('Kadang-kadang dilakukan', {
                        bold: true,
                        size: SIZE_SAP,
                        align: AlignmentType.CENTER,
                      }),
                    ],
                    { widthTwips: wc4, shading: GOLD_HEADER, vAlign: 'center' },
                  ),
                  cell(
                    [
                      pText('(3)', { bold: true, size: SIZE_SAP, align: AlignmentType.CENTER, spaceAfter: 5 }),
                      pText('Sering dilakukan', { bold: true, size: SIZE_SAP, align: AlignmentType.CENTER }),
                    ],
                    { widthTwips: wc5, shading: GOLD_HEADER, vAlign: 'center' },
                  ),
                  cell(
                    [
                      pText('(4)', { bold: true, size: SIZE_SAP, align: AlignmentType.CENTER, spaceAfter: 5 }),
                      pText('Selalu dilakukan', { bold: true, size: SIZE_SAP, align: AlignmentType.CENTER }),
                    ],
                    { widthTwips: wc6, shading: GOLD_HEADER, vAlign: 'center' },
                  ),
                ],
              }),
              ...rubrik.itemsChecklist.map(
                (item, i) =>
                  new TableRow({
                    cantSplit: true,
                    children: [
                      cell([pText(String(i + 1), { size: SIZE_SMALL, align: AlignmentType.CENTER })], {
                        widthTwips: wc1,
                      }),
                      cell([pText(item, { size: SIZE_SMALL })], { widthTwips: wc2 }),
                      cell([pText('', { size: SIZE_SMALL })], { widthTwips: wc3 }),
                      cell([pText('', { size: SIZE_SMALL })], { widthTwips: wc4 }),
                      cell([pText('', { size: SIZE_SMALL })], { widthTwips: wc5 }),
                      cell([pText('', { size: SIZE_SMALL })], { widthTwips: wc6 }),
                    ],
                  }),
              ),
            ],
          }),
        );
      } else if (rubrik.tipe === 'indikator-4' && rubrik.aspekIndikator) {
        const wInd = colWidthsFromPcts(PORTRAIT_CONTENT_WIDTH, [6, 22, 7, 65]);
        const [wi1, wi2, wi3, wi4] = wInd;
        out.push(
          new Table({
            width: { size: PORTRAIT_CONTENT_WIDTH, type: WidthType.DXA },
            columnWidths: wInd,
            borders: TABLE_BORDERS_BLACK,
            rows: [
              new TableRow({
                tableHeader: true,
                children: [
                  cell([pText('No.', { bold: true, size: SIZE_SMALL, align: AlignmentType.CENTER })], {
                    widthTwips: wi1,
                    shading: GOLD_HEADER,
                  }),
                  cell(
                    [
                      pText('Aspek Penilaian', {
                        bold: true,
                        size: SIZE_SMALL,
                        align: AlignmentType.CENTER,
                      }),
                    ],
                    { widthTwips: wi2, shading: GOLD_HEADER },
                  ),
                  cell([pText('Skor', { bold: true, size: SIZE_SMALL, align: AlignmentType.CENTER })], {
                    widthTwips: wi3,
                    shading: GOLD_HEADER,
                  }),
                  cell(
                    [pText('Indikator', { bold: true, size: SIZE_SMALL, align: AlignmentType.CENTER })],
                    { widthTwips: wi4, shading: GOLD_HEADER },
                  ),
                ],
              }),
              ...rubrik.aspekIndikator.flatMap((asp, i) => [
                new TableRow({
                  cantSplit: true,
                  children: [
                    cell(
                      [pText(String(i + 1), { size: SIZE_SMALL, align: AlignmentType.CENTER })],
                      { widthTwips: wi1, rowSpan: 4 },
                    ),
                    cell([pText(asp.aspek, { size: SIZE_SMALL })], { widthTwips: wi2, rowSpan: 4 }),
                    cell([pText('4', { size: SIZE_SMALL, align: AlignmentType.CENTER })], {
                      widthTwips: wi3,
                    }),
                    cell([pText(asp.indikatorSkor4, { size: SIZE_SMALL })], { widthTwips: wi4 }),
                  ],
                }),
                new TableRow({
                  cantSplit: true,
                  children: [
                    cell([pText('3', { size: SIZE_SMALL, align: AlignmentType.CENTER })], {
                      widthTwips: wi3,
                    }),
                    cell([pText(asp.indikatorSkor3, { size: SIZE_SMALL })], { widthTwips: wi4 }),
                  ],
                }),
                new TableRow({
                  cantSplit: true,
                  children: [
                    cell([pText('2', { size: SIZE_SMALL, align: AlignmentType.CENTER })], {
                      widthTwips: wi3,
                    }),
                    cell([pText(asp.indikatorSkor2, { size: SIZE_SMALL })], { widthTwips: wi4 }),
                  ],
                }),
                new TableRow({
                  cantSplit: true,
                  children: [
                    cell([pText('1', { size: SIZE_SMALL, align: AlignmentType.CENTER })], {
                      widthTwips: wi3,
                    }),
                    cell([pText(asp.indikatorSkor1, { size: SIZE_SMALL })], { widthTwips: wi4 }),
                  ],
                }),
              ]),
            ],
          }),
        );
      } else if (rubrik.tipe === 'matriks-5' && rubrik.aspekMatriks) {
        const wMat = colWidthsFromPcts(PORTRAIT_CONTENT_WIDTH, [40, 12, 12, 12, 12, 12]);
        const [wm1, wm2, wm3, wm4, wm5, wm6] = wMat;
        out.push(
          new Table({
            width: { size: PORTRAIT_CONTENT_WIDTH, type: WidthType.DXA },
            columnWidths: wMat,
            borders: TABLE_BORDERS_BLACK,
            rows: [
              new TableRow({
                tableHeader: true,
                children: [
                  cell(
                    [pText('Aspek', { bold: true, size: SIZE_SMALL, align: AlignmentType.CENTER })],
                    { widthTwips: wm1, rowSpan: 2, shading: GOLD_HEADER, vAlign: 'center' },
                  ),
                  cell(
                    [
                      pText('Skala Penilaian', {
                        bold: true,
                        size: SIZE_SMALL,
                        align: AlignmentType.CENTER,
                      }),
                    ],
                    { widthTwips: wm2 + wm3 + wm4 + wm5 + wm6, colSpan: 5, shading: GOLD_HEADER },
                  ),
                ],
              }),
              new TableRow({
                tableHeader: true,
                children: [
                  ['Sangat kurang', '(0-20)', wm2],
                  ['Kurang', '(21-40)', wm3],
                  ['Cukup', '(41-60)', wm4],
                  ['Baik', '(61-80)', wm5],
                  ['Sangat Baik', '(81-100)', wm6],
                ].map(([label, range, w]) =>
                  cell(
                    [
                      pText(String(label), {
                        bold: true,
                        size: SIZE_SAP,
                        align: AlignmentType.CENTER,
                        spaceAfter: 5,
                      }),
                      pText(String(range), { bold: true, size: SIZE_SAP, align: AlignmentType.CENTER }),
                    ],
                    { widthTwips: Number(w), shading: GOLD_HEADER, vAlign: 'center' },
                  ),
                ),
              }),
              ...rubrik.aspekMatriks.map(
                (asp) =>
                  new TableRow({
                    cantSplit: true,
                    children: [
                      cell([pText(asp.aspek, { size: SIZE_SMALL })], { widthTwips: wm1 }),
                      cell([pText('', { size: SIZE_SMALL })], { widthTwips: wm2 }),
                      cell([pText('', { size: SIZE_SMALL })], { widthTwips: wm3 }),
                      cell([pText('', { size: SIZE_SMALL })], { widthTwips: wm4 }),
                      cell([pText('', { size: SIZE_SMALL })], { widthTwips: wm5 }),
                      cell([pText('', { size: SIZE_SMALL })], { widthTwips: wm6 }),
                    ],
                  }),
              ),
            ],
          }),
        );
      }
    }
  }

  // LAMPIRAN
  out.push(new Paragraph({ children: [new PageBreak()] }));
  out.push(
    pText('LAMPIRAN', {
      bold: true,
      size: SIZE_SECTION,
      align: AlignmentType.CENTER,
      spaceBefore: 40,
      spaceAfter: 15,
    }),
  );
  out.push(
    pText('Riwayat Perubahan Rekaman (Diisi oleh Koordinator RPS)', {
      bold: true,
      italics: true,
      size: SIZE_BODY,
      align: AlignmentType.CENTER,
      spaceAfter: 80,
    }),
  );

  const wLamp = colWidthsFromPcts(PORTRAIT_CONTENT_WIDTH, [12, 24, 64]);
  const [wl1, wl2, wl3] = wLamp;
  out.push(
    new Table({
      width: { size: PORTRAIT_CONTENT_WIDTH, type: WidthType.DXA },
      columnWidths: wLamp,
      borders: TABLE_BORDERS_BLACK,
      rows: [
        new TableRow({
          tableHeader: true,
          children: [
            cell(
              [pText('Revisi Ke-', { bold: true, size: SIZE_SMALL, align: AlignmentType.CENTER })],
              { widthTwips: wl1 },
            ),
            cell(
              [pText('Tanggal Revisi', { bold: true, size: SIZE_SMALL, align: AlignmentType.CENTER })],
              { widthTwips: wl2 },
            ),
            cell(
              [pText('Uraian Revisi', { bold: true, size: SIZE_SMALL, align: AlignmentType.CENTER })],
              { widthTwips: wl3 },
            ),
          ],
        }),
        ...(doc.riwayatRevisi.length > 0
          ? doc.riwayatRevisi
          : [{ id: 'rev-0', revisiKe: '0', tanggalRevisi: '-', uraianRevisi: 'Terbitan pertama' }]
        ).map(
          (rev) =>
            new TableRow({
              cantSplit: true,
              children: [
                cell([pText(rev.revisiKe, { size: SIZE_SMALL, align: AlignmentType.CENTER })], {
                  widthTwips: wl1,
                }),
                cell([pText(rev.tanggalRevisi, { size: SIZE_SMALL, align: AlignmentType.CENTER })], {
                  widthTwips: wl2,
                }),
                cell([pText(rev.uraianRevisi, { size: SIZE_SMALL })], { widthTwips: wl3 }),
              ],
            }),
        ),
      ],
    }),
  );

  return out;
}

export async function buildRpsWordDocument(
  doc: RpsDocument,
  logoBytesOverride?: Uint8Array | null,
): Promise<Document> {
  const logoBytes = await loadLogoBytes(logoBytesOverride);

  const portraitHeader = buildKopHeader(doc, PORTRAIT_CONTENT_WIDTH, logoBytes);
  const landscapeHeader = buildKopHeader(doc, LANDSCAPE_CONTENT_WIDTH, logoBytes);

  return new Document({
    styles: {
      default: {
        document: {
          run: {
            font: FONT_CAMBRIA,
            size: SIZE_BODY,
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: F4_PORTRAIT_WIDTH,
              height: F4_PORTRAIT_HEIGHT,
              orientation: PageOrientation.PORTRAIT,
            },
            margin: {
              top: MARGIN_TB,
              right: MARGIN_LR,
              bottom: MARGIN_TB,
              left: MARGIN_LR,
              header: HEADER_DIST,
              footer: HEADER_DIST,
            },
          },
        },
        headers: { default: portraitHeader },
        children: buildSectionPortraitAH(doc),
      },
      {
        properties: {
          page: {
            size: {
              width: F4_PORTRAIT_WIDTH,
              height: F4_PORTRAIT_HEIGHT,
              orientation: PageOrientation.LANDSCAPE,
            },
            margin: {
              top: MARGIN_TB,
              right: MARGIN_LR,
              bottom: MARGIN_TB,
              left: MARGIN_LR,
              header: HEADER_DIST,
              footer: HEADER_DIST,
            },
          },
        },
        headers: { default: landscapeHeader },
        children: buildSectionLandscapeSap(doc),
      },
      {
        properties: {
          page: {
            size: {
              width: F4_PORTRAIT_WIDTH,
              height: F4_PORTRAIT_HEIGHT,
              orientation: PageOrientation.PORTRAIT,
            },
            margin: {
              top: MARGIN_TB,
              right: MARGIN_LR,
              bottom: MARGIN_TB,
              left: MARGIN_LR,
              header: HEADER_DIST,
              footer: HEADER_DIST,
            },
          },
        },
        headers: { default: portraitHeader },
        children: buildSectionPortraitTugasRubrikLampiran(doc),
      },
    ],
  });
}

export async function buildRpsDocxBlob(doc: RpsDocument): Promise<Blob> {
  const wordDoc = await buildRpsWordDocument(doc);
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
