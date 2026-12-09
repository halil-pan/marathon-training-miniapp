import { todayIso } from '../../core/date';
import { PLAN_WEEKS, currentWeekIndex } from '../../core/plan';
import { buildPlanView, type PlanView } from '../../core/view-model';
import { getNavMetrics, type NavMetrics } from '../../services/nav';
import { getStore } from '../../services/store-instance';

interface PlanData {
  nav: NavMetrics;
  view: PlanView | null;
  weekIndex: number;
  loaded: boolean;
}

Page({
  data: {
    nav: { statusBarHeight: 20, navHeight: 44, totalHeight: 64 },
    view: null,
    weekIndex: 1,
    loaded: false,
  } as PlanData,

  onLoad() {
    const state = getStore().getState();
    this.setData({ nav: getNavMetrics(), weekIndex: currentWeekIndex(state.plan, todayIso()) });
  },

  onShow() {
    this.refresh(this.data.weekIndex);
  },

  refresh(weekIndex: number) {
    const state = getStore().getState();
    const safeIndex = Math.min(PLAN_WEEKS, Math.max(1, Math.round(Number(weekIndex) || 1)));
    this.setData({
      weekIndex: safeIndex,
      view: buildPlanView(state, safeIndex, todayIso()),
      loaded: true,
    });
  },

  onSelectWeek(event: WechatMiniprogram.TouchEvent) {
    const index = Number(event.currentTarget.dataset.index);
    if (!index || index === this.data.weekIndex) {
      return;
    }
    this.refresh(index);
  },

  onStepWeek(event: WechatMiniprogram.TouchEvent) {
    const delta = Number(event.currentTarget.dataset.delta) || 0;
    this.refresh(this.data.weekIndex + delta);
  },

  onToggleSession(event: WechatMiniprogram.TouchEvent) {
    const id = event.currentTarget.dataset.id as string;
    if (!id) {
      return;
    }
    getStore().toggleSession(id);
    this.refresh(this.data.weekIndex);
    wx.vibrateShort({ type: 'light' });
  },

  onOpenSession(event: WechatMiniprogram.TouchEvent) {
    const id = event.currentTarget.dataset.id as string;
    if (!id) {
      return;
    }
    wx.navigateTo({ url: `/pages/session/index?id=${encodeURIComponent(id)}` });
  },

  onOpenProfile() {
    wx.switchTab({ url: '/pages/profile/index' });
  },
});
