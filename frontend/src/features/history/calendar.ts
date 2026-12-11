import type { SessionRecord } from '../practice/model';

export const periods = ['Week', 'Month', 'Year', 'Lifetime'] as const;
export type Period = typeof periods[number];
export type DateRange = { start: Date; end: Date };

const dayFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' });
const yearDayFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
const monthFormat = new Intl.DateTimeFormat(undefined, { month: 'short' });
const weekdayFormat = new Intl.DateTimeFormat(undefined, { weekday: 'short' });
export const groupDateFormat = new Intl.DateTimeFormat(undefined, {
  weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
});

export function localDay(date: Date, offset = 0) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset);
}

export function dayKey(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, '0')).join('-');
}

export function parseDay(key: string | undefined) {
  if (!key || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return undefined;
  const [year, month, day] = key.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return dayKey(date) === key ? date : undefined;
}

export function sessionDate(record: Pick<SessionRecord, 'date'>) {
  if (typeof record.date !== 'string') return undefined;
  const date = new Date(record.date);
  return Number.isFinite(date.getTime()) ? date : undefined;
}

export function getRange(period: Period, today: Date, offset = 0): DateRange | undefined {
  const year = today.getFullYear();
  const month = today.getMonth();
  switch (period) {
    case 'Week': {
      const end = localDay(today, 1 - 7 * offset);
      return { start: localDay(end, -7), end };
    }
    case 'Month': return { start: new Date(year, month - offset, 1), end: new Date(year, month - offset + 1, 1) };
    case 'Year': return { start: new Date(year - offset, 0, 1), end: new Date(year - offset + 1, 0, 1) };
    case 'Lifetime': return undefined;
  }
}

export function rangeLabel({ start, end }: DateRange) {
  const last = localDay(end, -1);
  if (dayKey(start) === dayKey(last)) return yearDayFormat.format(start);
  const first = start.getFullYear() === last.getFullYear() ? dayFormat : yearDayFormat;
  return `${first.format(start)} – ${yearDayFormat.format(last)}`;
}

export function knownCount(value: number): number | undefined {
  return Number.isFinite(value) && value >= 0 ? Math.floor(value) : undefined;
}

export function durationLabel(seconds: number | undefined, compact = false) {
  if (seconds === undefined) return '—';
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  const rest = seconds % 60;
  if (compact) {
    if (hours) return `${Number((seconds / 3600).toPrecision(2))}h`;
    if (minutes) return `${minutes}:${String(rest).padStart(2, '0')}`;
    return `${seconds}s`;
  }
  return [hours && `${hours}h`, minutes && `${minutes}m`, (rest || !seconds) && `${rest}s`].filter(Boolean).join(' ');
}

export function sortRecords(records: readonly SessionRecord[]) {
  return records.map((record) => ({ record, date: sessionDate(record) }))
    .sort((a, b) => (b.date?.getTime() ?? -Infinity) - (a.date?.getTime() ?? -Infinity));
}

export type JournalEntry = ReturnType<typeof sortRecords>[number];

export function entriesIn(entries: readonly JournalEntry[], range?: DateRange) {
  return range ? entries.filter(({ date }) => date && date >= range.start && date < range.end) : entries;
}

export function groupEntries(entries: readonly JournalEntry[]) {
  const groups = new Map<string, { key: string; title: string; data: SessionRecord[] }>();
  for (const { record, date } of entries) {
    const key = date ? dayKey(date) : 'unknown-date';
    let group = groups.get(key);
    if (!group) {
      group = { key, title: date ? groupDateFormat.format(date) : 'Date unavailable', data: [] };
      groups.set(key, group);
    }
    group.data.push(record);
  }
  return [...groups.values()];
}

export function summarize(entries: readonly JournalEntry[]) {
  const days = new Set<string>();
  let completed = 0, seconds = 0, timedReps = 0, longest = 0, missingSeconds = 0, missingReps = 0, undated = 0;
  for (const { record, date } of entries) {
    if (record.status === 'complete') completed++;
    if (date) days.add(dayKey(date));
    else undated++;
    const recordedSeconds = knownCount(record.seconds);
    const recordedReps = knownCount(record.timedReps);
    if (recordedSeconds === undefined) missingSeconds++;
    else {
      seconds += recordedSeconds;
      longest = Math.max(longest, recordedSeconds);
    }
    if (recordedReps === undefined) missingReps++;
    else timedReps += recordedReps;
  }
  const sessions = entries.length;
  return {
    days: days.size, sessions, completed, undated, missingSeconds, missingReps,
    seconds: sessions && sessions === missingSeconds ? undefined : seconds,
    timedReps: sessions && sessions === missingReps ? undefined : timedReps,
    longest: sessions && sessions === missingSeconds ? undefined : longest,
  };
}

type Bucket = { range: DateRange; label: string };

function makeBuckets(period: Period, range: DateRange): Bucket[] {
  const year = range.start.getFullYear();
  const month = range.start.getMonth();
  if (period === 'Week' || period === 'Month') {
    const stride = period === 'Week' ? 1 : 7;
    const buckets = [];
    for (let start = range.start; start < range.end; start = localDay(start, stride)) {
      const next = localDay(start, stride);
      const end = next < range.end ? next : range.end;
      const last = localDay(end, -1);
      const label = period === 'Week' ? weekdayFormat.format(start)
        : start.getDate() === last.getDate() ? String(start.getDate()) : `${start.getDate()}–${last.getDate()}`;
      buckets.push({ range: { start, end }, label });
    }
    return buckets;
  }
  const span = (range.end.getFullYear() - year) * 12 + range.end.getMonth() - month;
  const stride = period === 'Year' || span <= 8 ? 1
    : span <= 24 ? Math.ceil(span / 8) : Math.ceil(Math.ceil(span / 12) / 8) * 12;
  return Array.from({ length: Math.ceil(span / stride) }, (_, index) => {
    const start = new Date(year, month + index * stride, 1);
    const end = new Date(year, month + Math.min((index + 1) * stride, span), 1);
    const last = localDay(end, -1);
    const label = stride >= 12 ? start.getFullYear() === last.getFullYear()
      ? String(start.getFullYear()) : `${start.getFullYear()}–${String(last.getFullYear()).slice(-2)}`
      : stride === 1 || start.getMonth() === last.getMonth()
        ? monthFormat.format(start) : `${monthFormat.format(start)}–${monthFormat.format(last)}`;
    return { label, range: { start, end } };
  });
}

export function overview(entries: readonly JournalEntry[], period: Period, today: Date, offset: number) {
  const range = getRange(period, today, offset);
  const selected = entriesIn(entries, range);
  const oldest = entries.findLast(({ date }) => date)?.date;
  const newest = entries[0]?.date;
  const chartRange = range ?? (oldest && newest ? {
    start: new Date(oldest.getFullYear(), oldest.getMonth(), 1),
    end: new Date(newest.getFullYear(), newest.getMonth() + 1, 1),
  } : undefined);
  const stats = summarize(selected);
  const buckets = chartRange ? makeBuckets(period, chartRange).map((bucket) => ({
    ...bucket, ...summarize(entriesIn(selected, bucket.range)),
  })) : [];
  const previous = range && entriesIn(entries, getRange(period, today, offset + 1)).length;
  return {
    range, selected, stats, buckets, previous,
    label: range ? rangeLabel(range) : oldest && newest
      ? rangeLabel({ start: localDay(oldest), end: localDay(newest, 1) }) : 'All saved sessions',
    canGoEarlier: Boolean(range && oldest && oldest < range.start),
  };
}
