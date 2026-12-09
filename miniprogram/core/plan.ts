/**
 * 12 周马拉松计划的生成逻辑（纯函数，不依赖 wx API，可在 Node 中测试）。
 *
 * 这里的强度分配、周跑量倍数、配速推导都是**产品默认值（启发式）**，
 * 不是医学建议，也不是对成绩的承诺。理论依据见 docs/training-science.md。
 */

import {
  addDays,
  diffDays,
  isIsoDate,
  startOfWeek,
  todayIso,
  weekdayLabel,
} from './date';
import {
  MARATHON_KM,
  durationForDistance,
  formatDuration,
  formatPace,
  formatPaceRange,
  marathonPaceSec,
} from './pace';

export type TrainingLevel = 'beginner' | 'intermediate' | 'advanced';
export type PhaseKey = 'base' | 'build' | 'peak' | 'taper' | 'race';
export type SessionKind =
  | 'easy'
  | 'long'
  | 'tempo'
  | 'interval'
  | 'strides'
  | 'racePace'
  | 'sharpener'
  | 'race';
export type Intensity = 'low' | 'moderate' | 'high';

export interface Goal {
  raceName: string;
  /** `YYYY-MM-DD` */
  raceDate: string;
  /** 目标完赛时间（秒） */
  targetTimeSec: number;
  /** 当前/计划中的周跑量基准（公里） */
  weeklyKm: number;
  level: TrainingLevel;
}

export interface SessionSegment {
  label: string;
  detail: string;
}

export interface Session {
  id: string;
  week: number;
  date: string;
  weekday: string;
  kind: SessionKind;
  title: string;
  intensity: Intensity;
  intensityLabel: string;
  purpose: string;
  distanceKm: number;
  durationMin: number;
  paceSec: number;
  paceLabel: string;
  paceHint: string;
  segments: SessionSegment[];
  safety: string;
  strengthTip: string;
}

export interface Week {
  index: number;
  phase: PhaseKey;
  phaseLabel: string;
  startDate: string;
  endDate: string;
  goalKm: number;
  focus: string;
  strengthTip: string;
  sessions: Session[];
}

export interface GoalAssessment {
  verdict: 'ok' | 'aggressive' | 'conservative';
  targetPaceSec: number;
  benchmarkPaceSec: number;
  message: string;
}

export interface ReadinessNote {
  level: 'ok' | 'low-volume';
  peakLongKm: number;
  message: string;
}

export interface Plan {
  signature: string;
  generatedAt: string;
  goal: Goal;
  startDate: string;
  raceDate: string;
  weeks: Week[];
  totalKm: number;
  peakWeekKm: number;
  peakLongKm: number;
  sessionCount: number;
  assessment: GoalAssessment;
  readiness: ReadinessNote;
}

export const PLAN_WEEKS = 12;

export const KIND_LABEL: Record<SessionKind, string> = {
  easy: '轻松跑',
  long: '长距离',
  tempo: '节奏跑',
  interval: '间歇跑',
  strides: '加速跑',
  racePace: '比赛配速',
  sharpener: '赛前激活',
  race: '比赛',
};

export const INTENSITY_LABEL: Record<Intensity, string> = {
  low: '低强度',
  moderate: '中等强度',
  high: '高强度',
};

export const PHASE_META: Record<PhaseKey, { label: string; weeks: [number, number]; summary: string }> = {
  base: { label: '基础期', weeks: [1, 4], summary: '建立有氧底座，先把「每周都跑得下来」变成习惯' },
  build: { label: '进展期', weeks: [5, 8], summary: '加入少量质量课，让身体适应更长时间的较快配速' },
  peak: { label: '巅峰期', weeks: [9, 10], summary: '围绕比赛配速做专项，同时保持恢复空间' },
  taper: { label: '减量期', weeks: [11, 11], summary: '降低跑量、保留一点强度，把疲劳卸掉' },
  race: { label: '比赛周', weeks: [12, 12], summary: '以恢复和补给演练为主，比赛日按计划出发' },
};

/**
 * 各阶段每周跑量相对「周跑量基准」的倍数。属于产品默认值。
 * 最后一周的周跑量由「比赛 + 两次短轻松跑」的实际距离决定，这里的 0.4 只是占位。
 */
export const WEEK_MULTIPLIERS = [0.8, 0.9, 0.95, 1.0, 1.05, 1.1, 0.9, 1.15, 1.2, 1.1, 0.65, 0.4];

/** 不同水平的周跑量上限，避免默认值把大众跑者推向精英训练量。 */
export const LEVEL_VOLUME_CAP: Record<TrainingLevel, number> = {
  beginner: 55,
  intermediate: 78,
  advanced: 100,
};

export const LEVEL_MIN_WEEKLY_KM: Record<TrainingLevel, number> = {
  beginner: 12,
  intermediate: 20,
  advanced: 30,
};

/** 各水平「常见目标成绩」的配速基准（秒/公里），仅用于目标合理性提示。 */
const LEVEL_BENCHMARK_PACE: Record<TrainingLevel, number> = {
  beginner: 6 * 60 + 30,
  intermediate: 5 * 60,
  advanced: 4 * 60 + 15,
};

const SESSION_DAYS: Record<TrainingLevel, number[]> = {
  beginner: [2, 4, 6, 7],
  intermediate: [2, 3, 5, 6, 7],
  advanced: [1, 2, 4, 5, 6, 7],
};

/**
 * 长距离在周跑量里的占比。跑量越低，单次长课占比通常越高，
 * 所以在巅峰期把比例提到 0.42，避免「周跑量 32 km、最长只跑 13 km」。
 * 这些比例是产品默认值，没有最优值的实验证据。
 */
const LONG_SHARE: Record<PhaseKey, number> = {
  base: 0.32,
  build: 0.36,
  peak: 0.42,
  taper: 0.34,
  race: 0.3,
};

/** 大众跑者准备马拉松时，低于这个峰值周跑量/最长长距离就算「低跑量方案」。 */
const LOW_VOLUME_PEAK_KM = 45;
const LOW_VOLUME_LONG_KM = 23;

const QUALITY_SHARE = 0.16;
const DEFAULT_SAFETY =
  '出现胸闷、头晕、异常心悸或关节锐痛时立刻停止，不要用意志力硬扛；持续疼痛请找医生评估，而不是改计划。';

export function levelFromUnknown(value: unknown): TrainingLevel {
  return value === 'intermediate' || value === 'advanced' ? value : 'beginner';
}

export function clampWeeklyKm(km: number): number {
  const value = Number(km);
  if (!Number.isFinite(value)) {
    return 30;
  }
  return Math.min(160, Math.max(8, Math.round(value)));
}

export function clampTargetTime(sec: number): number {
  const value = Number(sec);
  if (!Number.isFinite(value)) {
    return 4 * 3600;
  }
  return Math.min(7 * 3600, Math.max(150 * 60, Math.round(value)));
}

/**
 * 默认比赛日：让第一周正好从「今天所在自然周」开始。
 * 直接写「今天 + 84 天」会让计划晚几天才启动，首屏出现「还没开始」的空窗。
 */
export function defaultRaceDate(today = todayIso()): string {
  return addDays(startOfWeek(today), 7 * (PLAN_WEEKS - 1) + 6);
}

/** 规范化用户输入，保证计划生成不会因为脏数据崩掉。 */
export function normalizeGoal(input: Partial<Goal> | null | undefined, today = todayIso()): Goal {
  const source = input || {};
  const raceDate =
    typeof source.raceDate === 'string' && isIsoDate(source.raceDate) && diffDays(today, source.raceDate) >= 7
      ? source.raceDate
      : defaultRaceDate(today);
  const raceName = String(source.raceName || '').trim().slice(0, 24) || '目标马拉松';
  return {
    raceName,
    raceDate,
    targetTimeSec: clampTargetTime(Number(source.targetTimeSec)),
    weeklyKm: clampWeeklyKm(Number(source.weeklyKm)),
    level: levelFromUnknown(source.level),
  };
}

export function defaultGoal(today = todayIso()): Goal {
  return normalizeGoal(
    {
      raceName: '城市马拉松',
      raceDate: defaultRaceDate(today),
      targetTimeSec: 4 * 3600 + 30 * 60,
      weeklyKm: 32,
      level: 'beginner',
    },
    today,
  );
}

/** 目标变化是否会导致计划重建：赛事名不算在内。 */
export function goalSignature(goal: Goal): string {
  return [goal.raceDate, goal.targetTimeSec, goal.weeklyKm, goal.level].join('|');
}

export function assessReadiness(peakWeekKm: number, peakLongKm: number): ReadinessNote {
  if (peakWeekKm < LOW_VOLUME_PEAK_KM || peakLongKm < LOW_VOLUME_LONG_KM) {
    return {
      level: 'low-volume',
      peakLongKm,
      message: `按你现在的周跑量基准，峰值周约 ${peakWeekKm} 公里、最长长距离约 ${peakLongKm} 公里，属于低跑量完赛方案。它能帮你建立规律，但不足以让「跑完 42.195 公里」变得轻松；想更稳，可以把周跑量基准提到 45-55 公里，或把目标成绩放宽。`,
    };
  }
  return {
    level: 'ok',
    peakLongKm,
    message: `峰值周约 ${peakWeekKm} 公里、最长长距离约 ${peakLongKm} 公里，处于大众跑者准备马拉松的常见区间；这仍然不构成完赛保证。`,
  };
}

export function assessGoal(goal: Goal): GoalAssessment {
  const targetPaceSec = marathonPaceSec(goal.targetTimeSec);
  const benchmarkPaceSec = LEVEL_BENCHMARK_PACE[goal.level];
  const delta = benchmarkPaceSec - targetPaceSec;
  if (delta > 45) {
    return {
      verdict: 'aggressive',
      targetPaceSec,
      benchmarkPaceSec,
      message:
        '这个目标比你当前水平常见的目标区间更快。计划会保留你的目标配速，但不会承诺达成；能否完成取决于训练持续性、恢复和比赛日条件。',
    };
  }
  if (delta < -90) {
    return {
      verdict: 'conservative',
      targetPaceSec,
      benchmarkPaceSec,
      message:
        '目标偏保守。计划里的配速会按目标成绩推算，可能比你能承受的更慢；如果轻松跑都过于轻松，可以先把目标时间调快一点。',
    };
  }
  return {
    verdict: 'ok',
    targetPaceSec,
    benchmarkPaceSec,
    message: '目标与所选水平大体匹配。仍然建议按体感调整，不要为了对齐表格硬顶配速。',
  };
}

function phaseOfWeek(week: number): PhaseKey {
  if (week <= 4) {
    return 'base';
  }
  if (week <= 8) {
    return 'build';
  }
  if (week <= 10) {
    return 'peak';
  }
  if (week === 11) {
    return 'taper';
  }
  return 'race';
}

function isQualityKind(kind: SessionKind): boolean {
  return kind === 'tempo' || kind === 'interval' || kind === 'racePace' || kind === 'sharpener';
}

function paceForKind(goal: Goal, kind: SessionKind): number {
  const mp = marathonPaceSec(goal.targetTimeSec);
  switch (kind) {
    case 'easy':
      return mp + 75;
    case 'strides':
      return mp + 70;
    case 'long':
      return mp + 55;
    case 'tempo':
      return mp - 10;
    case 'interval':
      return mp - 45;
    case 'racePace':
      return mp;
    case 'sharpener':
      return mp - 5;
    case 'race':
      return mp;
  }
}

function intensityForKind(kind: SessionKind): Intensity {
  switch (kind) {
    case 'interval':
      return 'high';
    case 'tempo':
    case 'racePace':
    case 'sharpener':
    case 'strides':
      return 'moderate';
    case 'race':
      return 'high';
    default:
      return 'low';
  }
}

function titleForKind(kind: SessionKind, goal: Goal): string {
  if (kind === 'race') {
    return goal.raceName;
  }
  return KIND_LABEL[kind];
}

function purposeFor(kind: SessionKind, phase: PhaseKey): string {
  switch (kind) {
    case 'easy':
      return phase === 'base'
        ? '低强度有氧是这套计划的主力：用来积累跑量、提高毛细血管与线粒体适应，同时把疲劳留在可以继续训练的范围。'
        : '轻松跑负责「把量补上、把疲劳卸掉」。它不该练到喘，跑完还能正常说话才算达标。';
    case 'strides':
      return '在轻松跑里插入很短的高速跑，只练跑姿和神经募集，不制造明显疲劳。多数跑者缺的不是更多强度，而是跑得放松。';
    case 'long':
      return '长距离让身体学习长时间供能、脂肪利用和抗疲劳。重点是把时间跑够、把补给练到，而不是每一段都跑到极限。';
    case 'tempo':
      return '节奏跑接近「舒适地困难」：提升乳酸阈附近的耐受度，让比赛配速感觉更可控。';
    case 'interval':
      return '间歇跑用分组的方式提高最大摄氧量与跑姿效率。组间休息是课程的一部分，不要压缩。';
    case 'racePace':
      return '围绕马拉松配速做专项，让身体熟悉比赛当天的节奏、补给顺序和装备。';
    case 'sharpener':
      return '减量期的短刺激：保持神经系统的锐度，但不增加疲劳。跑完应该觉得「还想再跑一点」。';
    case 'race':
      return '把训练过的东西按顺序用出来：前 5 公里压住、中段稳定、后段按体感决定是否加速。';
  }
}

function safetyFor(kind: SessionKind): string {
  switch (kind) {
    case 'interval':
    case 'tempo':
    case 'racePace':
    case 'sharpener':
      return '强度课前先慢跑 10 分钟。若热身时仍有明显疼痛、静息心率明显高于平时或睡眠严重不足，把强度课换成轻松跑，不要补课。';
    case 'long':
      return '补给和补水按平时习惯演练，比赛日不要首次尝试新方案。高温高湿、感冒未愈或连续失眠时缩短距离；出现意识模糊、呕吐、剧烈头痛等疑似低钠血症症状立即停止并求助。';
    case 'race':
      return '比赛当天以体感、天气和赛道为准。出现意识模糊、呕吐、剧烈头痛、协调障碍等疑似低钠血症症状，立即停止比赛并寻求医疗帮助；胸痛、晕厥前兆请立刻求助。';
    default:
      return DEFAULT_SAFETY;
  }
}

function paceHintFor(goal: Goal, kind: SessionKind, paceSec: number): string {
  if (isQualityKind(kind)) {
    return `目标区间 ${formatPaceRange(paceSec, 6)}，按体感优先；跑不到区间就降一档。`;
  }
  if (kind === 'race') {
    return `目标平均配速 ${formatPace(paceSec)}，对应完赛 ${formatDuration(goal.targetTimeSec)}；起跑比目标慢 5-10 秒更稳。`;
  }
  if (kind === 'strides') {
    return `主体 ${formatPace(paceSec)}，加速跑段落约 ${formatPace(Math.max(180, paceSec - 90))}，每组 20 秒。`;
  }
  return `控制在 ${formatPaceRange(paceSec, 12)}，能完整说句子。`;
}

function sessionDaysFor(level: TrainingLevel, week: number): number[] {
  const days = SESSION_DAYS[level];
  if (week === 12) {
    return days.filter((day) => day !== 7);
  }
  return days;
}

function qualityKindFor(level: TrainingLevel, phase: PhaseKey, week: number): SessionKind {
  if (phase === 'base') {
    if (level === 'beginner') {
      return 'strides';
    }
    return week >= 2 ? 'tempo' : 'strides';
  }
  if (phase === 'build') {
    if (level === 'beginner') {
      return week <= 6 ? 'tempo' : 'interval';
    }
    return week % 2 === 0 ? 'tempo' : 'interval';
  }
  if (phase === 'peak') {
    return 'racePace';
  }
  if (phase === 'taper') {
    return 'sharpener';
  }
  return 'race';
}

/** 每周课表结构：第一天是质量课/加速跑，最后一天是长距离。 */
function kindsForWeek(level: TrainingLevel, week: number, phase: PhaseKey): SessionKind[] {
  const days = sessionDaysFor(level, week);
  const kinds: SessionKind[] = days.map((_, index) => {
    if (index === 0) {
      return qualityKindFor(level, phase, week);
    }
    if (index === days.length - 1) {
      return 'long';
    }
    return 'easy';
  });
  return kinds;
}

function roundHalf(km: number): number {
  return Math.round(km * 2) / 2;
}

function allocateDistances(kinds: SessionKind[], weekKm: number, phase: PhaseKey): number[] {
  const distances = kinds.map(() => 0);
  const longIndex = kinds.lastIndexOf('long');
  const qualityIndex = kinds.findIndex(isQualityKind);
  let remaining = weekKm;
  if (longIndex >= 0) {
    const longKm = Math.max(6, roundHalf(weekKm * LONG_SHARE[phase]));
    distances[longIndex] = longKm;
    remaining -= longKm;
  }
  if (qualityIndex >= 0) {
    const qualityKm = Math.max(4, roundHalf(weekKm * QUALITY_SHARE));
    distances[qualityIndex] = qualityKm;
    remaining -= qualityKm;
  }
  const easyIndexes = distances.map((km, index) => (km === 0 ? index : -1)).filter((i) => i >= 0);
  if (easyIndexes.length > 0) {
    const each = Math.max(3, roundHalf(remaining / easyIndexes.length));
    easyIndexes.forEach((index) => {
      distances[index] = each;
    });
  }
  const assigned = distances.reduce((sum, km) => sum + km, 0);
  const adjustIndex = longIndex >= 0 ? longIndex : distances.length - 1;
  distances[adjustIndex] = Math.max(2, roundHalf(distances[adjustIndex] + (weekKm - assigned)));
  return distances;
}

function segmentsFor(kind: SessionKind, distanceKm: number, paceSec: number, week: number): SessionSegment[] {
  const easyMain: SessionSegment = {
    label: '主课',
    detail: `${distanceKm} 公里轻松跑，配速约 ${formatPace(paceSec)}，能完整说句子。`,
  };
  switch (kind) {
    case 'easy':
      return [
        { label: '热身', detail: '5 分钟快走 + 动态拉伸（髋、踝、小腿）' },
        easyMain,
        { label: '收操', detail: '5 分钟慢走，小腿与髋部静态拉伸各 30 秒' },
      ];
    case 'strides':
      return [
        { label: '热身', detail: '10 分钟轻松跑 + 动态拉伸' },
        {
          label: '主课',
          detail: `${Math.max(2, distanceKm - 1)} 公里轻松跑，结束后做 6 × 20 秒加速跑，中间慢走 60 秒。`,
        },
        { label: '收操', detail: '1 公里慢跑 + 拉伸' },
      ];
    case 'long':
      return [
        { label: '热身', detail: '前 1-2 公里比轻松跑配速再慢 15-20 秒，让身体进入状态' },
        {
          label: '主课',
          detail: `${distanceKm} 公里匀速，配速约 ${formatPace(paceSec)}。每 30-40 分钟按习惯补水/补糖，并记录这次用了什么。`,
        },
        { label: '收操', detail: '5-10 分钟慢走，补碳水与蛋白质，观察 24 小时内的关节反应' },
      ];
    case 'tempo': {
      const total = distanceKm;
      const warm = Math.min(2, Math.max(1, roundHalf(total * 0.2)));
      const cool = Math.min(2, Math.max(1, roundHalf(total * 0.2)));
      const main = Math.max(2, roundHalf(total - warm - cool));
      return [
        { label: '热身', detail: `${warm} 公里轻松跑 + 动态拉伸` },
        { label: '主课', detail: `${main} 公里持续跑，配速约 ${formatPace(paceSec)}，全程呼吸可控、不冲刺。` },
        { label: '收操', detail: `${cool} 公里慢跑 + 拉伸` },
      ];
    }
    case 'interval': {
      const warm = distanceKm >= 8 ? 2 : 1.5;
      const cool = 1;
      const budget = Math.max(1.6, distanceKm - warm - cool);
      const repKm = budget >= 5.5 ? (week >= 7 ? 1.2 : 1) : budget >= 2.4 ? 0.8 : 0.4;
      const reps = Math.max(3, Math.floor(budget / repKm));
      return [
        { label: '热身', detail: `${warm} 公里轻松跑 + 动态拉伸 + 4 × 20 秒加速跑` },
        {
          label: '主课',
          detail: `${reps} × ${repKm} 公里，配速约 ${formatPace(paceSec)}；组间慢跑 90 秒，跑完不追求「跑崩为止」。总量不足的零头用慢跑补齐。`,
        },
        { label: '收操', detail: `${cool} 公里慢跑 + 小腿与髋部拉伸` },
      ];
    }
    case 'racePace': {
      const warm = 2;
      const cool = 1.5;
      const mainKm = Math.max(2, roundHalf(distanceKm - warm - cool));
      const blockKm = mainKm >= 9 ? 4 : mainKm >= 6 ? 3 : 2;
      const blocks = Math.max(1, Math.floor(mainKm / (blockKm + 1)));
      const mainText =
        blocks > 1
          ? `其中 ${blocks} × ${blockKm} 公里按马拉松配速 ${formatPace(paceSec)}，组间慢跑 1 公里`
          : `${mainKm} 公里连续按马拉松配速 ${formatPace(paceSec)}，前后都用轻松跑衔接`;
      return [
        { label: '热身', detail: `${warm} 公里轻松跑 + 动态拉伸，让呼吸和步频稳定下来` },
        { label: '主课', detail: `共 ${distanceKm} 公里，${mainText}。` },
        { label: '收操', detail: `${cool} 公里慢跑，记录这次配速的体感评分（1-10）` },
      ];
    }
    case 'sharpener':
      return [
        { label: '热身', detail: '1.5 公里轻松跑 + 动态拉伸 + 2 × 20 秒加速跑' },
        {
          label: '主课',
          detail: `共 ${distanceKm} 公里：${Math.max(2, distanceKm - 1.5)} 公里轻松跑，中间插入 4 × 60 秒比赛配速（约 ${formatPace(paceSec)}），组间慢跑 2 分钟。`,
        },
        { label: '收操', detail: '5 分钟慢走 + 拉伸，跑完应该「还能再跑一点」' },
      ];
    case 'race':
      return [
        { label: '赛前 2 小时', detail: '按训练里验证过的方案吃早餐，避免首次尝试新食物' },
        { label: '起跑', detail: `前 5 公里比目标配速慢 5-10 秒（目标 ${formatPace(paceSec)}），把人群和兴奋感耗掉。` },
        { label: '中段', detail: '每 5 公里核对一次配速与体感；按计划补给，不因为别人超过你就提速。' },
        { label: '最后 10 公里', detail: '按体感决定是否加速。出现眩晕、发冷、意识模糊立即停止并求助。' },
      ];
  }
}

function strengthTipFor(phase: PhaseKey): string {
  switch (phase) {
    case 'base':
      return '本周力量：2 次、每次 20 分钟。深蹲/髋铰链/提踵/侧向稳定各 2-3 组，放在轻松跑之后。';
    case 'build':
      return '本周力量：2 次、每次 15-20 分钟，强度略降。质量课前一天不做下肢力量。';
    case 'peak':
      return '本周力量：1 次维持性训练（15 分钟），不做新的动作，不追求力竭。';
    case 'taper':
    case 'race':
      return '本周力量：只做激活和稳定性练习（10 分钟），不安排大重量。';
  }
}

function focusFor(phase: PhaseKey, week: number): string {
  switch (phase) {
    case 'base':
      return week === 1
        ? '先把节奏定下来：按时出门比跑得快重要。'
        : '把「大多数时候跑得轻松」变成默认选项。';
    case 'build':
      return week === 7
        ? '本周是回落周，跑量下降是计划的一部分，不要自己加回去。'
        : '质量课只占少数，剩下的都是恢复性跑量。';
    case 'peak':
      return '专项周：比赛配速要练，恢复同样要排进日程。';
    case 'taper':
      return '减量不是偷懒，是把训练成果兑现的时间。';
    case 'race':
      return '这周唯一的目标是比赛日状态正常，不要在赛前补课。';
  }
}

function clipWeekKm(goal: Goal, week: number): number {
  const multiplier = WEEK_MULTIPLIERS[week - 1];
  const cap = LEVEL_VOLUME_CAP[goal.level];
  const raw = Math.max(LEVEL_MIN_WEEKLY_KM[goal.level], goal.weeklyKm * multiplier);
  return Math.round(Math.min(cap, raw));
}

/**
 * 12 周的目标周跑量。
 *
 * 两条约束叠加：
 * 1. 阶段倍数（WEEK_MULTIPLIERS）× 基准，再受训练水平上限约束；
 * 2. 相邻两周增幅不超过 15% —— 回落周之后重新爬升时同样受限，
 *    避免出现「W7 降到 29 km、W8 直接 37 km（+28%）」这种突然跳量。
 *
 * 15% 是产品选的保守阈值，不是从文献推出的安全边界（见 docs/training-science.md 第 8 节）。
 */
export const MAX_WEEKLY_GROWTH = 0.15;

function weeklyVolumes(goal: Goal): number[] {
  const volumes: number[] = [];
  for (let week = 1; week <= PLAN_WEEKS; week += 1) {
    const raw = clipWeekKm(goal, week);
    if (week === 1 || week === PLAN_WEEKS) {
      volumes.push(raw);
      continue;
    }
    const previous = volumes[week - 2];
    const growthCap = Math.floor(previous * (1 + MAX_WEEKLY_GROWTH));
    const floor = LEVEL_MIN_WEEKLY_KM[goal.level];
    volumes.push(Math.min(raw, Math.max(growthCap, floor)));
  }
  return volumes;
}

function raceWeekSessions(goal: Goal, weekStart: string, weekIndex: number, strengthTip: string): Session[] {
  const raceDay = goal.raceDate;
  const shakeoutDays = [addDays(raceDay, -4), addDays(raceDay, -2)].filter(
    (date) => diffDays(weekStart, date) >= 0 && diffDays(weekStart, date) <= 6,
  );
  const entries: Array<{ date: string; kind: SessionKind; distanceKm: number }> = shakeoutDays.map((date) => ({
    date,
    kind: 'easy' as SessionKind,
    distanceKm: 4,
  }));
  entries.push({ date: raceDay, kind: 'race', distanceKm: Math.round(MARATHON_KM * 10) / 10 });
  entries.sort((a, b) => (a.date < b.date ? -1 : 1));

  return entries.map((entry) => {
    const paceSec = paceForKind(goal, entry.kind);
    const intensity = intensityForKind(entry.kind);
    const distanceKm = Math.round(entry.distanceKm * 10) / 10;
    return {
      id: `${weekIndex}-${entry.date}-${entry.kind}`,
      week: weekIndex,
      date: entry.date,
      weekday: weekdayLabel(entry.date),
      kind: entry.kind,
      title: titleForKind(entry.kind, goal),
      intensity,
      intensityLabel: INTENSITY_LABEL[intensity],
      purpose: purposeFor(entry.kind, 'race'),
      distanceKm,
      durationMin: Math.round(durationForDistance(distanceKm, paceSec) / 60),
      paceSec,
      paceLabel: `${formatPace(paceSec)}/km`,
      paceHint: paceHintFor(goal, entry.kind, paceSec),
      segments: segmentsFor(entry.kind, distanceKm, paceSec, weekIndex),
      safety: safetyFor(entry.kind),
      strengthTip,
    };
  });
}

function buildWeek(goal: Goal, week: number, weekStart: string, weekKm: number): Week {
  const phase = phaseOfWeek(week);
  const meta = PHASE_META[phase];
  const strengthTip = strengthTipFor(phase);
  const sessions =
    week === 12
      ? raceWeekSessions(goal, weekStart, week, strengthTip)
      : buildRegularSessions(goal, week, weekStart, phase, weekKm, strengthTip);
  const goalKm =
    week === 12 ? Math.round(sessions.reduce((sum, session) => sum + session.distanceKm, 0)) : weekKm;

  return {
    index: week,
    phase,
    phaseLabel: meta.label,
    startDate: weekStart,
    endDate: addDays(weekStart, 6),
    goalKm,
    focus: focusFor(phase, week),
    strengthTip,
    sessions,
  };
}

function buildRegularSessions(
  goal: Goal,
  week: number,
  weekStart: string,
  phase: PhaseKey,
  goalKm: number,
  strengthTip: string,
): Session[] {
  const days = sessionDaysFor(goal.level, week);
  const kinds = kindsForWeek(goal.level, week, phase);
  const distances = allocateDistances(kinds, goalKm, phase);
  return kinds.map((kind, index) => {
    const date = addDays(weekStart, days[index] - 1);
    const distanceKm = Math.max(2, distances[index]);
    const paceSec = paceForKind(goal, kind);
    const intensity = intensityForKind(kind);
    return {
      id: `${week}-${date}-${kind}`,
      week,
      date,
      weekday: weekdayLabel(date),
      kind,
      title: titleForKind(kind, goal),
      intensity,
      intensityLabel: INTENSITY_LABEL[intensity],
      purpose: purposeFor(kind, phase),
      distanceKm,
      durationMin: Math.round(durationForDistance(distanceKm, paceSec) / 60),
      paceSec,
      paceLabel: `${formatPace(paceSec)}/km`,
      paceHint: paceHintFor(goal, kind, paceSec),
      segments: segmentsFor(kind, distanceKm, paceSec, week),
      safety: safetyFor(kind),
      strengthTip,
    };
  });
}

export function createPlan(goalInput: Goal, now: Date = new Date()): Plan {
  const goal = normalizeGoal(goalInput, todayIso(now));
  const signature = goalSignature(goal);
  const generatedAt = now.toISOString();
  const raceWeekStart = startOfWeek(goal.raceDate);
  const startDate = addDays(raceWeekStart, -7 * (PLAN_WEEKS - 1));
  const volumes = weeklyVolumes(goal);
  const weeks: Week[] = [];
  for (let week = 1; week <= PLAN_WEEKS; week += 1) {
    weeks.push(buildWeek(goal, week, addDays(startDate, 7 * (week - 1)), volumes[week - 1]));
  }
  const sessions = weeks.flatMap((item) => item.sessions);
  const peakWeekKm = weeks.slice(0, PLAN_WEEKS - 1).reduce((max, item) => Math.max(max, item.goalKm), 0);
  const peakLongKm = sessions
    .filter((session) => session.kind === 'long')
    .reduce((max, session) => Math.max(max, session.distanceKm), 0);
  return {
    signature,
    generatedAt,
    goal,
    startDate,
    raceDate: goal.raceDate,
    weeks,
    totalKm: Math.round(sessions.reduce((sum, session) => sum + session.distanceKm, 0)),
    peakWeekKm,
    peakLongKm,
    sessionCount: sessions.length,
    assessment: assessGoal(goal),
    readiness: assessReadiness(peakWeekKm, peakLongKm),
  };
}

export function findSession(plan: Plan, sessionId: string): Session | null {
  for (const week of plan.weeks) {
    const match = week.sessions.find((session) => session.id === sessionId);
    if (match) {
      return match;
    }
  }
  return null;
}

export function sessionsOnDate(plan: Plan, iso: string): Session[] {
  return plan.weeks.flatMap((week) => week.sessions).filter((session) => session.date === iso);
}

export interface UpcomingSession {
  session: Session;
  daysAway: number;
}

export function upcomingSessions(plan: Plan, today: string, limit = 3): UpcomingSession[] {
  const all = plan.weeks.flatMap((week) => week.sessions);
  return all
    .filter((session) => diffDays(today, session.date) >= 0)
    .sort((a, b) => diffDays(today, a.date) - diffDays(today, b.date))
    .slice(0, limit)
    .map((session) => ({ session, daysAway: diffDays(today, session.date) }));
}

export function currentWeekIndex(plan: Plan, today: string): number {
  for (const week of plan.weeks) {
    if (diffDays(week.startDate, today) >= 0 && diffDays(today, week.endDate) >= 0) {
      return week.index;
    }
  }
  return today < plan.startDate ? 1 : PLAN_WEEKS;
}

/** 倒计时：比赛日期 - 今天，负数表示已过。 */
export function daysToRace(plan: Plan, today: string): number {
  return diffDays(today, plan.raceDate);
}

