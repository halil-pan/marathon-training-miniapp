export interface NavMetrics {
  statusBarHeight: number;
  navHeight: number;
  /** 自定义导航总高度，用于内容区上边距 */
  totalHeight: number;
}

/**
 * Skyline 不支持原生 navigation-bar，只能自定义导航。
 * 这里按状态栏 + 胶囊按钮位置算高度，拿不到时退回常见值。
 */
export function getNavMetrics(): NavMetrics {
  let statusBarHeight = 20;
  try {
    const windowInfo = wx.getWindowInfo();
    statusBarHeight = Math.round(windowInfo.statusBarHeight || statusBarHeight);
  } catch (error) {
    console.warn('[marathon] getWindowInfo failed', error);
  }

  let navHeight = 44;
  try {
    const menu = wx.getMenuButtonBoundingClientRect();
    if (menu && menu.top >= statusBarHeight && menu.height > 0) {
      navHeight = Math.round((menu.top - statusBarHeight) * 2 + menu.height);
    }
  } catch (error) {
    console.warn('[marathon] getMenuButtonBoundingClientRect failed', error);
  }

  return {
    statusBarHeight,
    navHeight,
    totalHeight: statusBarHeight + navHeight,
  };
}
