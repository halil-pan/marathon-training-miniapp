/**
 * 计划状态与训练完成状态（纯逻辑）。
 *
 * 设计要点：
 * - 页面不直接读写 storage，只经过 store，避免「今日」和「计划」两页状态不一致。
 * - 完成记录以 session id（周次 + 日期 + 类型）为键，重建计划后自动清理失效记录。
 */

import { addDays, todayIso } from './date';
import {
  PLAN_WEEKS,
  type Goal,
  type Plan,
  type Session,
  createPlan,
  defaultGoal,
  findSession,
  goalSignature,
  normalizeGoal,
} from './plan';

export const STATE_VERSION = 1;
export const STATE_KEY = 'marathon-training.state.v1';

export interface StorageAdapter {
  read(key: string): string | null;
  write(key: string, value: string): void;
}

export interface AppState {
  version: number;
  goal: Goal;
  plan: Plan;
  /** sessionId → 完成时间（ISO 字符串） */
  completions: Record<string, string>;
  updatedAt: string;
}

export interface StoreOptions {
  key?: string;
  now?: () => Date;
}

export interface Store {
  getState(): AppState;
  subscribe(listener: (state: AppState) => void): () => void;
  setGoal(goal: Partial<Goal>): AppState;
  toggleSession(sessionId: string): AppState;
  reset(): AppState;
}

export function memoryStorage(): StorageAdapter & { snapshot(): Map<string, string> } {
  const data = new Map<string, string>();
  return {
    read(key) {
      return data.has(key) ? String(data.get(key)) : null;
    },
    write(key, value) {
      data.set(key, value);
    },
    snapshot() {
      return new Map(data);
    },
  };
}

export function createInitialState(goal?: Partial<Goal>, now: Date = new Date()): AppState {
  const normalized = normalizeGoal(goal || defaultGoal(todayIso(now)), todayIso(now));
  return {
    version: STATE_VERSION,
    goal: normalized,
    plan: createPlan(normalized, now),
    completions: {},
    updatedAt: now.toISOString(),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidPlan(value: unknown): value is Plan {
  if (!isRecord(value)) {
    return false;
  }
  const weeks = value.weeks;
  if (!Array.isArray(weeks) || weeks.length !== PLAN_WEEKS) {
    return false;
  }
  return weeks.every((week) => isRecord(week) && Array.isArray((week as Record<string, unknown>).sessions));
}

function sanitizeCompletions(raw: unknown, plan: Plan): Record<string, string> {
  const result: Record<string, string> = {};
  if (!isRecord(raw)) {
    return result;
  }
  Object.keys(raw).forEach((id) => {
    const value = raw[id];
    if (typeof value === 'string' && findSession(plan, id)) {
      result[id] = value;
    }
  });
  return result;
}

export function hydrate(raw: string | null, now: Date = new Date()): AppState {
  if (!raw) {
    return createInitialState(undefined, now);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    return createInitialState(undefined, now);
  }
  if (!isRecord(parsed) || !isValidPlan(parsed.plan)) {
    return createInitialState(undefined, now);
  }
  const goal = normalizeGoal(isRecord(parsed.goal) ? (parsed.goal as Partial<Goal>) : undefined, todayIso(now));
  const storedPlan = parsed.plan as Plan;
  const plan = goalSignature(storedPlan.goal) === goalSignature(goal) ? storedPlan : createPlan(goal, now);
  return {
    version: STATE_VERSION,
    goal,
    plan,
    completions: sanitizeCompletions(parsed.completions, plan),
    updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : now.toISOString(),
  };
}

export function createStore(storage: StorageAdapter, options: StoreOptions = {}): Store {
  const key = options.key || STATE_KEY;
  const now = options.now || (() => new Date());
  const listeners = new Set<(state: AppState) => void>();
  const raw = storage.read(key);
  let state = hydrate(raw, now());
  if (raw === null) {
    // 首次启动就把默认计划固化下来，保证各页面读到同一份 id
    storage.write(key, JSON.stringify(state));
  }

  function commit(next: AppState): AppState {
    state = next;
    storage.write(key, JSON.stringify(next));
    listeners.forEach((listener) => listener(state));
    return state;
  }

  return {
    getState() {
      return state;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setGoal(partial) {
      const at = now();
      const goal = normalizeGoal({ ...state.goal, ...partial }, todayIso(at));
      const unchanged = goalSignature(goal) === goalSignature(state.goal);
      const plan = unchanged ? state.plan : createPlan(goal, at);
      return commit({
        version: STATE_VERSION,
        goal,
        plan,
        completions: unchanged ? state.completions : sanitizeCompletions(state.completions, plan),
        updatedAt: at.toISOString(),
      });
    },
    toggleSession(sessionId) {
      if (!findSession(state.plan, sessionId)) {
        return state;
      }
      const at = now();
      const completions = { ...state.completions };
      if (completions[sessionId]) {
        delete completions[sessionId];
      } else {
        completions[sessionId] = at.toISOString();
      }
      return commit({ ...state, completions, updatedAt: at.toISOString() });
    },
    reset() {
      const at = now();
      const plan = createPlan(state.goal, at);
      return commit({
        version: STATE_VERSION,
        goal: state.goal,
        plan,
        completions: {},
        updatedAt: at.toISOString(),
      });
    },
  };
}

export interface WeekProgress {
  weekIndex: number;
  plannedKm: number;
  doneKm: number;
  plannedCount: number;
  doneCount: number;
  ratio: number;
}

export function isCompleted(state: AppState, sessionId: string): boolean {
  return Boolean(state.completions[sessionId]);
}

export function weekProgress(state: AppState, weekIndex: number): WeekProgress {
  const week = state.plan.weeks.find((item) => item.index === weekIndex);
  if (!week) {
    return { weekIndex, plannedKm: 0, doneKm: 0, plannedCount: 0, doneCount: 0, ratio: 0 };
  }
  let doneKm = 0;
  let doneCount = 0;
  week.sessions.forEach((session) => {
    if (isCompleted(state, session.id)) {
      doneKm += session.distanceKm;
      doneCount += 1;
    }
  });
  return {
    weekIndex,
    plannedKm: Math.round(week.goalKm),
    doneKm: Math.round(doneKm * 10) / 10,
    plannedCount: week.sessions.length,
    doneCount,
    ratio: week.sessions.length === 0 ? 0 : doneCount / week.sessions.length,
  };
}

export interface DayCell {
  date: string;
  label: string;
  dayOfMonth: number;
  isToday: boolean;
  isPast: boolean;
  sessions: Session[];
  doneCount: number;
  plannedKm: number;
  restDay: boolean;
}

const DAY_LABELS = ['一', '二', '三', '四', '五', '六', '日'];

/**
 * 以任意一周的周一为起点生成 7 天视图。
 * 「今日」页在计划未开始时也用它展示当前自然周（此时没有任何课次）。
 */
export function dayCellsForWeekStart(state: AppState, weekStart: string, today: string): DayCell[] {
  const allSessions = state.plan.weeks.flatMap((week) => week.sessions);
  return DAY_LABELS.map((label, index) => {
    const iso = addDays(weekStart, index);
    const dayOfMonth = Number(iso.slice(8, 10));
    const sessions = allSessions.filter((session) => session.date === iso);
    const doneCount = sessions.filter((session) => isCompleted(state, session.id)).length;
    return {
      date: iso,
      label,
      dayOfMonth,
      isToday: iso === today,
      isPast: iso < today,
      sessions,
      doneCount,
      plannedKm: Math.round(sessions.reduce((sum, session) => sum + session.distanceKm, 0) * 10) / 10,
      restDay: sessions.length === 0,
    };
  });
}

export function weekDayCells(state: AppState, weekIndex: number, today: string): DayCell[] {
  const week = state.plan.weeks.find((item) => item.index === weekIndex);
  if (!week) {
    return [];
  }
  return dayCellsForWeekStart(state, week.startDate, today);
}

