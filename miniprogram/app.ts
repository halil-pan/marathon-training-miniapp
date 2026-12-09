import { getStore } from './services/store-instance';

App({
  onLaunch() {
    const state = getStore().getState();
    // 冷启动时把计划打印出来，方便在开发者工具里确认 Skyline 与状态初始化都正常
    console.log('[marathon] plan ready', state.plan.signature, `${state.plan.weeks.length} weeks`);
  },
  onError(error: string) {
    console.error('[marathon] runtime error', error);
  },
});
