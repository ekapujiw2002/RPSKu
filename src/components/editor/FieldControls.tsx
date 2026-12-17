import { useState } from 'react';
import type { CpmkItem, PustakaItem, SubCpmkItem } from '../../types/rps';

const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

const MONTH_ALIAS_MAP: Record<string, number> = {
  januari: 1,
  january: 1,
  jan: 1,
  februari: 2,
  february: 2,
  pebruari: 2,
  feb: 2,
  maret: 3,
  march: 3,
  mar: 3,
  april: 4,
  apr: 4,
  mei: 5,
  may: 5,
  juni: 6,
  june: 6,
  jun: 6,
  juli: 7,
  july: 7,
  jul: 7,
  agustus: 8,
  august: 8,
  agu: 8,
  ags: 8,
  aug: 8,
  september: 9,
  sept: 9,
  sep: 9,
  oktober: 10,
  october: 10,
  okt: 10,
  oct: 10,
  november: 11,
  nopember: 11,
  nov: 11,
  desember: 12,
  december: 12,
  des: 12,
  dec: 12,
};

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function parseDateToIso(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  // Already YYYY-MM-DD
  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    const month = Number(m);
    const day = Number(d);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${y}-${pad2(month)}-${pad2(day)}`;
    }
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const slashMatch = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(trimmed);
  if (slashMatch) {
    const [, d, m, y] = slashMatch;
    const month = Number(m);
    const day = Number(d);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${y}-${pad2(month)}-${pad2(day)}`;
    }
  }

  // "31 Agustus 2022" or "1 February 2026"
  const textMatch = /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/.exec(trimmed);
  if (textMatch) {
    const [, d, monthWord, y] = textMatch;
    const monthNum = MONTH_ALIAS_MAP[monthWord.toLowerCase()];
    const day = Number(d);
    if (monthNum && day >= 1 && day <= 31) {
      return `${y}-${pad2(monthNum)}-${pad2(day)}`;
    }
  }

  return '';
}

export function formatIsoToIndonesianDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return iso;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const monthName = INDONESIAN_MONTHS[month - 1];
  if (!monthName || day < 1 || day > 31 || year < 1900) return iso;
  return `${day} ${monthName} ${year}`;
}

export function getTodayIndonesianDate(): string {
  const now = new Date();
  return `${now.getDate()} ${INDONESIAN_MONTHS[now.getMonth()]} ${now.getFullYear()}`;
}

const baseFieldCls =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/15';

interface IndonesianDateInputProps {
  value: string;
  onChange: (nextIndonesianDate: string) => void;
  className?: string;
  ariaLabel?: string;
}

export function IndonesianDateInput({
  value,
  onChange,
  className = baseFieldCls,
  ariaLabel,
}: IndonesianDateInputProps) {
  const isoValue = parseDateToIso(value);
  const hasUnparsedLegacy = Boolean(value.trim()) && !isoValue;

  return (
    <div className="space-y-1">
      <input
        type="date"
        aria-label={ariaLabel}
        className={`${className} font-mono-code`}
        value={isoValue}
        onChange={(e) => {
          const nextIso = e.target.value;
          onChange(nextIso ? formatIsoToIndonesianDate(nextIso) : '');
        }}
      />
      {value.trim() && (
        <p className="text-[11px] text-slate-500 leading-tight">
          {hasUnparsedLegacy ? (
            <span className="text-amber-700">Format tersimpan: {value} (pilih tanggal untuk memperbarui)</span>
          ) : (
            <span>Tampil: {formatIsoToIndonesianDate(isoValue)}</span>
          )}
        </p>
      )}
    </div>
  );
}

interface NumberSelectProps {
  value: number;
  options: number[];
  onChange: (next: number) => void;
  className?: string;
  suffix?: string;
  prefix?: string;
  ariaLabel?: string;
}

export function NumberSelect({
  value,
  options,
  onChange,
  className = baseFieldCls,
  suffix = '',
  prefix = '',
  ariaLabel,
}: NumberSelectProps) {
  const numericVal = Number.isFinite(value) ? value : 0;
  const mergedOptions = options.some((opt) => Math.abs(opt - numericVal) < 0.0001)
    ? options
    : [...options, numericVal].sort((a, b) => a - b);

  return (
    <select
      aria-label={ariaLabel}
      className={`${className} font-mono-code`}
      value={String(numericVal)}
      onChange={(e) => onChange(Number(e.target.value))}
    >
      {mergedOptions.map((opt) => (
        <option key={opt} value={String(opt)}>
          {prefix}
          {opt}
          {suffix}
        </option>
      ))}
    </select>
  );
}

interface StringNumberSelectProps {
  value: string;
  options: number[];
  onChange: (next: string) => void;
  className?: string;
  prefix?: string;
  suffix?: string;
  ariaLabel?: string;
}

export function StringNumberSelect({
  value,
  options,
  onChange,
  className = baseFieldCls,
  prefix = '',
  suffix = '',
  ariaLabel,
}: StringNumberSelectProps) {
  const strOptions = options.map(String);
  const trimmed = value.trim();
  const showFallback = Boolean(trimmed) && !strOptions.includes(trimmed);

  return (
    <select
      aria-label={ariaLabel}
      className={`${className} font-mono-code`}
      value={trimmed}
      onChange={(e) => onChange(e.target.value)}
    >
      {!trimmed && <option value="">-- Pilih --</option>}
      {showFallback && <option value={trimmed}>{trimmed}</option>}
      {strOptions.map((opt) => (
        <option key={opt} value={opt}>
          {prefix}
          {opt}
          {suffix}
        </option>
      ))}
    </select>
  );
}

export interface SelectOption {
  value: string;
  label?: string;
}

interface SelectWithFallbackProps {
  value: string;
  options: SelectOption[];
  onChange: (next: string) => void;
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
}

export function SelectWithFallback({
  value,
  options,
  onChange,
  placeholder = '-- Pilih --',
  className = baseFieldCls,
  ariaLabel,
}: SelectWithFallbackProps) {
  const normalizedOptions = options.filter((o, idx, arr) => {
    return o.value !== '' && arr.findIndex((x) => x.value === o.value) === idx;
  });
  const exists = normalizedOptions.some((o) => o.value === value);

  return (
    <select
      aria-label={ariaLabel}
      className={className}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">{placeholder}</option>
      {value && !exists && <option value={value}>{value} (tersimpan)</option>}
      {normalizedOptions.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label ?? opt.value}
        </option>
      ))}
    </select>
  );
}

interface SksSplitInputProps {
  value: string;
  onChange: (next: string) => void;
}

function parseSks(raw: string): { teori: number; praktikum: number; valid: boolean } {
  const slash = /^(\d+)\s*\/\s*(\d+)\s*sks?$/i.exec(raw.trim());
  if (slash) {
    return { teori: Number(slash[1]), praktikum: Number(slash[2]), valid: true };
  }
  const single = /^(\d+)\s*sks?$/i.exec(raw.trim());
  if (single) {
    return { teori: Number(single[1]), praktikum: 0, valid: true };
  }
  return { teori: 2, praktikum: 0, valid: false };
}

export function SksSplitInput({ value, onChange }: SksSplitInputProps) {
  const parsed = parseSks(value);

  const handleChange = (teori: number, praktikum: number) => {
    onChange(`${teori}/${praktikum} sks`);
  };

  return (
    <div className="space-y-1">
      <div className="grid grid-cols-2 gap-2">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-medium text-slate-500 shrink-0">Teori</span>
          <NumberSelect
            ariaLabel="SKS Teori"
            value={parsed.teori}
            options={[0, 1, 2, 3, 4, 5, 6]}
            onChange={(t) => handleChange(t, parsed.praktikum)}
            className={`${baseFieldCls} py-2 px-2 text-xs`}
          />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-medium text-slate-500 shrink-0">Prak</span>
          <NumberSelect
            ariaLabel="SKS Praktikum"
            value={parsed.praktikum}
            options={[0, 1, 2, 3, 4]}
            onChange={(p) => handleChange(parsed.teori, p)}
            className={`${baseFieldCls} py-2 px-2 text-xs`}
          />
        </div>
      </div>
      <p className="font-mono-code text-[11px] text-slate-500">
        Format dokumen: {value || `${parsed.teori}/${parsed.praktikum} sks`}
        {!parsed.valid && value.trim() ? ' (format khusus)' : ''}
      </p>
    </div>
  );
}

interface TimeRangeInputProps {
  value: string;
  onChange: (next: string) => void;
}

function parseTimeRange(raw: string): {
  start: string;
  end: string;
  zone: 'WIB' | 'WITA' | 'WIT';
  valid: boolean;
} {
  const m = /^(\d{1,2})[:.](\d{2})\s*[-–]\s*(\d{1,2})[:.](\d{2})(?:\s*(WIB|WITA|WIT))?$/i.exec(
    raw.trim(),
  );
  if (m) {
    const start = `${pad2(Math.min(23, Number(m[1])))}:${pad2(Math.min(59, Number(m[2])))}`;
    const end = `${pad2(Math.min(23, Number(m[3])))}:${pad2(Math.min(59, Number(m[4])))}`;
    const zoneRaw = (m[5] || 'WIB').toUpperCase();
    const zone = zoneRaw === 'WITA' || zoneRaw === 'WIT' ? zoneRaw : 'WIB';
    return { start, end, zone, valid: true };
  }
  return { start: '10:00', end: '15:00', zone: 'WIB', valid: false };
}

export function TimeRangeInput({ value, onChange }: TimeRangeInputProps) {
  const parsed = parseTimeRange(value);

  const emit = (start: string, end: string, zone: 'WIB' | 'WITA' | 'WIT') => {
    onChange(`${start} - ${end} ${zone}`);
  };

  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-1.5">
        <input
          type="time"
          aria-label="Jam Mulai Konsultasi"
          className="rounded-md border border-slate-300 bg-white px-2 py-1.5 font-mono-code text-xs text-slate-900 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/15"
          value={parsed.start}
          onChange={(e) => emit(e.target.value || parsed.start, parsed.end, parsed.zone)}
        />
        <span className="text-xs text-slate-400">–</span>
        <input
          type="time"
          aria-label="Jam Selesai Konsultasi"
          className="rounded-md border border-slate-300 bg-white px-2 py-1.5 font-mono-code text-xs text-slate-900 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/15"
          value={parsed.end}
          onChange={(e) => emit(parsed.start, e.target.value || parsed.end, parsed.zone)}
        />
        <select
          aria-label="Zona Waktu"
          className="rounded-md border border-slate-300 bg-white px-2 py-1.5 font-mono-code text-xs text-slate-900 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/15"
          value={parsed.zone}
          onChange={(e) => emit(parsed.start, parsed.end, e.target.value as 'WIB' | 'WITA' | 'WIT')}
        >
          <option value="WIB">WIB</option>
          <option value="WITA">WITA</option>
          <option value="WIT">WIT</option>
        </select>
      </div>
      {!parsed.valid && value.trim() && (
        <p className="text-[11px] text-amber-700">Nilai tersimpan: {value}</p>
      )}
    </div>
  );
}

interface PertemuanRangeInputProps {
  value: string;
  onChange: (next: string) => void;
  format: 'comma' | 'dash';
}

function parsePertemuanRange(raw: string): { start: number; end: number; valid: boolean } {
  const trimmed = raw.trim();
  if (/^\d+$/.test(trimmed)) {
    const n = Number(trimmed);
    return { start: n, end: n, valid: true };
  }
  const dash = /^(\d+)\s*[-–]\s*(\d+)$/.exec(trimmed);
  if (dash) {
    const a = Number(dash[1]);
    const b = Number(dash[2]);
    return { start: a, end: Math.max(a, b), valid: true };
  }
  const commaParts = trimmed
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n > 0);
  if (commaParts.length >= 2 && trimmed.replace(/[\d,\s]/g, '') === '') {
    const sorted = [...commaParts].sort((a, b) => a - b);
    const isConsecutive = sorted.every((v, idx) => idx === 0 || v === sorted[idx - 1] + 1);
    if (isConsecutive) {
      return { start: sorted[0], end: sorted[sorted.length - 1], valid: true };
    }
  }
  return { start: 1, end: 1, valid: false };
}

const PERTEMUAN_NUMBERS = Array.from({ length: 32 }, (_, i) => i + 1);

export function PertemuanRangeInput({ value, onChange, format }: PertemuanRangeInputProps) {
  const parsed = parsePertemuanRange(value);

  const emit = (start: number, end: number) => {
    if (end <= start) {
      onChange(String(start));
      return;
    }
    if (format === 'dash') {
      onChange(`${start} - ${end}`);
      return;
    }
    // Comma format: expand up to 6 consecutive numbers (e.g. "2, 3", "4, 5, 6")
    if (end - start <= 5) {
      const seq = Array.from({ length: end - start + 1 }, (_, idx) => start + idx);
      onChange(seq.join(', '));
    } else {
      onChange(`${start} - ${end}`);
    }
  };

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1">
        <select
          aria-label="Pertemuan Awal"
          className="rounded-md border border-slate-300 bg-white px-2 py-1.5 font-mono-code text-xs text-slate-900 focus:border-red-700 focus:outline-none"
          value={parsed.start}
          onChange={(e) => {
            const nextStart = Number(e.target.value);
            const nextEnd = parsed.end > nextStart ? parsed.end : nextStart;
            emit(nextStart, nextEnd);
          }}
        >
          {PERTEMUAN_NUMBERS.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
        <span className="text-[11px] text-slate-400">s.d</span>
        <select
          aria-label="Pertemuan Akhir"
          className="rounded-md border border-slate-300 bg-white px-2 py-1.5 font-mono-code text-xs text-slate-900 focus:border-red-700 focus:outline-none"
          value={parsed.end}
          onChange={(e) => emit(parsed.start, Number(e.target.value))}
        >
          <option value={parsed.start}>Tunggal</option>
          {PERTEMUAN_NUMBERS.filter((n) => n > parsed.start).map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </div>
      {!parsed.valid && value.trim() && (
        <p className="font-mono-code text-[10px] text-amber-700">Tersimpan: {value}</p>
      )}
    </div>
  );
}

interface PertemuanTugasInputProps {
  value: string;
  onChange: (next: string) => void;
}

function parsePertemuanTugas(raw: string): {
  first: number;
  second: number | null;
  connector: '&' | '-';
  valid: boolean;
} {
  const m = /(?:pertemuan\s*ke-?\s*)?(\d+)(?:\s*(&|-|–)\s*(\d+))?/i.exec(raw.trim());
  if (m) {
    const first = Number(m[1]);
    const connector = m[2] === '-' || m[2] === '–' ? '-' : '&';
    const second = m[3] ? Number(m[3]) : null;
    if (first >= 1 && first <= 32) {
      return { first, second, connector, valid: true };
    }
  }
  return { first: 1, second: null, connector: '&', valid: false };
}

export function PertemuanTugasInput({ value, onChange }: PertemuanTugasInputProps) {
  const parsed = parsePertemuanTugas(value);

  const emit = (first: number, second: number | null, connector: '&' | '-') => {
    if (second && second !== first) {
      onChange(`Pertemuan ke-${first} ${connector} ${second}`);
    } else {
      onChange(`Pertemuan ke-${first}`);
    }
  };

  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-1.5">
        <select
          aria-label="Pertemuan Utama Tugas"
          className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono-code text-xs text-slate-900 focus:border-red-700 focus:outline-none"
          value={parsed.first}
          onChange={(e) => emit(Number(e.target.value), parsed.second, parsed.connector)}
        >
          {PERTEMUAN_NUMBERS.map((n) => (
            <option key={n} value={n}>
              Pertemuan ke-{n}
            </option>
          ))}
        </select>
        <select
          aria-label="Pertemuan Tambahan Tugas"
          className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono-code text-xs text-slate-900 focus:border-red-700 focus:outline-none"
          value={parsed.second ? String(parsed.second) : ''}
          onChange={(e) => {
            const nextSecond = e.target.value ? Number(e.target.value) : null;
            emit(parsed.first, nextSecond, parsed.connector);
          }}
        >
          <option value="">(Tunggal)</option>
          {PERTEMUAN_NUMBERS.filter((n) => n !== parsed.first).map((n) => (
            <option key={n} value={n}>
              {parsed.connector} ke-{n}
            </option>
          ))}
        </select>
      </div>
      {!parsed.valid && value.trim() && (
        <p className="text-[11px] text-amber-700">Nilai tersimpan: {value}</p>
      )}
    </div>
  );
}

interface AlokasiWaktuInputProps {
  value: string;
  onChange: (next: string) => void;
}

function parseAlokasiWaktu(raw: string): { count: number; minutes: number; valid: boolean } {
  const m = /(\d+)\s*[x×]\s*(\d+)\s*(?:menit)?/i.exec(raw.trim());
  if (m) {
    return { count: Number(m[1]), minutes: Number(m[2]), valid: true };
  }
  return { count: 2, minutes: 50, valid: false };
}

export function AlokasiWaktuInput({ value, onChange }: AlokasiWaktuInputProps) {
  const parsed = parseAlokasiWaktu(value);

  const emit = (count: number, minutes: number) => {
    onChange(`${count} x ${minutes} Menit`);
  };

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1">
        <NumberSelect
          ariaLabel="Jumlah Jam Pertemuan"
          value={parsed.count}
          options={[1, 2, 3, 4, 5, 6, 8, 10, 12]}
          onChange={(c) => emit(c, parsed.minutes)}
          className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 focus:border-red-700 focus:outline-none"
        />
        <span className="text-xs text-slate-500">×</span>
        <NumberSelect
          ariaLabel="Menit per SKS"
          value={parsed.minutes}
          options={[30, 40, 45, 50, 60, 90, 100, 120, 170]}
          suffix=" Menit"
          onChange={(m) => emit(parsed.count, m)}
          className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-900 focus:border-red-700 focus:outline-none"
        />
      </div>
      {!parsed.valid && value.trim() && (
        <p className="font-mono-code text-[10px] text-amber-700">Tersimpan: {value}</p>
      )}
    </div>
  );
}

interface SubCpmkMultiSelectProps {
  selected: string[];
  available: SubCpmkItem[];
  onChange: (next: string[]) => void;
}

export function SubCpmkMultiSelect({
  selected,
  available,
  onChange,
}: SubCpmkMultiSelectProps) {
  const knownCodes = new Set(available.map((s) => s.kode));
  const orphanCodes = selected.filter((code) => code && !knownCodes.has(code));

  const toggle = (kode: string) => {
    if (selected.includes(kode)) {
      onChange(selected.filter((c) => c !== kode));
    } else {
      onChange([...selected, kode]);
    }
  };

  return (
    <div className="flex flex-wrap gap-1.5">
      {available.map((sub) => {
        const checked = selected.includes(sub.kode);
        return (
          <label
            key={sub.id}
            title={sub.deskripsi || sub.kode}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 font-mono-code text-[11px] transition-colors ${
              checked
                ? 'border-red-700 bg-red-50 text-red-900 font-semibold'
                : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <input
              type="checkbox"
              className="h-3 w-3 accent-red-800"
              checked={checked}
              onChange={() => toggle(sub.kode)}
            />
            {sub.kode}
          </label>
        );
      })}
      {orphanCodes.map((kode) => (
        <label
          key={kode}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-amber-400 bg-amber-50 px-2 py-1 font-mono-code text-[11px] text-amber-900"
        >
          <input
            type="checkbox"
            className="h-3 w-3 accent-amber-700"
            checked
            onChange={() => toggle(kode)}
          />
          {kode}
        </label>
      ))}
    </div>
  );
}

interface PustakaRujukanInputProps {
  value: string;
  onChange: (next: string) => void;
  utama: PustakaItem[];
  pendukung: PustakaItem[];
  placeholder?: string;
}

export function PustakaRujukanInput({
  value,
  onChange,
  utama,
  pendukung,
  placeholder = 'mis. BW1 CH1, BP6',
}: PustakaRujukanInputProps) {
  const [selectedCode, setSelectedCode] = useState('');
  const allPustaka = [...utama, ...pendukung].filter((p) => p.kode.trim());

  const handleQuickAdd = (kode: string) => {
    setSelectedCode('');
    if (!kode) return;
    if (kode === '-') {
      onChange('-');
      return;
    }
    const trimmed = value.trim();
    if (!trimmed || trimmed === '-') {
      onChange(kode);
      return;
    }
    onChange(`${trimmed}, ${kode}`);
  };

  return (
    <div className="flex items-center gap-1.5">
      <input
        type="text"
        placeholder={placeholder}
        className="w-full min-w-[120px] rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono-code text-xs text-slate-900 placeholder:text-slate-400 focus:border-red-700 focus:outline-none focus:ring-2 focus:ring-red-700/15"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <select
        aria-label="Sisipkan Kode Pustaka"
        className="w-20 shrink-0 rounded-md border border-slate-300 bg-slate-50 px-1.5 py-1.5 font-mono-code text-[11px] text-slate-700 focus:border-red-700 focus:outline-none"
        value={selectedCode}
        onChange={(e) => handleQuickAdd(e.target.value)}
      >
        <option value="">+ Kode</option>
        <option value="-">-</option>
        {allPustaka.map((p) => (
          <option key={p.id} value={p.kode}>
            + {p.kode}
          </option>
        ))}
      </select>
    </div>
  );
}

interface CapaianPembelajaranMultiSelectProps {
  selected: string[];
  available: CpmkItem[];
  onChange: (next: string[]) => void;
}

function formatCpmkEntry(c: CpmkItem): string {
  const kode = c.kode.trim();
  const desk = c.deskripsi.trim();
  return desk ? `[${kode}] ${desk}` : `[${kode}]`;
}

function extractBracketCode(line: string): string {
  const match = /^\[([^\]]+)\]/.exec(line.trim());
  return match ? match[1].trim() : '';
}

export function CapaianPembelajaranMultiSelect({
  selected,
  available,
  onChange,
}: CapaianPembelajaranMultiSelectProps) {
  const cleanSelected = selected.map((s) => s.trim()).filter(Boolean);
  const availableCodes = new Set(available.map((c) => c.kode.trim()));

  const isCpmkSelected = (c: CpmkItem): boolean => {
    const targetKode = c.kode.trim();
    const canonical = formatCpmkEntry(c);
    return cleanSelected.some(
      (line) => line === canonical || (targetKode !== '' && extractBracketCode(line) === targetKode),
    );
  };

  const toggleCpmk = (c: CpmkItem) => {
    const targetKode = c.kode.trim();
    const canonical = formatCpmkEntry(c);
    if (isCpmkSelected(c)) {
      onChange(
        cleanSelected.filter(
          (line) =>
            line !== canonical && !(targetKode !== '' && extractBracketCode(line) === targetKode),
        ),
      );
    } else {
      onChange([...cleanSelected, canonical]);
    }
  };

  const orphanEntries = cleanSelected.filter((line) => {
    const code = extractBracketCode(line);
    return !code || !availableCodes.has(code);
  });

  if (available.length === 0 && orphanEntries.length === 0) {
    return (
      <p className="rounded-md border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-500">
        Belum ada daftar CPMK. Tambahkan CPMK terlebih dahulu pada bagian Identitas &amp; CP.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div className="space-y-1.5">
        {available.map((c) => {
          const checked = isCpmkSelected(c);
          const targetKode = c.kode.trim();
          const matchedLine = cleanSelected.find(
            (line) =>
              line === formatCpmkEntry(c) ||
              (targetKode !== '' && extractBracketCode(line) === targetKode),
          );
          const canonical = formatCpmkEntry(c);
          const displayDeskripsi =
            checked && matchedLine && matchedLine !== canonical
              ? matchedLine.replace(/^\[[^\]]+\]\s*/, '')
              : c.deskripsi;

          return (
            <label
              key={c.id}
              className={`flex cursor-pointer items-start gap-2.5 rounded-md border px-3 py-2 text-xs transition-colors ${
                checked
                  ? 'border-red-700 bg-red-50/60 text-slate-900'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <input
                type="checkbox"
                className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-red-800"
                checked={checked}
                onChange={() => toggleCpmk(c)}
              />
              <span className="leading-relaxed">
                <span className="font-mono-code font-semibold text-red-800 mr-1.5">
                  [{c.kode}]
                </span>
                <span>{displayDeskripsi || '(Belum ada rumusan deskripsi)'}</span>
              </span>
            </label>
          );
        })}

        {orphanEntries.map((line, idx) => (
          <label
            key={`orphan-${idx}`}
            className="flex cursor-pointer items-start gap-2.5 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900"
          >
            <input
              type="checkbox"
              className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-amber-700"
              checked
              onChange={() => onChange(cleanSelected.filter((x) => x !== line))}
            />
            <span className="leading-relaxed">{line}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
