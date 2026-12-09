import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  MARATHON_KM,
  durationForDistance,
  formatDuration,
  formatKm,
  formatPace,
  formatPaceRange,
  marathonPaceSec,
  parseDuration,
  parsePace,
} from '../miniprogram/core/pace';

test('马拉松配速按目标成绩线性推算', () => {
  assert.equal(marathonPaceSec(4 * 3600), Math.round((4 * 3600) / MARATHON_KM));
  // 3:30:00 ≈ 4'59"/km
  assert.equal(formatPace(marathonPaceSec(3 * 3600 + 30 * 60)), `4'59"`);
});

test('formatPace / formatDuration 输出跑者习惯写法', () => {
  assert.equal(formatPace(342), `5'42"`);
  assert.equal(formatPace(305.6), `5'06"`);
  assert.equal(formatDuration(3 * 3600 + 45 * 60), '3:45:00');
  assert.equal(formatDuration(68 * 60 + 5), '1:08:05');
});

test('parsePace 兼容常见输入', () => {
  assert.equal(parsePace(`5'42"`), 342);
  assert.equal(parsePace('5:42'), 342);
  assert.equal(parsePace('342'), 342);
  assert.equal(parsePace(`5'99"`), null);
  assert.equal(parsePace('abc'), null);
});

test('parseDuration 兼容 H:MM:SS 与 M:SS', () => {
  assert.equal(parseDuration('3:45:30'), 3 * 3600 + 45 * 60 + 30);
  assert.equal(parseDuration('42:10'), 42 * 60 + 10);
  assert.equal(parseDuration('3:75:00'), null);
  assert.equal(parseDuration('3.5'), null);
});

test('时长、配速区间与距离格式化', () => {
  assert.equal(durationForDistance(10, 360), 3600);
  assert.equal(formatPaceRange(342, 6), `5'36"-5'48"`);
  assert.equal(formatKm(12), '12');
  assert.equal(formatKm(12.25), '12.3');
  assert.equal(formatKm(42.195), '42.2');
});
