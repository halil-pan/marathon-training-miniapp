import { createStore, type Store } from '../core/store';
import { wxStorage } from './storage';

let instance: Store | null = null;

/**
 * 全局唯一 store：所有页面共享同一份状态，
 * 页面在 onShow 里重新计算视图模型，保证「今日」「计划」「详情」互相同步。
 */
export function getStore(): Store {
  if (!instance) {
    instance = createStore(wxStorage);
  }
  return instance;
}
