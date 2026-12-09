import type { StorageAdapter } from '../core/store';

/** 把 wx 同步 storage 包成 core 层可用的最小接口（core 层不依赖 wx，方便单测）。 */
export const wxStorage: StorageAdapter = {
  read(key: string): string | null {
    try {
      const value = wx.getStorageSync(key);
      return typeof value === 'string' && value ? value : null;
    } catch (error) {
      console.warn('[marathon] read storage failed', key, error);
      return null;
    }
  },
  write(key: string, value: string): void {
    try {
      wx.setStorageSync(key, value);
    } catch (error) {
      console.warn('[marathon] write storage failed', key, error);
    }
  },
};
