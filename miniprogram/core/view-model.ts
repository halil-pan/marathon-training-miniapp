/**
 * 页面视图模型：把 store/plan 的领域数据整理成 WXML 直接可用的结构。
 * 保持纯函数（无 wx 调用），方便在 Node 里测试「今日/计划是否同步」。
 */

import { diffDays, fullDateLabel, shortDateLabel, startOfWeek, todayIso } from './date';
import { formatDuration, formatKm, formatPace, marathonPaceSec } from './pace';
import {
  PLAN_WEEKS,
  type Session,
  currentWeekIndex,
  daysToRace,
  sessionsOnDate,
  upcomingSessions,
  PHASE_META,
} from './plan';
import { type AppState, type DayCell, dayCellsForWeekStart, weekProgress } from './store';

export interface SessionCard {
  id: string;
  week: number;
  kind: string;
  title: string;
  kindLabel: string;
  intensity: string;
  intensityLabel: string;
  distanceText: string;
  durationText: string;
  paceText: string;
  date: string;
  dateText: string;
  weekday: string;
  done: boolean;
  isToday: boolean;
  isRace: boolean;
  purposeShort: string;
}

export interface WeekChip {
  index: number;
  label: string;
  phase: string;
  phaseLabel: string;
  selected: boolean;
  isCurrent: boolean;
  doneCount: number;
  plannedCount: number;
}

export interface PhaseBand {
  key: string;
  label: string;
  rangeText: string;
  selected: boolean;
}

export interface TodayView {
  dateLabel: string;
  weekIndex: number;
  totalWeeks: number;
  weekLabel: string;
  phase: string;
  phaseLabel: string;
  countdownDays: number;
  countdownText: string;
  raceDateText: string;
  raceName: string;
  targetTimeText: string;
  targetPaceText: string;
  weekPlannedText: string;
  weekDoneText: string;
  weekPercent: number;
  planPercent: number;
  days: Array<{
    date: string;
    label: string;
    dayOfMonth: number;
    isToday: boolean;
    isPast: boolean;
    restDay: boolean;
    done: boolean;
  }>;
  todaySessions: SessionCard[];
  upcoming: SessionCard[];
  isRestDay: boolean;
  preStart: boolean;
  preStartText: string;
  todayTitle: string;
  restTitle: string;
  restBody: string;
  coachTip: string;
  safetyNote: string;
}

export interface PlanView {
  weekIndex: number;
  weekLabel: string;
  phase: string;
  phaseLabel: string;
  rangeText: string;
  goalKmText: string;
  focus: string;
  strengthTip: string;
  chips: WeekChip[];
  phases: PhaseBand[];
  sessions: SessionCard[];
  progressText: string;
  progressPercent: number;
  plannedCount: number;
  doneCount: number;
  totalKmText: string;
  peakWeekText: string;
  sessionCountText: string;
  assessmentVerdict: string;
  assessmentMessage: string;
  readinessLevel: string;
  readinessMessage: string;
  peakLongText: string;
}

export interface SessionView {
  found: boolean;
  id: string;
  title: string;
  kindLabel: string;
  intensity: string;
  intensityLabel: string;
  weekLabel: string;
  phaseLabel: string;
  dateText: string;
  distanceText: string;
  durationText: string;
  paceText: string;
  paceHint: string;
  purpose: string;
  segments: Array<{ label: string; detail: string }>;
  safety: string;
  strengthTip: string;
  done: boolean;
  doneText: string;
  isRace: boolean;
}

export interface ProfileView {
  raceName: string;
  raceDate: string;
  raceDateText: string;
  targetTimeSec: number;
  targetTimeText: string;
  targetPaceText: string;
  weeklyKm: number;
  level: string;
  levelLabel: string;
  planStartText: string;
  planEndText: string;
  totalKmText: string;
  peakWeekText: string;
  sessionCountText: string;
  assessmentVerdict: string;
  assessmentMessage: string;
  readinessLevel: string;
  readinessMessage: string;
  peakLongText: string;
  weeklyKmLow: number;
  weeklyKmHigh: number;
}

const PHASE_ORDER = ['base', 'build', 'peak', 'taper', 'race'] as const;

function shortPurpose(purpose: string): string {
  const head = purpose.split('。')[0];
  return head.length > 34 ? `${head.slice(0, 34)}…` : head;
}

export function toSessionCard(session: Session, done: boolean, today: string): SessionCard {
  return {
    id: session.id,
    week: session.week,
    kind: session.kind,
    title: session.title,
    kindLabel: session.kind === 'race' ? '比赛日' : session.title,
    intensity: session.intensity,
    intensityLabel: session.intensityLabel,
    distanceText: `${formatKm(session.distanceKm)} 公里`,
    durationText: `约 ${session.durationMin} 分钟`,
    paceText: session.paceLabel,
    date: session.date,
    dateText: shortDateLabel(session.date),
    weekday: session.weekday,
    done,
    isToday: session.date === today,
    isRace: session.kind === 'race',
    purposeShort: shortPurpose(session.purpose),
  };
}

export function buildTodayView(state: AppState, today: string = todayIso()): TodayView {
  const plan = state.plan;
  const weekIndex = currentWeekIndex(plan, today);
  const week = plan.weeks[weekIndex - 1];
  const todays = sessionsOnDate(plan, today);
  // 计划可能还没开始（例如刚设了一个更远的比赛日），此时按当前自然周展示
  const preStart = today < plan.startDate;
  const inPlanWeek = Boolean(week) && today >= week.startDate && today <= week.endDate;
  const stripStart = inPlanWeek ? week.startDate : startOfWeek(today);
  const cells = dayCellsForWeekStart(state, stripStart, today);
  const stripSessions = cells.flatMap((cell) => cell.sessions);
  const stripDone = stripSessions.filter((session) => Boolean(state.completions[session.id]));
  const plannedKm = Math.round(cells.reduce((sum, cell) => sum + cell.plannedKm, 0));
  const doneKm = Math.round(stripDone.reduce((sum, session) => sum + session.distanceKm, 0) * 10) / 10;
  const stripRatio = stripSessions.length === 0 ? 0 : stripDone.length / stripSessions.length;
  const upcoming = upcomingSessions(plan, today, 3).filter((item) => item.session.date !== today);
  const countdown = daysToRace(plan, today);
  const sessions = plan.weeks.flatMap((item) => item.sessions);
  const doneTotal = sessions.filter((session) => Boolean(state.completions[session.id])).length;

  return {
    dateLabel: fullDateLabel(today),
    weekIndex,
    totalWeeks: PLAN_WEEKS,
    weekLabel: preStart ? `计划 ${shortDateLabel(plan.startDate)} 开始` : `第 ${weekIndex} / ${PLAN_WEEKS} 周`,
    phase: week ? week.phase : 'base',
    phaseLabel: week ? week.phaseLabel : '',
    countdownDays: countdown,
    countdownText: countdown > 0 ? String(countdown) : countdown === 0 ? '今天' : '已完成',
    raceDateText: fullDateLabel(plan.raceDate),
    raceName: plan.goal.raceName,
    targetTimeText: formatDuration(plan.goal.targetTimeSec),
    targetPaceText: formatPace(marathonPaceSec(plan.goal.targetTimeSec)),
    weekPlannedText: `${plannedKm} 公里`,
    weekDoneText: `${formatKm(doneKm)} 公里`,
    weekPercent: Math.round(stripRatio * 100),
    planPercent: sessions.length === 0 ? 0 : Math.round((doneTotal / sessions.length) * 100),
    days: cells.map((cell: DayCell) => ({
      date: cell.date,
      label: cell.label,
      dayOfMonth: cell.dayOfMonth,
      isToday: cell.isToday,
      isPast: cell.isPast,
      restDay: cell.restDay,
      done: cell.sessions.length > 0 && cell.doneCount === cell.sessions.length,
    })),
    todaySessions: todays.map((session) => toSessionCard(session, Boolean(state.completions[session.id]), today)),
    upcoming: upcoming.map((item) => toSessionCard(item.session, Boolean(state.completions[item.session.id]), today)),
    isRestDay: todays.length === 0,
    preStart,
    preStartText: `计划从 ${shortDateLabel(plan.startDate)} 开始`,
    todayTitle: preStart ? '计划开始前' : '今天练什么',
    restTitle: preStart ? '还没到计划开始日' : '今天是休息日',
    restBody: preStart
      ? '这段时间可以正常跑、睡好觉，把状态留给第 1 周。急着提前上量，通常只会让第一周就累。'
      : '休息日也是训练的一部分：睡眠、补碳水与放松比多跑 3 公里更有价值。如果很想动，可以散步 20 分钟。',
    coachTip: week ? week.focus : '按计划出门，把节奏放在能长期坚持的位置。',
    safetyNote:
      '训练中出现胸痛、晕厥前兆、异常心悸请立即停止并就医。计划是产品默认值，不替代医生或教练的个体化判断。',
  };
}

export function buildPlanView(state: AppState, weekIndex: number, today: string = todayIso()): PlanView {
  const plan = state.plan;
  const safeIndex = Math.min(PLAN_WEEKS, Math.max(1, Math.round(Number(weekIndex) || 1)));
  const week = plan.weeks[safeIndex - 1];
  const progress = weekProgress(state, safeIndex);
  const current = currentWeekIndex(plan, today);

  return {
    weekIndex: safeIndex,
    weekLabel: `第 ${safeIndex} / ${PLAN_WEEKS} 周`,
    phase: week.phase,
    phaseLabel: week.phaseLabel,
    rangeText: `${shortDateLabel(week.startDate)} - ${shortDateLabel(week.endDate)}`,
    goalKmText: `${week.goalKm} 公里`,
    focus: week.focus,
    strengthTip: week.strengthTip,
    chips: plan.weeks.map((item) => {
      const itemProgress = weekProgress(state, item.index);
      return {
        index: item.index,
        label: `W${item.index}`,
        phase: item.phase,
        phaseLabel: item.phaseLabel,
        selected: item.index === safeIndex,
        isCurrent: item.index === current,
        doneCount: itemProgress.doneCount,
        plannedCount: itemProgress.plannedCount,
      };
    }),
    phases: PHASE_ORDER.map((key) => {
      const meta = PHASE_META[key];
      const from = meta.weeks[0];
      const to = meta.weeks[1];
      return {
        key,
        label: meta.label,
        rangeText: from === to ? `W${from}` : `W${from}-${to}`,
        selected: safeIndex >= from && safeIndex <= to,
      };
    }),
    sessions: week.sessions.map((session) =>
      toSessionCard(session, Boolean(state.completions[session.id]), today),
    ),
    progressText: `${progress.doneCount}/${progress.plannedCount} 次 · ${formatKm(progress.doneKm)}/${progress.plannedKm} 公里`,
    progressPercent: Math.round(progress.ratio * 100),
    plannedCount: progress.plannedCount,
    doneCount: progress.doneCount,
    totalKmText: `${plan.totalKm} 公里`,
    peakWeekText: `${plan.peakWeekKm} 公里`,
    sessionCountText: `${plan.sessionCount} 次`,
    assessmentVerdict: plan.assessment.verdict,
    assessmentMessage: plan.assessment.message,
    readinessLevel: plan.readiness.level,
    readinessMessage: plan.readiness.message,
    peakLongText: `${plan.peakLongKm} 公里`,
  };
}

export function buildSessionView(state: AppState, sessionId: string, today: string = todayIso()): SessionView {
  const plan = state.plan;
  const session = plan.weeks.flatMap((item) => item.sessions).find((item) => item.id === sessionId);
  if (!session) {
    return {
      found: false,
      id: sessionId,
      title: '训练不存在',
      kindLabel: '',
      intensity: 'low',
      intensityLabel: '',
      weekLabel: '',
      phaseLabel: '',
      dateText: '',
      distanceText: '',
      durationText: '',
      paceText: '',
      paceHint: '',
      purpose: '这条训练来自旧版本计划，可能因为目标变更被重新生成。返回计划页看看当前安排。',
      segments: [],
      safety: '',
      strengthTip: '',
      done: false,
      doneText: '',
      isRace: false,
    };
  }
  const week = plan.weeks[session.week - 1];
  const done = Boolean(state.completions[session.id]);
  const daysFromToday = diffDays(today, session.date);
  return {
    found: true,
    id: session.id,
    title: session.title,
    kindLabel: session.title,
    intensity: session.intensity,
    intensityLabel: session.intensityLabel,
    weekLabel: `第 ${session.week} 周 · ${week.phaseLabel}`,
    phaseLabel: week.phaseLabel,
    dateText: `${fullDateLabel(session.date)}${daysFromToday === 0 ? ' · 今天' : daysFromToday > 0 ? ` · ${daysFromToday} 天后` : ` · ${-daysFromToday} 天前`}`,
    distanceText: `${formatKm(session.distanceKm)} 公里`,
    durationText: `${session.durationMin} 分钟`,
    paceText: session.paceLabel,
    paceHint: session.paceHint,
    purpose: session.purpose,
    segments: session.segments,
    safety: session.safety,
    strengthTip: session.strengthTip,
    done,
    doneText: done ? '已完成 · 点击撤销' : '标记为已完成',
    isRace: session.kind === 'race',
  };
}

export function buildProfileView(state: AppState): ProfileView {
  const plan = state.plan;
  const goal = state.goal;
  return {
    raceName: goal.raceName,
    raceDate: goal.raceDate,
    raceDateText: fullDateLabel(goal.raceDate),
    targetTimeSec: goal.targetTimeSec,
    targetTimeText: formatDuration(goal.targetTimeSec),
    targetPaceText: `${formatPace(marathonPaceSec(goal.targetTimeSec))}/km`,
    weeklyKm: goal.weeklyKm,
    level: goal.level,
    levelLabel:
      goal.level === 'beginner' ? '入门：能连续跑 5-10 公里' : goal.level === 'intermediate' ? '进阶：跑过半马或全马' : '高阶：多年系统训练',
    planStartText: fullDateLabel(plan.startDate),
    planEndText: `${fullDateLabel(plan.startDate)} - ${fullDateLabel(plan.raceDate)}`,
    totalKmText: `${plan.totalKm} 公里`,
    peakWeekText: `${plan.peakWeekKm} 公里`,
    sessionCountText: `${plan.sessionCount} 次`,
    assessmentVerdict: plan.assessment.verdict,
    assessmentMessage: plan.assessment.message,
    readinessLevel: plan.readiness.level,
    readinessMessage: plan.readiness.message,
    peakLongText: `${plan.peakLongKm} 公里`,
    weeklyKmLow: 12,
    weeklyKmHigh: 100,
  };
}
