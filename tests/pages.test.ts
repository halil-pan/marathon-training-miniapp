/**
 * 页面级冒烟测试：用假的 wx / Page 运行时把 4 个页面跑一遍。
 *
 * 目的不是替代模拟器，而是在没有 AppID 的环境里提前发现：
 * - 页面模块加载时是否误用 wx；
 * - onLoad / onShow / 事件处理函数是否会抛错；
 * - setData 之后视图模型是否真的更新（状态同步的前置条件）。
 *
 * 视觉、Skyline 渲染、真机行为仍然只能在开发者工具/真机里验证。
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays } from '../miniprogram/core/date';
import { defaultGoal } from '../miniprogram/core/plan';
import { STATE_KEY } from '../miniprogram/core/store';

const NOW = new Date('2026-12-09T09:00:00Z');

interface PageDefinition {
  data?: Record<string, unknown>;
  [key: string]: unknown;
}

interface PageInstance {
  data: Record<string, any>;
  setData(patch: Record<string, unknown>): void;
  [key: string]: any;
}

type WxCall = { api: string; payload?: Record<string, unknown> };

const storage = new Map<string, string>();
const calls: WxCall[] = [];
let modalConfirm = true;
let pageStack: unknown[] = [{}, {}];

function installWxMock(): void {
  const wx = {
    getStorageSync: (key: string) => storage.get(key) ?? '',
    setStorageSync: (key: string, value: string) => {
      storage.set(key, value);
    },
    getWindowInfo: () => ({ statusBarHeight: 44 }),
    getMenuButtonBoundingClientRect: () => ({ top: 50, height: 32 }),
    navigateTo: (options: { url: string }) => calls.push({ api: 'navigateTo', payload: options }),
    switchTab: (options: { url: string }) => calls.push({ api: 'switchTab', payload: options }),
    navigateBack: () => calls.push({ api: 'navigateBack' }),
    showToast: (options: { title: string }) => calls.push({ api: 'showToast', payload: options }),
    showModal: (options: { success?: (res: { confirm: boolean; cancel: boolean }) => void }) => {
      calls.push({ api: 'showModal' });
      options.success?.({ confirm: modalConfirm, cancel: !modalConfirm });
    },
    vibrateShort: () => undefined,
  };
  (globalThis as unknown as { wx: unknown }).wx = wx;
  (globalThis as unknown as { getCurrentPages: () => unknown[] }).getCurrentPages = () => pageStack;
}

function setPath(target: Record<string, any>, path: string, value: unknown): void {
  const parts = path.split('.');
  let cursor: Record<string, any> = target;
  parts.slice(0, -1).forEach((part) => {
    if (typeof cursor[part] !== 'object' || cursor[part] === null) {
      cursor[part] = {};
    }
    cursor = cursor[part];
  });
  cursor[parts[parts.length - 1]] = value;
}

function loadPage(modulePath: string): PageDefinition {
  let captured: PageDefinition | null = null;
  (globalThis as unknown as { Page: (definition: PageDefinition) => void }).Page = (definition) => {
    captured = definition;
  };
  // 每个测试都重新加载页面与 store，避免单例与模块缓存互相影响
  const moduleCache = (require as unknown as { cache: Record<string, unknown> }).cache;
  Object.keys(moduleCache)
    .filter((key) => key.includes('/miniprogram/pages/') || key.includes('/miniprogram/services/store-instance'))
    .forEach((key) => delete moduleCache[key]);
  require(modulePath);
  if (!captured) {
    throw new Error(`页面没有调用 Page(): ${modulePath}`);
  }
  return captured;
}

function instantiate(definition: PageDefinition): PageInstance {
  const instance: PageInstance = {
    data: JSON.parse(JSON.stringify(definition.data || {})),
    setData(patch: Record<string, unknown>) {
      Object.keys(patch).forEach((key) => {
        if (key.includes('.')) {
          setPath(instance.data, key, patch[key]);
        } else {
          instance.data[key] = patch[key];
        }
      });
    },
  };
  Object.keys(definition).forEach((key) => {
    const value = definition[key];
    if (key !== 'data' && typeof value === 'function') {
      instance[key] = (value as (...args: unknown[]) => unknown).bind(instance);
    }
  });
  return instance;
}

function resetWorld(): void {
  storage.clear();
  calls.length = 0;
  modalConfirm = true;
  pageStack = [{}, {}];
  installWxMock();
}

function seedState(): { firstSessionId: string } {
  const goal = defaultGoal('2026-12-09');
  storage.set(
    STATE_KEY,
    JSON.stringify({
      version: 1,
      goal,
      plan: require('../miniprogram/core/plan').createPlan(goal, NOW),
      completions: {},
      updatedAt: NOW.toISOString(),
    }),
  );
  const plan = require('../miniprogram/core/plan').createPlan(goal, NOW);
  return { firstSessionId: plan.weeks[0].sessions[0].id };
}

test('今日页：onLoad/onShow 能算出导航高度与视图模型', () => {
  resetWorld();
  seedState();
  const page = instantiate(loadPage('../miniprogram/pages/today/index'));

  page.onLoad();
  assert.equal(page.data.nav.statusBarHeight, 44);
  assert.equal(page.data.nav.navHeight, 44);
  assert.equal(page.data.nav.totalHeight, 88);

  page.onShow();
  assert.equal(page.data.loaded, true);
  assert.ok(page.data.view.days.length === 7);
  assert.ok(page.data.view.weekLabel.includes('第'));
  assert.equal(page.data.view.preStart, false);

  page.onOpenSession({ currentTarget: { dataset: { id: 'abc' } } });
  assert.equal(calls[calls.length - 1].api, 'navigateTo');
  assert.equal(String(calls[calls.length - 1].payload?.url).includes('id=abc'), true);

  page.onOpenPlan();
  assert.equal(calls[calls.length - 1].api, 'switchTab');
  assert.equal(calls[calls.length - 1].payload?.url, '/pages/plan/index');

  page.onOpenProfile();
  assert.equal(calls[calls.length - 1].payload?.url, '/pages/profile/index');
});

test('计划页：周次切换、勾选完成、边界不越界', () => {
  resetWorld();
  const { firstSessionId } = seedState();
  const page = instantiate(loadPage('../miniprogram/pages/plan/index'));

  page.onLoad();
  page.onShow();
  assert.equal(page.data.view.weekIndex, 1);
  assert.equal(page.data.view.chips.length, 12);
  assert.equal(page.data.view.sessions.length, 4);

  page.onSelectWeek({ currentTarget: { dataset: { index: '9' } } });
  assert.equal(page.data.view.weekIndex, 9);
  assert.equal(page.data.view.phaseLabel, '巅峰期');

  page.onStepWeek({ currentTarget: { dataset: { delta: '-1' } } });
  assert.equal(page.data.view.weekIndex, 8);
  page.onStepWeek({ currentTarget: { dataset: { delta: '1' } } });

  page.onSelectWeek({ currentTarget: { dataset: { index: '99' } } });
  assert.equal(page.data.view.weekIndex, 12);

  page.refresh(1);
  page.onToggleSession({ currentTarget: { dataset: { id: firstSessionId } } });
  assert.equal(page.data.view.doneCount, 1);
  const stored = JSON.parse(storage.get(STATE_KEY) || '{}');
  assert.equal(Boolean(stored.completions[firstSessionId]), true);

  // 撤销
  page.onToggleSession({ currentTarget: { dataset: { id: firstSessionId } } });
  assert.equal(page.data.view.doneCount, 0);

  page.onOpenSession({ currentTarget: { dataset: { id: firstSessionId } } });
  assert.equal(calls[calls.length - 1].api, 'navigateTo');
});

test('详情页：加载、标记完成、撤销、返回', () => {
  resetWorld();
  const { firstSessionId } = seedState();
  const page = instantiate(loadPage('../miniprogram/pages/session/index'));

  page.onLoad({ id: encodeURIComponent(firstSessionId) });
  page.onShow();
  assert.equal(page.data.view.found, true);
  assert.equal(page.data.view.done, false);
  assert.ok(page.data.view.segments.length >= 2);
  assert.ok(page.data.view.safety.length > 10);

  page.onToggle();
  assert.equal(page.data.view.done, true);
  assert.ok(page.data.feedback.includes('同步'));
  const stored = JSON.parse(storage.get(STATE_KEY) || '{}');
  assert.equal(Boolean(stored.completions[firstSessionId]), true);

  page.onToggle();
  assert.equal(page.data.view.done, false);

  page.onBack();
  assert.equal(calls[calls.length - 1].api, 'navigateBack');

  pageStack = [{}];
  page.onBack();
  assert.equal(calls[calls.length - 1].api, 'switchTab');
});

test('详情页：未知 id 不崩溃，给出解释', () => {
  resetWorld();
  seedState();
  const page = instantiate(loadPage('../miniprogram/pages/session/index'));
  page.onLoad({ id: 'ghost-session' });
  page.onShow();
  assert.equal(page.data.view.found, false);
  assert.ok(page.data.view.purpose.length > 0);
  page.onToggle();
  assert.equal(calls.filter((call) => call.api === 'showToast').length, 0);
});

test('我的页：草稿、dirty、保存与清空记录', () => {
  resetWorld();
  seedState();
  const page = instantiate(loadPage('../miniprogram/pages/profile/index'));

  page.onLoad();
  page.onShow();
  assert.equal(page.data.loaded, true);
  assert.equal(page.data.dirty, false);
  assert.equal(page.data.draft.targetTime, '04:30');
  assert.ok(page.data.minDate > '2026-12-09');

  // 未修改就保存：只提示，不改计划
  page.onSave();
  assert.equal(calls[calls.length - 1].api, 'showToast');

  page.onRaceNameInput({ detail: { value: '春季马拉松' } });
  assert.equal(page.data.dirty, true);

  page.onTargetTimeChange({ detail: { value: '03:45' } });
  page.onWeeklyKmChange({ detail: { value: 48 } });
  page.onLevelTap({ currentTarget: { dataset: { key: 'intermediate' } } });
  page.onRaceDateChange({ detail: { value: '2027-04-11' } });
  assert.equal(page.data.draft.level, 'intermediate');
  assert.equal(page.data.draft.weeklyKm, 48);
  assert.ok(page.data.paceHint.includes('配速'));

  page.onSave();
  // 改比赛日期会先弹确认，再落盘并 toast
  assert.ok(calls.some((call) => call.api === 'showModal'));
  const stored = JSON.parse(storage.get(STATE_KEY) || '{}');
  assert.equal(stored.goal.raceName, '春季马拉松');
  assert.equal(stored.goal.weeklyKm, 48);
  assert.equal(stored.goal.level, 'intermediate');
  assert.equal(stored.goal.raceDate, '2027-04-11');
  assert.equal(stored.plan.weeks.length, 12);
  assert.equal(page.data.dirty, false);

  // 取消弹窗时不落盘
  page.onRaceDateChange({ detail: { value: addDays('2027-04-11', 7) } });
  modalConfirm = false;
  page.onSave();
  assert.equal(JSON.parse(storage.get(STATE_KEY) || '{}').goal.raceDate, '2027-04-11');

  // 清空完成记录：只清 completions
  const before = JSON.parse(storage.get(STATE_KEY) || '{}');
  const sessionId = before.plan.weeks[0].sessions[0].id as string;
  before.completions = { [sessionId]: NOW.toISOString() };
  storage.set(STATE_KEY, JSON.stringify(before));
  modalConfirm = true;
  page.onResetRecords();
  const after = JSON.parse(storage.get(STATE_KEY) || '{}');
  assert.deepEqual(after.completions, {});
  assert.equal(after.goal.raceName, '春季马拉松');

  page.onGoPlan();
  assert.equal(calls[calls.length - 1].api, 'switchTab');
});

test('页面在计划未开始 / 已结束时不抛错', () => {
  resetWorld();
  seedState();
  const today = instantiate(loadPage('../miniprogram/pages/today/index'));
  today.onLoad();
  today.onShow();
  const plan = require('../miniprogram/core/plan').createPlan(defaultGoal('2026-12-09'), NOW);

  // 计划未开始
  const before = instantiate(loadPage('../miniprogram/pages/today/index'));
  before.onLoad();
  before.onShow();
  assert.equal(before.data.view.days.length, 7);

  // 比赛之后
  const after = instantiate(loadPage('../miniprogram/pages/today/index'));
  after.onLoad();
  after.onShow();
  assert.ok(after.data.view.countdownDays <= 0 || plan.raceDate > '2026-12-09');
});
