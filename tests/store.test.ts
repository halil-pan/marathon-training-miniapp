import assert from 'node:assert/strict';
import { test } from 'node:test';

import { addDays } from '../miniprogram/core/date';
import { createPlan, normalizeGoal } from '../miniprogram/core/plan';
import { STATE_KEY, createInitialState, createStore, hydrate, memoryStorage, weekDayCells, weekProgress } from '../miniprogram/core/store';

const NOW = new Date('2026-12-09T09:00:00Z');
const fixedNow = { now: () => NOW };

test('初始状态写入 storage，可被新实例读回（模拟切页/冷启动）', () => {
  const storage = memoryStorage();
  const store = createStore(storage, fixedNow);
  const state = store.getState();
  assert.equal(state.plan.weeks.length, 12);
  assert.ok(storage.read(STATE_KEY));

  const reloaded = createStore(storage, fixedNow);
  assert.equal(reloaded.getState().plan.signature, state.plan.signature);
});

test('完成状态持久化，并在多个 store 实例间同步', () => {
  const storage = memoryStorage();
  const pageA = createStore(storage, fixedNow);
  const session = pageA.getState().plan.weeks[0].sessions[0];

  pageA.toggleSession(session.id);
  assert.equal(pageA.getState().completions[session.id] !== undefined, true);

  // 「计划」页重新读取（另一个实例）
  const pageB = createStore(storage, fixedNow);
  assert.equal(Boolean(pageB.getState().completions[session.id]), true);

  // 再次点击撤销
  pageB.toggleSession(session.id);
  assert.equal(Boolean(pageB.getState().completions[session.id]), false);
  assert.equal(Boolean(createStore(storage, fixedNow).getState().completions[session.id]), false);
});

test('订阅者在状态变化时收到通知，取消订阅后不再收到', () => {
  const storage = memoryStorage();
  const store = createStore(storage, fixedNow);
  let calls = 0;
  const unsubscribe = store.subscribe(() => {
    calls += 1;
  });
  const session = store.getState().plan.weeks[1].sessions[0];
  store.toggleSession(session.id);
  assert.equal(calls, 1);
  unsubscribe();
  store.toggleSession(session.id);
  assert.equal(calls, 1);
});

test('未知 session id 不会被写入完成记录', () => {
  const store = createStore(memoryStorage(), fixedNow);
  const before = store.getState();
  const after = store.toggleSession('no-such-session');
  assert.equal(after, before);
  assert.deepEqual(after.completions, {});
});

test('修改目标后重建计划：日期更新，失效的完成记录被清理，仍有效的保留', () => {
  const storage = memoryStorage();
  const store = createStore(storage, fixedNow);
  const sameDaySession = store.getState().plan.weeks[0].sessions[0];
  store.toggleSession(sameDaySession.id);

  // 只改目标成绩：日期不变，完成记录应保留
  store.setGoal({ targetTimeSec: 3 * 3600 + 50 * 60 });
  assert.equal(Boolean(store.getState().completions[sameDaySession.id]), true);
  const newPace = store.getState().plan.weeks[0].sessions[0].paceSec;
  assert.notEqual(newPace, createPlan(normalizeGoal(store.getState().goal), NOW).weeks[0].sessions[0].paceSec + 1);

  // 改比赛日期：所有课次日期后移，旧完成记录应被清理
  store.setGoal({ raceDate: addDays(store.getState().goal.raceDate, 21) });
  assert.deepEqual(store.getState().completions, {});
  assert.equal(store.getState().plan.weeks[0].sessions.length > 0, true);
});

test('setGoal 的脏输入被规范化，计划仍然可用', () => {
  const store = createStore(memoryStorage(), fixedNow);
  store.setGoal({ weeklyKm: 9999, targetTimeSec: -10, raceName: '   ' });
  const state = store.getState();
  assert.equal(state.goal.weeklyKm, 160);
  assert.equal(state.goal.targetTimeSec, 150 * 60);
  assert.equal(state.goal.raceName, '目标马拉松');
  assert.equal(state.plan.weeks.length, 12);
});

test('reset 保留目标但清空完成记录', () => {
  const store = createStore(memoryStorage(), fixedNow);
  const session = store.getState().plan.weeks[3].sessions[0];
  store.toggleSession(session.id);
  const goal = store.getState().goal;
  store.reset();
  assert.deepEqual(store.getState().completions, {});
  assert.deepEqual(store.getState().goal, goal);
});

test('损坏或过期的 storage 内容降级为默认计划', () => {
  const broken = hydrate('{not json', NOW);
  assert.equal(broken.plan.weeks.length, 12);
  const wrongShape = hydrate(JSON.stringify({ plan: { weeks: [] } }), NOW);
  assert.equal(wrongShape.plan.weeks.length, 12);
});

test('hydrate 会丢弃不属于当前计划的完成记录', () => {
  const base = createInitialState(undefined, NOW);
  const raw = JSON.stringify({
    ...base,
    completions: { 'ghost-session': NOW.toISOString(), [base.plan.weeks[0].sessions[0].id]: NOW.toISOString() },
  });
  const state = hydrate(raw, NOW);
  assert.equal(Object.keys(state.completions).length, 1);
});

test('weekProgress 统计与完成记录一致', () => {
  const store = createStore(memoryStorage(), fixedNow);
  const week = store.getState().plan.weeks[0];
  assert.equal(weekProgress(store.getState(), 1).doneCount, 0);
  store.toggleSession(week.sessions[0].id);
  const progress = weekProgress(store.getState(), 1);
  assert.equal(progress.doneCount, 1);
  assert.equal(progress.plannedCount, week.sessions.length);
  assert.ok(progress.doneKm > 0 && progress.doneKm <= progress.plannedKm);
  assert.ok(progress.ratio > 0 && progress.ratio < 1);
});

test('周视图包含 7 天，训练日与休息日正确定位', () => {
  const store = createStore(memoryStorage(), fixedNow);
  const state = store.getState();
  const week = state.plan.weeks[0];
  const cells = weekDayCells(state, 1, week.startDate);
  assert.equal(cells.length, 7);
  assert.equal(cells[0].date, week.startDate);
  assert.equal(cells[0].label, '一');
  assert.equal(cells.filter((cell) => cell.sessions.length > 0).length, week.sessions.length);
  assert.ok(cells.some((cell) => cell.restDay));
  assert.equal(cells[0].isToday, true);
  assert.equal(cells[6].plannedKm >= 0, true);
});
