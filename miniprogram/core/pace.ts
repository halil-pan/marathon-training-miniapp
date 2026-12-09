/**
 * 配速与时间换算。
 *
 * 约定：
 * - 内部一律使用「秒」和「秒/公里」，只在展示层格式化。
 * - 配速由目标马拉松成绩线性推算，是产品默认值，不是生理测量结果。
 */

export const MARATHON_KM = 42.195;

/** 目标完赛时间 → 马拉松配速（秒/公里）。 */
export function marathonPaceSec(targetTimeSec: number): number {
  const seconds = Math.max(0, Math.round(targetTimeSec));
  return Math.round(seconds / MARATHON_KM);
}

/** 秒 → `H:MM:SS`（不足 1 小时则为 `M:SS`）。 */
export function formatDuration(totalSec: number): string {
  const seconds = Math.max(0, Math.round(totalSec));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
  }
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

/** 秒 → `5'42"`（跑者常用写法）。 */
export function formatPace(secPerKm: number): string {
  const seconds = Math.max(0, Math.round(secPerKm));
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}'${String(rest).padStart(2, '0')}"`;
}

/** `5'42"` / `5:42` / `342` → 秒/公里，无法识别时返回 null。 */
export function parsePace(input: string): number | null {
  const trimmed = String(input).trim();
  if (!trimmed) {
    return null;
  }
  if (/^\d+$/.test(trimmed)) {
    return Number(trimmed);
  }
  const match = trimmed.match(/^(\d{1,2})\s*[':：]\s*(\d{1,2})\s*["″]?$/);
  if (!match) {
    return null;
  }
  const minutes = Number(match[1]);
  const seconds = Number(match[2]);
  if (seconds >= 60) {
    return null;
  }
  return minutes * 60 + seconds;
}

/** `3:45:00` / `3:45` → 秒；无法识别时返回 null。 */
export function parseDuration(input: string): number | null {
  const trimmed = String(input).trim();
  const parts = trimmed.split(':').map((part) => part.trim());
  if (parts.length < 2 || parts.length > 3 || parts.some((part) => !/^\d{1,2}$/.test(part))) {
    return null;
  }
  const numbers = parts.map((part) => Number(part));
  if (numbers.length === 2) {
    const [minutes, seconds] = numbers;
    if (seconds >= 60) {
      return null;
    }
    return minutes * 60 + seconds;
  }
  const [hours, minutes, seconds] = numbers;
  if (minutes >= 60 || seconds >= 60) {
    return null;
  }
  return hours * 3600 + minutes * 60 + seconds;
}

/** 距离（公里）→ 按配速估算的时长（秒）。 */
export function durationForDistance(distanceKm: number, paceSec: number): number {
  return Math.round(Math.max(0, distanceKm) * Math.max(0, paceSec));
}

/** 保留 1 位小数，去掉多余的 `.0`。 */
export function formatKm(km: number): string {
  const rounded = Math.round(km * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

/** 配速区间文案，如 `5'42"-5'54"`。 */
export function formatPaceRange(secPerKm: number, spreadSec: number): string {
  return `${formatPace(secPerKm - spreadSec)}-${formatPace(secPerKm + spreadSec)}`;
}
