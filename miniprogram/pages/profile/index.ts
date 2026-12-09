import { addDays, isIsoDate, todayIso } from '../../core/date';
import { levelFromUnknown } from '../../core/plan';
import { formatPace, marathonPaceSec } from '../../core/pace';
import { buildProfileView, type ProfileView } from '../../core/view-model';
import { getNavMetrics, type NavMetrics } from '../../services/nav';
import { getStore } from '../../services/store-instance';

interface GoalDraft {
  raceName: string;
  raceDate: string;
  targetTime: string;
  weeklyKm: number;
  level: string;
}

interface ProfileData {
  nav: NavMetrics;
  view: ProfileView | null;
  draft: GoalDraft;
  levels: Array<{ key: string; label: string; desc: string }>;
  dirty: boolean;
  loaded: boolean;
  minDate: string;
  maxDate: string;
  paceHint: string;
}

const LEVEL_OPTIONS = [
  { key: 'beginner', label: '入门', desc: '能连续跑 5-10 公里' },
  { key: 'intermediate', label: '进阶', desc: '跑过半马或全马' },
  { key: 'advanced', label: '高阶', desc: '多年系统训练' },
];

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function toPickerTime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${pad2(hours)}:${pad2(minutes)}`;
}

function fromPickerTime(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(String(value));
  if (!match) {
    return 0;
  }
  return Number(match[1]) * 3600 + Number(match[2]) * 60;
}

Page({
  data: {
    nav: { statusBarHeight: 20, navHeight: 44, totalHeight: 64 },
    view: null,
    draft: { raceName: '', raceDate: todayIso(), targetTime: '04:00', weeklyKm: 30, level: 'beginner' },
    levels: LEVEL_OPTIONS,
    dirty: false,
    loaded: false,
    minDate: addDays(todayIso(), 7),
    maxDate: addDays(todayIso(), 730),
    paceHint: '',
  } as ProfileData,

  onLoad() {
    this.setData({ nav: getNavMetrics() });
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    const state = getStore().getState();
    const view = buildProfileView(state);
    const goal = state.goal;
    this.setData({
      view,
      draft: {
        raceName: goal.raceName,
        raceDate: goal.raceDate,
        targetTime: toPickerTime(goal.targetTimeSec),
        weeklyKm: goal.weeklyKm,
        level: goal.level,
      },
      minDate: addDays(todayIso(), 7),
      maxDate: addDays(todayIso(), 730),
      paceHint: `目标平均配速 ${view.targetPaceText}`,
      dirty: false,
      loaded: true,
    });
  },

  markDirty(patch: Partial<GoalDraft>) {
    const draft = { ...this.data.draft, ...patch };
    const seconds = draft.targetTime ? fromPickerTime(draft.targetTime) : 0;
    const paceHint = seconds ? `按目标推算的平均配速 ${formatPace(marathonPaceSec(seconds))}/km` : this.data.paceHint;
    this.setData({ draft, dirty: true, paceHint });
  },

  onRaceNameInput(event: WechatMiniprogram.Input) {
    // 直接改 data 而不 setData：避免每敲一个字都重建 input 的 value 导致光标跳到末尾。
    // onSave 时统一通过 setGoal 落盘。
    this.data.draft.raceName = String(event.detail.value || '').slice(0, 24);
    if (!this.data.dirty) {
      this.setData({ dirty: true });
    }
  },

  onRaceDateChange(event: WechatMiniprogram.PickerChange) {
    const value = String(event.detail.value);
    if (!isIsoDate(value)) {
      return;
    }
    this.markDirty({ raceDate: value });
  },

  onTargetTimeChange(event: WechatMiniprogram.PickerChange) {
    const value = String(event.detail.value);
    const seconds = fromPickerTime(value);
    if (!seconds) {
      return;
    }
    this.markDirty({ targetTime: toPickerTime(seconds) });
  },

  onWeeklyKmChanging(event: WechatMiniprogram.SliderChange) {
    this.setData({ 'draft.weeklyKm': Number(event.detail.value) });
  },

  onWeeklyKmChange(event: WechatMiniprogram.SliderChange) {
    this.markDirty({ weeklyKm: Number(event.detail.value) });
  },

  onLevelTap(event: WechatMiniprogram.TouchEvent) {
    const key = String(event.currentTarget.dataset.key || '');
    if (!key) {
      return;
    }
    this.markDirty({ level: levelFromUnknown(key) });
  },

  onSave() {
    if (!this.data.dirty) {
      wx.showToast({ title: '先调整目标再保存', icon: 'none' });
      return;
    }
    const draft = this.data.draft;
    const seconds = fromPickerTime(draft.targetTime) || undefined;
    const next = {
      raceName: draft.raceName,
      raceDate: draft.raceDate,
      weeklyKm: draft.weeklyKm,
      level: levelFromUnknown(draft.level),
      ...(seconds ? { targetTimeSec: seconds } : {}),
    };
    const goalChangedDate = draft.raceDate !== getStore().getState().goal.raceDate;

    if (goalChangedDate) {
      wx.showModal({
        title: '重新生成计划？',
        content: '比赛日期变了，12 周课次的日期会整体移动，已有的完成记录无法对应到新日期，将被清空。',
        confirmText: '重新生成',
        cancelText: '再想想',
        success: (res) => {
          if (res.confirm) {
            this.applyGoal(next);
          }
        },
      });
      return;
    }
    this.applyGoal(next);
  },

  applyGoal(next: {
    raceName: string;
    raceDate: string;
    weeklyKm: number;
    level: ReturnType<typeof levelFromUnknown>;
    targetTimeSec?: number;
  }) {
    getStore().setGoal(next);
    this.refresh();
    wx.showToast({ title: '计划已更新', icon: 'none' });
  },

  onResetRecords() {
    wx.showModal({
      title: '清空训练记录？',
      content: '只清空完成记录，目标和计划保留。',
      confirmText: '清空',
      confirmColor: '#C0503A',
      success: (res) => {
        if (!res.confirm) {
          return;
        }
        getStore().reset();
        this.refresh();
        wx.showToast({ title: '已清空记录', icon: 'none' });
      },
    });
  },

  onGoPlan() {
    wx.switchTab({ url: '/pages/plan/index' });
  },
});
