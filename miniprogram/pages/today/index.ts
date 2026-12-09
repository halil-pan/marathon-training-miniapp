import { todayIso } from '../../core/date';
import { buildTodayView, type TodayView } from '../../core/view-model';
import { getNavMetrics, type NavMetrics } from '../../services/nav';
import { getStore } from '../../services/store-instance';

interface TodayData {
  nav: NavMetrics;
  view: TodayView | null;
  loaded: boolean;
}

Page({
  data: {
    nav: { statusBarHeight: 20, navHeight: 44, totalHeight: 64 },
    view: null,
    loaded: false,
  } as TodayData,

  onLoad() {
    this.setData({ nav: getNavMetrics() });
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    const state = getStore().getState();
    this.setData({ view: buildTodayView(state, todayIso()), loaded: true });
  },

  onOpenSession(event: WechatMiniprogram.TouchEvent) {
    const id = event.currentTarget.dataset.id as string;
    if (!id) {
      return;
    }
    wx.navigateTo({ url: `/pages/session/index?id=${encodeURIComponent(id)}` });
  },

  onOpenPlan() {
    wx.switchTab({ url: '/pages/plan/index' });
  },

  onOpenProfile() {
    wx.switchTab({ url: '/pages/profile/index' });
  },
});
