import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addDays, diffDays } from '../miniprogram/core/date';
import { createStore, memoryStorage } from '../miniprogram/core/store';
import { buildPlanView, buildProfileView, buildSessionView, buildTodayView } from '../miniprogram/core/view-model';

const NOW = new Date('2026-12-09T09:00:00Z');
const options = { now: () => NOW };

function setup() {
  const store = createStore(memoryStorage(), options);
  const today = store.getState().plan.weeks[0].sessions[0].date;
  return { store, today };
}

test('今日页与计划页读取同一份完成状态', () => {
  const { store, today } = setup();
  const session = store.getState().plan.weeks[0].sessions[0];

  const beforeToday = buildTodayView(store.getState(), today);
  const beforePlan = buildPlanView(store.getState(), 1, today);
  assert.equal(beforeToday.todaySessions[0].done, false);
  assert.equal(beforePlan.sessions[0].done, false);

  store.toggleSession(session.id);

  const afterToday = buildTodayView(store.getState(), today);
  const afterPlan = buildPlanView(store.getState(), 1, today);
  assert.equal(afterToday.todaySessions[0].done, true);
  assert.equal(afterPlan.sessions[0].done, true);
  assert.equal(afterToday.weekPercent, afterPlan.progressPercent);
});

test('今日页在休息日给出休息提示，并列出下一次训练', () => {
  const { store } = setup();
  const plan = store.getState().plan;
  const restDate = addDays(plan.weeks[0].startDate, 0); // 周一，入门计划的第一周没有周一课
  const view = buildTodayView(store.getState(), restDate);
  assert.equal(view.isRestDay, true);
  assert.equal(view.todaySessions.length, 0);
  assert.ok(view.upcoming.length > 0);
  assert.ok(diffDays(restDate, view.upcoming[0].date) >= 0);
});

test('计划未开始时，今日页展示当前自然周并说明何时开始', () => {
  const store = createStore(memoryStorage(), options);
  const plan = store.getState().plan;
  const before = addDays(plan.startDate, -7);
  const view = buildTodayView(store.getState(), before);
  assert.equal(view.preStart, true);
  assert.equal(view.isRestDay, true);
  assert.ok(view.restTitle.includes('计划开始'));
  assert.equal(view.todayTitle, '计划开始前');
  assert.equal(view.days[0].date, before);
  assert.ok(view.preStartText.includes('开始'));
  assert.equal(view.days.every((day) => day.restDay), true);
});

test('倒计时与比赛日期、周次一致', () => {
  const { store } = setup();
  const plan = store.getState().plan;
  const today = addDays(plan.raceDate, -30);
  const view = buildTodayView(store.getState(), today);
  assert.equal(view.countdownDays, 30);
  assert.equal(view.countdownText, '30');
  assert.equal(view.weekLabel.includes('第'), true);
  assert.equal(view.totalWeeks, 12);
  const raceDayView = buildTodayView(store.getState(), plan.raceDate);
  assert.equal(raceDayView.countdownText, '今天');
  assert.equal(raceDayView.todaySessions[0].kind, 'race');
});

test('计划页周次切换给出对应阶段的周次与课表', () => {
  const { store, today } = setup();
  const phaseOfWeek = (index: number) => buildPlanView(store.getState(), index, today).phaseLabel;
  assert.equal(phaseOfWeek(1), '基础期');
  assert.equal(phaseOfWeek(5), '进展期');
  assert.equal(phaseOfWeek(9), '巅峰期');
  assert.equal(phaseOfWeek(11), '减量期');
  assert.equal(phaseOfWeek(12), '比赛周');

  const week9 = buildPlanView(store.getState(), 9, today);
  assert.equal(week9.chips.length, 12);
  assert.equal(week9.chips.filter((chip) => chip.selected).length, 1);
  assert.equal(week9.sessions.length > 0, true);
});

test('周次越界时被夹到 1-12', () => {
  const { store, today } = setup();
  assert.equal(buildPlanView(store.getState(), 0, today).weekIndex, 1);
  assert.equal(buildPlanView(store.getState(), 99, today).weekIndex, 12);
  assert.equal(buildPlanView(store.getState(), Number.NaN, today).weekIndex, 1);
});

test('训练详情页能定位课次，并随完成状态变化', () => {
  const { store, today } = setup();
  const session = store.getState().plan.weeks[0].sessions[0];
  const before = buildSessionView(store.getState(), session.id, today);
  assert.equal(before.found, true);
  assert.equal(before.done, false);
  assert.equal(before.segments.length >= 2, true);
  assert.ok(before.safety.length > 10);

  store.toggleSession(session.id);
  const after = buildSessionView(store.getState(), session.id, today);
  assert.equal(after.done, true);
  assert.ok(after.doneText.includes('撤销'));

  const missing = buildSessionView(store.getState(), 'ghost', today);
  assert.equal(missing.found, false);
  assert.ok(missing.purpose.length > 0);
});

test('修改目标后，今日页的赛事信息与计划统计同步更新', () => {
  const { store } = setup();
  const before = buildTodayView(store.getState(), NOW.toISOString().slice(0, 10));
  store.setGoal({ raceName: '春季马拉松', targetTimeSec: 3 * 3600 + 30 * 60, raceDate: addDays(before.raceDateText ? store.getState().goal.raceDate : '2027-03-07', 7) });
  const after = buildTodayView(store.getState(), NOW.toISOString().slice(0, 10));
  assert.equal(after.raceName, '春季马拉松');
  assert.notEqual(after.raceDateText, before.raceDateText);
  const profile = buildProfileView(store.getState());
  assert.equal(profile.raceName, '春季马拉松');
  assert.equal(profile.planEndText.includes('3月'), true);
});
