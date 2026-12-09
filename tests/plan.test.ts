import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addDays, diffDays, startOfWeek, weekdayLabel } from '../miniprogram/core/date';
import {
  PLAN_WEEKS,
  PHASE_META,
  createPlan,
  currentWeekIndex,
  defaultGoal,
  defaultRaceDate,
  goalSignature,
  normalizeGoal,
  upcomingSessions,
  WEEK_MULTIPLIERS,
} from '../miniprogram/core/plan';
import type { Goal, Plan } from '../miniprogram/core/plan';

const NOW = new Date('2026-12-09T09:00:00Z');

function baseGoal(overrides: Partial<Goal> = {}): Goal {
  return {
    raceName: '城市马拉松',
    raceDate: '2027-03-07',
    targetTimeSec: 4 * 3600,
    weeklyKm: 32,
    level: 'beginner',
    ...overrides,
  };
}

function allSessions(plan: Plan) {
  return plan.weeks.flatMap((week) => week.sessions);
}

test('12 周结构完整：基础期 / 进展期 / 巅峰期 / 减量期 / 比赛周', () => {
  const plan = createPlan(baseGoal(), NOW);
  assert.equal(plan.weeks.length, PLAN_WEEKS);
  assert.deepEqual(
    plan.weeks.map((week) => week.phaseLabel),
    ['基础期', '基础期', '基础期', '基础期', '进展期', '进展期', '进展期', '进展期', '巅峰期', '巅峰期', '减量期', '比赛周'],
  );
  assert.deepEqual(PHASE_META.base.weeks, [1, 4]);
});

test('比赛日落在最后一周，日期与目标一致', () => {
  const plan = createPlan(baseGoal(), NOW);
  assert.equal(plan.raceDate, '2027-03-07');
  const race = allSessions(plan).find((session) => session.kind === 'race');
  assert.ok(race, '计划里应该有比赛日');
  assert.equal(race?.date, '2027-03-07');
  assert.equal(race?.week, 12);
  assert.equal(plan.weeks[11].index, 12);
});

test('计划对齐自然周：第一周从周一开始，共 84 天', () => {
  const plan = createPlan(baseGoal(), NOW);
  assert.equal(startOfWeek(plan.startDate), plan.startDate);
  const raceWeekStart = startOfWeek(plan.raceDate);
  assert.equal(diffDays(plan.startDate, raceWeekStart), 77);
  assert.equal(diffDays(plan.startDate, plan.weeks[11].endDate), 83);
});

test('每周课表结构：质量课 + 轻松跑 + 长距离，且至少有一个休息日', () => {
  const plan = createPlan(baseGoal(), NOW);
  for (const week of plan.weeks.slice(0, 11)) {
    assert.ok(week.sessions.length >= 4, `第 ${week.index} 周课次过少`);
    assert.ok(week.sessions.length <= 6, `第 ${week.index} 周课次过多`);
    assert.equal(week.sessions.filter((session) => session.kind === 'long').length, 1);
    assert.ok(7 - week.sessions.length >= 1, `第 ${week.index} 周没有休息日`);
    const dates = week.sessions.map((session) => session.date);
    assert.deepEqual(dates, [...dates].sort());
  }
});

test('周跑量与课表距离自洽（允许四舍五入误差）', () => {
  const plan = createPlan(baseGoal(), NOW);
  for (const week of plan.weeks.slice(0, 11)) {
    const sum = week.sessions.reduce((total, session) => total + session.distanceKm, 0);
    assert.ok(Math.abs(sum - week.goalKm) <= 1.5, `第 ${week.index} 周合计 ${sum} vs 目标 ${week.goalKm}`);
  }
  const raceWeek = plan.weeks[11];
  const raceWeekSum = raceWeek.sessions.reduce((total, session) => total + session.distanceKm, 0);
  assert.ok(Math.abs(raceWeekSum - raceWeek.goalKm) <= 1);
});

test('周跑量在安全上限内，且不把精英训练量套给入门跑者', () => {
  const beginner = createPlan(baseGoal({ weeklyKm: 90, level: 'beginner' }), NOW);
  assert.ok(beginner.peakWeekKm <= 55, `入门峰值周应受限，实际 ${beginner.peakWeekKm}`);
  const advanced = createPlan(baseGoal({ weeklyKm: 120, level: 'advanced' }), NOW);
  assert.ok(advanced.peakWeekKm <= 100);
  // 减量周明显低于峰值周
  assert.ok(advanced.weeks[10].goalKm < advanced.weeks[8].goalKm * 0.8);
});

test('大多数训练是低强度，质量课只占少数', () => {
  const plan = createPlan(baseGoal({ level: 'intermediate', weeklyKm: 45 }), NOW);
  const sessions = allSessions(plan);
  const low = sessions.filter((session) => session.intensity === 'low').length;
  assert.ok(low / sessions.length >= 0.55, `低强度占比只有 ${Math.round((low / sessions.length) * 100)}%`);
  const high = sessions.filter((session) => session.intensity === 'high').length;
  assert.ok(high / sessions.length <= 0.15, `高强度课占比过高：${high}/${sessions.length}`);
});

test('配速顺序：轻松 > 长距离 > 马配 > 节奏 > 间歇', () => {
  const plan = createPlan(baseGoal({ level: 'advanced', weeklyKm: 60 }), NOW);
  const byKind = new Map(allSessions(plan).map((session) => [session.kind, session.paceSec]));
  const easy = byKind.get('easy') as number;
  const long = byKind.get('long') as number;
  const racePace = byKind.get('racePace') as number;
  const tempo = byKind.get('tempo') as number;
  const interval = byKind.get('interval') as number;
  assert.ok(easy > long && long > racePace && racePace > tempo && tempo > interval);
});

test('相邻两周增幅不超过 15%（回落周之后爬升同样受限）', () => {
  const plan = createPlan(baseGoal({ level: 'advanced', weeklyKm: 55 }), NOW);
  for (let index = 2; index <= 11; index += 1) {
    const previous = plan.weeks[index - 2].goalKm;
    const current = plan.weeks[index - 1].goalKm;
    assert.ok(
      current <= Math.floor(previous * 1.15),
      `第 ${index} 周从 ${previous} km 跳到 ${current} km，超过 15%`,
    );
  }
});

test('比赛周课次按日期升序，比赛日在最后', () => {
  const plan = createPlan(baseGoal(), NOW);
  const raceWeek = plan.weeks[11];
  const dates = raceWeek.sessions.map((session) => session.date);
  assert.deepEqual(dates, [...dates].sort());
  assert.equal(raceWeek.sessions[raceWeek.sessions.length - 1].kind, 'race');
});

test('默认计划的第 1 周就是本周，不会出现「还没开始」的空窗', () => {
  const goal = defaultGoal('2026-12-09');
  const plan = createPlan(goal, new Date('2026-12-09T09:00:00Z'));
  assert.equal(plan.startDate, startOfWeek('2026-12-09'));
  assert.equal(plan.raceDate, defaultRaceDate('2026-12-09'));
  assert.equal(weekdayLabel(plan.raceDate), '周日');
});

test('默认目标不会一启动就提示「目标过激」', () => {
  const plan = createPlan(defaultGoal('2026-12-09'), NOW);
  assert.equal(plan.assessment.verdict, 'ok');
});

test('低跑量方案会被明确标出，高跑量方案不会', () => {
  const low = createPlan(baseGoal({ weeklyKm: 32, level: 'beginner' }), NOW);
  assert.equal(low.readiness.level, 'low-volume');
  assert.ok(low.readiness.message.includes('低跑量'));
  assert.ok(low.peakLongKm < 23);

  const high = createPlan(baseGoal({ weeklyKm: 60, level: 'advanced' }), NOW);
  assert.equal(high.readiness.level, 'ok');
  assert.ok(high.peakLongKm >= 23);
});

test('长距离随阶段提升，且不超过周跑量的一半', () => {
  const plan = createPlan(baseGoal({ weeklyKm: 45, level: 'intermediate' }), NOW);
  const longOf = (index: number) => {
    const week = plan.weeks[index - 1];
    const long = week.sessions.find((session) => session.kind === 'long');
    return long ? long.distanceKm : 0;
  };
  assert.ok(longOf(9) > longOf(1), '巅峰期长距离应长于基础期');
  plan.weeks.slice(0, 11).forEach((week) => {
    const long = week.sessions.find((session) => session.kind === 'long');
    if (long) {
      assert.ok(long.distanceKm <= week.goalKm * 0.5 + 1, `第 ${week.index} 周长距离占比过高`);
    }
  });
});

test('每周倍数表覆盖 12 周且峰值出现在巅峰期', () => {
  assert.equal(WEEK_MULTIPLIERS.length, PLAN_WEEKS);
  const plan = createPlan(baseGoal({ weeklyKm: 40 }), NOW);
  const peak = plan.peakWeekKm;
  const peakWeeks = plan.weeks.slice(0, 11).filter((week) => week.goalKm === peak).map((week) => week.index);
  assert.ok(peakWeeks.some((index) => index === 9 || index === 10), `峰值周出现在 ${peakWeeks.join(',')}`);
});

test('修改比赛日期会重排日期与课次 id', () => {
  const first = createPlan(baseGoal(), NOW);
  const second = createPlan(baseGoal({ raceDate: addDays('2027-03-07', 14) }), NOW);
  assert.notEqual(first.startDate, second.startDate);
  assert.notEqual(first.weeks[0].sessions[0].id, second.weeks[0].sessions[0].id);
  assert.equal(diffDays(first.weeks[0].sessions[0].date, second.weeks[0].sessions[0].date), 14);
});

test('goalSignature 忽略赛事名称，只关心会改变课表的字段', () => {
  const a = baseGoal();
  const b = baseGoal({ raceName: '另一个名字' });
  const c = baseGoal({ targetTimeSec: 4 * 3600 - 300 });
  assert.equal(goalSignature(a), goalSignature(b));
  assert.notEqual(goalSignature(a), goalSignature(c));
});

test('normalizeGoal 兜底脏数据', () => {
  const today = '2026-12-09';
  const goal = normalizeGoal({ raceDate: 'not-a-date', weeklyKm: Number.NaN, targetTimeSec: 10, level: 'x' as never }, today);
  assert.equal(goal.raceDate, defaultRaceDate(today));
  assert.equal(goal.weeklyKm, 30);
  assert.equal(goal.targetTimeSec, 150 * 60);
  assert.equal(goal.level, 'beginner');
  assert.equal(goal.raceName, '目标马拉松');
  assert.equal(normalizeGoal({ ...defaultGoal(today), weeklyKm: -5 }, today).weeklyKm, 8);
});

test('目标过激/过保守会给出提示，但都不承诺成绩', () => {
  const aggressive = createPlan(baseGoal({ level: 'beginner', targetTimeSec: 2 * 3600 + 45 * 60 }), NOW);
  assert.equal(aggressive.assessment.verdict, 'aggressive');
  const conservative = createPlan(baseGoal({ level: 'advanced', targetTimeSec: 6 * 3600 }), NOW);
  assert.equal(conservative.assessment.verdict, 'conservative');
  const texts = [aggressive.assessment.message, conservative.assessment.message].join('');
  assert.equal(/必定|保证|包PB|稳拿/.test(texts), false);
});

test('课程文案不含过度承诺，并始终带安全提示', () => {
  const plan = createPlan(baseGoal(), NOW);
  for (const session of allSessions(plan)) {
    const text = [session.purpose, session.paceHint, session.safety, session.strengthTip].join('');
    assert.equal(/必定|保证达成|包PB|照表必|稳拿成绩/.test(text), false, `文案出现过度承诺：${session.id}`);
    assert.ok(session.safety.length > 10, `缺少安全提示：${session.id}`);
    assert.ok(session.segments.length >= 2, `缺少训练步骤：${session.id}`);
  }
});

test('currentWeekIndex / upcomingSessions 按今天定位', () => {
  const plan = createPlan(baseGoal(), NOW);
  const week3 = plan.weeks[2];
  assert.equal(currentWeekIndex(plan, week3.startDate), 3);
  assert.equal(currentWeekIndex(plan, week3.endDate), 3);
  assert.equal(currentWeekIndex(plan, plan.weeks[0].startDate), 1);
  assert.equal(currentWeekIndex(plan, '2027-06-01'), 12);

  const upcoming = upcomingSessions(plan, week3.startDate, 2);
  assert.equal(upcoming.length, 2);
  assert.ok(upcoming.every((item) => item.daysAway >= 0));
  assert.ok(diffDays(week3.startDate, upcoming[0].session.date) <= diffDays(week3.startDate, upcoming[1].session.date));
});
