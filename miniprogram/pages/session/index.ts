import { todayIso } from '../../core/date';
import { buildSessionView, type SessionView } from '../../core/view-model';
import { getNavMetrics, type NavMetrics } from '../../services/nav';
import { getStore } from '../../services/store-instance';

interface SessionData {
  nav: NavMetrics;
  view: SessionView | null;
  sessionId: string;
  loaded: boolean;
  feedback: string;
}

Page({
  data: {
    nav: { statusBarHeight: 20, navHeight: 44, totalHeight: 64 },
    view: null,
    sessionId: '',
    loaded: false,
    feedback: '',
  } as SessionData,

  onLoad(query: Record<string, string | undefined>) {
    const raw = query && query.id ? String(query.id) : '';
    let id = raw;
    try {
      id = decodeURIComponent(raw);
    } catch (error) {
      console.warn('[marathon] bad session id', raw, error);
    }
    this.setData({ nav: getNavMetrics(), sessionId: id });
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    const state = getStore().getState();
    this.setData({ view: buildSessionView(state, this.data.sessionId, todayIso()), loaded: true });
  },

  onToggle() {
    const view = this.data.view;
    if (!view || !view.found) {
      return;
    }
    getStore().toggleSession(this.data.sessionId);
    this.refresh();
    const done = Boolean(this.data.view && this.data.view.done);
    this.setData({ feedback: done ? '已记录，今日与计划页同步更新' : '已撤销完成记录' });
    wx.vibrateShort({ type: 'light' });
  },

  onBack() {
    const pages = getCurrentPages();
    if (pages.length > 1) {
      wx.navigateBack();
      return;
    }
    wx.switchTab({ url: '/pages/plan/index' });
  },
});
