/**
 * 日期工具：全部以 `YYYY-MM-DD` 字符串 + UTC 毫秒计算，
 * 避免设备时区/夏令时导致周次和倒计时偏移。
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAY_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

export function isIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  return fromUtc(toUtc(value)) === value;
}

export function toUtc(iso: string): number {
  const [year, month, day] = iso.split('-').map((part) => Number(part));
  return Date.UTC(year, (month || 1) - 1, day || 1);
}

export function fromUtc(ms: number): string {
  const date = new Date(ms);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDays(iso: string, days: number): string {
  return fromUtc(toUtc(iso) + days * DAY_MS);
}

/** 两个日期的天数差（to - from）。 */
export function diffDays(fromIso: string, toIso: string): number {
  return Math.round((toUtc(toIso) - toUtc(fromIso)) / DAY_MS);
}

/** 周几：1 = 周一 … 7 = 周日。 */
export function weekdayIndex(iso: string): number {
  const day = new Date(toUtc(iso)).getUTCDay();
  return day === 0 ? 7 : day;
}

/** 所在周的周一。 */
export function startOfWeek(iso: string): string {
  return addDays(iso, 1 - weekdayIndex(iso));
}

export function weekdayLabel(iso: string): string {
  return WEEKDAY_LABELS[weekdayIndex(iso) - 1];
}

export function monthDayLabel(iso: string): string {
  const [, month, day] = iso.split('-');
  return `${Number(month)}/${day}`;
}

export function shortDateLabel(iso: string): string {
  const [, month, day] = iso.split('-');
  return `${Number(month)}月${Number(day)}日`;
}

export function fullDateLabel(iso: string): string {
  return `${shortDateLabel(iso)} ${weekdayLabel(iso)}`;
}

/** 以本机时区取「今天」。 */
export function todayIso(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
