# 工程说明：原生小程序 + TypeScript + Skyline

本文记录**为什么这样搭**，以及在本仓库里改代码时需要遵守的约束。
产品边界见 `docs/product.md`，训练理论依据见 `docs/training-science.md`，验证状态见 `docs/verification.md`。

---

## 1. 技术选型与依据

| 决策 | 取值 | 依据 |
| --- | --- | --- |
| 框架 | 微信小程序原生（不使用 Taro / uni-app） | 原型只有 4 个页面，原生框架调试链路最短 |
| 语言 | TypeScript（开发者工具内置编译插件） | 官方支持 `setting.useCompilerPlugins: ["typescript"]`，无需自建构建链路 |
| 渲染引擎 | Skyline | 官方新的渲染管线，页面级 `renderer: "skyline"` |
| 组件框架 | glass-easel | Skyline 只支持 glass-easel，必须同时启用 |
| 代码注入 | `lazyCodeLoading: "requiredComponents"` | glass-easel 需要先开启按需注入 |
| 基础库 | `3.18.2` | 调研时（2026-12）的最新非灰度版本 |
| AppID | `touristappid` 占位 | 接真实 AppID 时只改 `project.config.json` 或开发者工具「详情」 |

官方文档来源：

- Skyline 介绍：<https://developers.weixin.qq.com/miniprogram/dev/framework/runtime/skyline/introduction.html>
- 从 WebView 迁移：<https://developers.weixin.qq.com/miniprogram/dev/framework/runtime/skyline/migration/>
- Skyline WXSS 支持与差异：<https://developers.weixin.qq.com/miniprogram/dev/framework/runtime/skyline/wxss.html>
- Skyline 基础组件支持与差异：<https://developers.weixin.qq.com/miniprogram/dev/framework/runtime/skyline/component.html>
- Skyline 滚动容器：<https://developers.weixin.qq.com/miniprogram/dev/framework/runtime/skyline/scroll-container.html>
- glass-easel 迁移：<https://developers.weixin.qq.com/miniprogram/dev/framework/custom-component/glass-easel/migration.html>
- TypeScript 支持：<https://developers.weixin.qq.com/miniprogram/dev/devtools/compilets.html>
- project.config.json 字段：<https://developers.weixin.qq.com/miniprogram/dev/devtools/projectconfig.html>
- app.json 字段：<https://developers.weixin.qq.com/miniprogram/dev/reference/configuration/app.html>
- 基础库更新日志（v3.18.2，2026-11-20）：<https://developers.weixin.qq.com/miniprogram/dev/framework/release/>

---

## 2. 目录结构

```
.
├── miniprogram/                 # 小程序源码（miniprogramRoot）
│   ├── app.ts / app.json / app.wxss
│   ├── core/                    # 纯逻辑，不依赖 wx API，可在 Node 中单测
│   │   ├── date.ts              # UTC 日期运算、周对齐、展示格式
│   │   ├── pace.ts              # 配速/时长/距离换算与格式化
│   │   ├── plan.ts              # 12 周计划生成（阶段、周跑量、课表、配速）
│   │   ├── store.ts             # 状态、完成记录、持久化适配器、周视图
│   │   └── view-model.ts        # 页面视图模型（今日/计划/详情/我的）
│   ├── services/                # 触碰 wx API 的薄适配层
│   │   ├── storage.ts           # wx storage → StorageAdapter
│   │   ├── store-instance.ts    # 全局单例 store
│   │   └── nav.ts               # 自定义导航高度（Skyline 不支持原生导航栏）
│   └── pages/
│       ├── today/               # 今日
│       ├── plan/                # 计划
│       ├── session/             # 训练详情
│       └── profile/             # 我的
├── docs/                        # 训练理论、工程、产品、验证记录
├── tests/                       # node:test 单测（编译后运行）
├── scripts/check-repo.mjs       # 仓库约定自检
├── project.config.json          # 团队公共配置（入库）
├── tsconfig.json                # 类型检查（noEmit）
└── tsconfig.test.json           # 测试编译（输出到 .tmp/）
```

分层原则：**`core/` 不 import `wx`，`services/` 只做 wx 适配，页面只做渲染与事件。**
这样计划算法、状态同步、日期换算都能在 CI 里用 Node 直接测。

---

## 3. 命令

```bash
npm install          # 只装 devDependencies（类型与编译工具）
npm run typecheck    # tsc -p tsconfig.json（严格模式，仅类型检查）
npm test             # 编译 core + tests 到 .tmp/，再用 node --test 运行
npm run check        # 仓库自检 + typecheck + test（提交前跑这个）
```

`npm run check` 中的仓库自检会检查：

- `app.json` 仍启用 Skyline / glass-easel / 按需注入 / 自定义导航；
- `project.config.json` 仍使用占位 AppID、TypeScript 编译插件、`skylineRenderEnable`；
- 每个页面都有 `ts/json/wxml/wxss` 四件套；
- `project.private.config.json` 没有被提交；
- WXSS 里没有出现 Skyline 明确不支持的写法（`inline-block`、`*` 选择器、背景渐变、`position: fixed/sticky`）。

---

## 4. Skyline 约束清单（写样式前先看）

来自官方「支持与差异」文档，本仓库已按此实现：

| 约束 | 影响 | 本仓库做法 |
| --- | --- | --- |
| 不支持原生导航栏 | 无法用 `navigationBarTitleText` | 全局 `navigationStyle: "custom"`，`services/nav.ts` 按状态栏 + 胶囊按钮算高度 |
| 页面本身不滚动 | 页面内必须有滚动容器 | 所有页面根节点 `height: 100vh`，内容放 `<scroll-view type="list" scroll-y>` |
| 文本必须放在 `<text>` 内 | 裸文本不渲染/报错 | 所有文案都用 `<text>` 包住 |
| 不支持 `inline-block` | 横向排版只能用 flex | 全部用 `display: flex` + `gap` |
| 不支持通配选择器 `*` | 全局重置会失效 | 只用 `page` / 类选择器 |
| `background-image` 只支持 `<image>` | 渐变不可用 | 用纯色 + 边框 + 留白做层次 |
| `position` 只支持 relative/absolute/fixed | `sticky` 不可用 | 不用吸顶；底部操作栏放在 flex 末尾 |
| `scroll-view` 需显式指定 `type` | 不写 `type="list"` 行为不同 | 纵向/横向滚动都写 `type="list"` |
| `overflow: scroll` 无效 | 只能靠 scroll-view | 不写 `overflow: scroll` |
| 组件 | `progress` / `movable-*` / `web-view` 不适用 | 进度条用 view + width 实现 |
| `button` 默认样式 | 在 Skyline 下不好覆盖 | 用 `view` + `hover-class` + `aria-role="button"` 实现按钮 |

> 本仓库的自检脚本只能覆盖一部分约束（文本包裹、`scroll-view` 之类需要人工检查）。新增页面时请对照上表过一遍。

---

## 5. 状态与数据流

```
wx storage ──▶ services/storage.ts ──▶ core/store.ts ──▶ core/view-model.ts ──▶ page.setData
                    (适配器)             (领域状态 + 持久化)      (纯函数视图模型)
```

- **单一数据源**：`services/store-instance.ts` 里只有一个 store 实例，所有页面共用。
- **同步方式**：每个页面在 `onShow` 里重新计算视图模型（今日 / 计划 / 详情 / 我的），因此完成状态、目标变更会自然同步。
- **完成记录**：`completions: Record<sessionId, ISO time>`，`sessionId = 周次-日期-类型`。
  - 只改目标成绩 / 周跑量 / 水平：日期不变，完成记录保留；
  - 改比赛日期：课次日期平移，旧 id 失效，自动清理（并由「我的」页弹窗提前告知）。
- **持久化键**：`marathon-training.state.v1`。读取失败或结构不符时降级为默认计划，不会白屏。
- **计划生成**：`createPlan(goal, now)` 是纯函数，同一份 goal 永远得到同一份计划（没有随机数），便于测试与复现。

---

## 6. 测试策略

`tests/` 覆盖三类风险：

1. **算法正确性**：12 周结构、周对齐、跑量自洽、配速顺序、减量、水平上限；
2. **状态同步**：跨 store 实例读回、撤销、目标变更后的记录清理、脏数据兜底；
3. **文案边界**：断言课程文案里没有「必定 / 保证达成 / 包PB」这类过度承诺，并且每节课都有安全提示。

运行方式：`tsc -p tsconfig.test.json` 把 `miniprogram/core`、`miniprogram/services`、`miniprogram/pages` 与 `tests` 编译到 `.tmp/test/`，再用 `node --test` 跑。这样测试与被测代码都是同一份源码，不引入额外运行时。

`tests/pages.test.ts` 额外做页面级冒烟：用假的 `wx` / `Page` 运行时加载 4 个页面，执行 `onLoad` / `onShow` / 事件处理函数，断言 `setData` 后的视图模型与 storage 变化。

**没有做的**：没有 Skyline 渲染测试、没有小程序自动化测试（miniprogram-automator，受 AppID 限制）、没有真机性能测试。

---

## 7. 已知限制

- 开发者工具内置 TypeScript 编译插件只做类型擦除（babel transform），**类型错误不会阻断编译**，所以必须依赖 `npm run typecheck`。
- Skyline 的 WebView 回退路径（低版本微信 / PC 端）未做专门验证；`glassEaselWebview: true` 只是统一组件框架。
- 自定义导航高度依赖胶囊按钮位置，极端机型（折叠屏、平板）未逐一验证。
- tabBar 使用原生文字 tabBar（没有图标），属于原型的取舍，不是最终视觉方案。
- `project.private.config.json` 不入库；如果你在本机改了编译设置，记得只改私有配置。

---

## 8. 接真实 AppID 时要做的事

1. 在微信公众平台创建小程序，拿到 AppID；
2. 在开发者工具「详情 → 基本信息」里修改 AppID（会写入 `project.private.config.json`），或直接改 `project.config.json` 的 `appid`；
3. 上传前确认 `project.private.config.json` 没有被提交；
4. `libVersion` 保持在 `3.18.2`（或更新后同步 `docs/engineering.md`）。
