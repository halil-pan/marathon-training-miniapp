import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addDays, diffDays, isIsoDate, startOfWeek, todayIso, weekdayIndex, weekdayLabel } from '../miniprogram/core/date';

test('isIsoDate 只接受真实存在的 YYYY-MM-DD', () => {
  assert.equal(isIsoDate('2026-12-31'), true);
  assert.equal(isIsoDate('2026-02-30'), false);
  assert.equal(isIsoDate('2026-2-3'), false);
  assert.equal(isIsoDate(20261231), false);
});

test('addDays / diffDays 跨月跨年正确', () => {
  assert.equal(addDays('2026-12-28', 5), '2027-01-02');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(diffDays('2026-12-01', '2027-01-01'), 31);
  assert.equal(diffDays('2027-01-01', '2026-12-01'), -31);
});

test('startOfWeek 返回周一，weekdayIndex 1=周一 7=周日', () => {
  // 2026-12-09 是周三
  assert.equal(weekdayIndex('2026-12-09'), 3);
  assert.equal(weekdayLabel('2026-12-09'), '周三');
  assert.equal(startOfWeek('2026-12-09'), '2026-12-07');
  assert.equal(startOfWeek('2026-12-13'), '2026-12-07');
  assert.equal(weekdayIndex('2026-12-13'), 7);
  assert.equal(weekdayIndex(startOfWeek('2026-12-13')), 1);
});

test('todayIso 使用本机时区并补零', () => {
  assert.equal(todayIso(new Date(2027, 0, 5, 23, 30)), '2027-01-05');
});
