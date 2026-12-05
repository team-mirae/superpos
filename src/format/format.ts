import type { Lang } from "../i18n/messages.js";

/** Formatting options shared by every date and time formatter. */
export interface ZoneOptions {
  /** IANA time zone. Defaults to the browser's zone. */
  timeZone?: string;
}

export function browserTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

type Parts = Record<"year" | "month" | "day" | "hour" | "minute" | "second" | "weekday", string>;

const partsCache = new Map<string, Intl.DateTimeFormat>();
function parts(date: Date, timeZone: string): Parts {
  let f = partsCache.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      weekday: "short",
      hourCycle: "h23",
    });
    partsCache.set(timeZone, f);
  }
  const out = {} as Parts;
  for (const p of f.formatToParts(date)) if (p.type !== "literal") (out as Record<string, string>)[p.type] = p.value;
  return out;
}

function toDate(value: Date | number | string): Date {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) throw new RangeError(`Invalid date: ${String(value)}`);
  return d;
}

/** `yyyy-mm-dd` in every language. */
export function formatDate(value: Date | number | string, opts: ZoneOptions = {}): string {
  const p = parts(toDate(value), opts.timeZone ?? browserTimeZone());
  return `${p.year.padStart(4, "0")}-${p.month}-${p.day}`;
}

export interface TimeOptions extends ZoneOptions {
  /** Show seconds (`hh:mm:ss`) where they matter. */
  seconds?: boolean;
  /** Append the zone's short name ("14:05 KST") where the time could be ambiguous. */
  showZone?: boolean;
}

/** 24-hour `hh:mm`, or `hh:mm:ss`. */
export function formatTime(value: Date | number | string, opts: TimeOptions = {}): string {
  const d = toDate(value);
  const tz = opts.timeZone ?? browserTimeZone();
  const p = parts(d, tz);
  const t = `${p.hour}:${p.minute}${opts.seconds ? `:${p.second}` : ""}`;
  return opts.showZone ? `${t} ${zoneName(tz, d)}` : t;
}

/** `yyyy-mm-dd hh:mm`. */
export function formatDateTime(value: Date | number | string, opts: TimeOptions = {}): string {
  return `${formatDate(value, opts)} ${formatTime(value, opts)}`;
}

const WEEKDAYS: Record<Lang, readonly string[]> = {
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  ko: ["월", "화", "수", "목", "금", "토", "일"],
  ja: ["月", "火", "水", "木", "金", "土", "日"],
};
const EN_INDEX: Record<string, number> = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };

/** Monday-based weekday index: 0 = Monday … 6 = Sunday. */
export function weekdayIndex(value: Date | number | string, opts: ZoneOptions = {}): number {
  return EN_INDEX[parts(toDate(value), opts.timeZone ?? browserTimeZone()).weekday] ?? 0;
}

/** Short weekday name (Mon, 월, 月). Not shown in dates unless needed. */
export function formatWeekday(value: Date | number | string, lang: Lang, opts: ZoneOptions = {}): string {
  return WEEKDAYS[lang][weekdayIndex(value, opts)]!;
}

/** Weekday names in display order; weeks start on Monday. */
export function weekdayNames(lang: Lang): readonly string[] {
  return WEEKDAYS[lang];
}

/** First day of the week is Monday. */
export const WEEK_START = 1 as const;

/** `yyyy-mm-dd` of the Monday that starts the week containing `value`. */
export function startOfWeek(value: Date | number | string, opts: ZoneOptions = {}): string {
  const d = toDate(value);
  const back = weekdayIndex(d, opts);
  const [y, m, day] = formatDate(d, opts).split("-").map(Number) as [number, number, number];
  const utc = new Date(Date.UTC(y, m - 1, day - back));
  return utc.toISOString().slice(0, 10);
}

const KNOWN_ZONES: Record<string, string> = {
  "Asia/Seoul": "KST",
  "Asia/Tokyo": "JST",
  "Asia/Pyongyang": "KST",
  "Asia/Shanghai": "CST",
  "Asia/Taipei": "CST",
  "Asia/Hong_Kong": "HKT",
  "Asia/Singapore": "SGT",
  "Asia/Kolkata": "IST",
  "Etc/UTC": "UTC",
  UTC: "UTC",
};

/** Short, readable name for a zone at an instant: KST, JST, PST, CET, UTC, UTC+5:30. */
export function zoneName(timeZone: string, at: Date = new Date()): string {
  const known = KNOWN_ZONES[timeZone];
  if (known) return known;
  const short = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "short" })
    .formatToParts(at)
    .find((p) => p.type === "timeZoneName")?.value;
  if (short && !/^GMT/.test(short)) return short;
  const offset = short?.replace(/^GMT/, "") ?? "";
  return offset ? `UTC${offset}` : "UTC";
}

const NUMBER_LOCALE: Record<Lang, string> = { en: "en-US", ko: "ko-KR", ja: "ja-JP" };

/** Numbers follow the UI language's convention: 1,234,567.89. */
export function formatNumber(value: number, lang: Lang, opts: Intl.NumberFormatOptions = {}): string {
  return new Intl.NumberFormat(NUMBER_LOCALE[lang], opts).format(value);
}

/** Parses a strict `yyyy-mm-dd` string; returns null when invalid. */
export function parseDate(text: string): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!m) return null;
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return null;
  return { year, month, day };
}
