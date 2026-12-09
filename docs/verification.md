# 验证记录

目的：把「本地通过」和「真机/线上通过」分开记录，不把模拟器结果当成真机验收。

最后更新：2026-12-09

---

## 1. 结论一览

| 验证项 | 状态 | 说明 |
| --- | --- | --- |
| `npm run check`（仓库自检 + 类型检查 + 单测） | ✅ 通过 | 55 个单测全部通过（含 6 个页面冒烟测试） |
| TypeScript 严格模式类型检查 | ✅ 通过 | `tsc -p tsconfig.json`，含页面与 `wx` 类型 |
| JSON 配置合法性 | ✅ 通过 | `app.json`、`project.config.json`、页面 json |
| WXML 结构（标签闭合 / 裸文本 / `scroll-view type` / `wx:key` / 事件处理函数存在） | ✅ 通过 | 自定义校验脚本，见 `scripts/check-repo.mjs` |
| WXSS Skyline 约束（无 inline-block / 无通配选择器 / 无渐变 / 无 fixed） | ✅ 通过 | 同上 |
| 计划算法与状态同步（Node 单测） | ✅ 通过 | 结构、跑量、配速、减重、同步、脏数据 |
| **微信开发者工具模拟器编译** | ⚠️ **未完成** | 本机开发者工具拒绝 `touristappid`，见第 3 节 |
| 自动化 UI 回归（miniprogram-automator） | ⚠️ **未完成** | 依赖模拟器启动，被同一问题阻塞 |
| 真机预览 / 体验版 | ❌ 未做 | 需要真实 AppID 与测试成员 |
| 线上发布 | ❌ 未做 | 原型阶段不做 |

> 结论：**工程侧的静态与逻辑验证已完成；视觉与交互的模拟器验收仍待有 AppID 的环境确认。**

---

## 2. 已做的验证与复现方式

### 2.1 仓库自检 + 类型检查 + 单测

```bash
npm install
npm run check
```

输出（2026-12-09）：

```
仓库自检通过：工程配置、页面文件、Skyline 约束均符合约定。
ℹ tests 55
ℹ pass 42
ℹ fail 0
```

覆盖内容：

- `tests/date.test.ts`：ISO 日期校验、跨月跨年、周一对齐；
- `tests/pace.test.ts`：配速/时长解析与格式化、距离换算；
- `tests/plan.test.ts`：12 周结构与阶段、比赛日定位、84 天周对齐、课表结构与休息日、
  周跑量自洽与上限、相邻周增幅 ≤15%、低强度占比、配速顺序、长距离随阶段提升、
  比赛周课次排序、准备度提示、日期变更后 id 失效、目标合理性提示、
  课程文案不含过度承诺且都有安全提示；
- `tests/store.test.ts`：首次初始化即落盘、跨实例读回、撤销、未知 id、目标变更后的记录清理、
  脏输入兜底、损坏存储降级、`weekProgress`、周视图 7 天定位；
- `tests/view-model.test.ts`：今日页与计划页完成状态一致、休息日与「下一次训练」、
  倒计时、阶段切换、周次越界夹取、详情页状态、目标变更后同步更新。

### 2.2 页面级冒烟测试（假 wx 运行时）

`tests/pages.test.ts` 用内存 storage + 假的 `wx` / `Page` / `getCurrentPages` 把 4 个页面真正跑一遍：

- 今日页：`onLoad` 算出导航高度（状态栏 44 + 44），`onShow` 得到 7 天视图，跳转 session / plan / profile 的 URL 正确；
- 计划页：12 个 chips、周次切换（W9 = 巅峰期）、上一周/下一周、越界夹取、勾选完成写入 storage、再点撤销；
- 详情页：按 id 定位、标记完成/撤销、`feedback` 文案、返回与「没有上一页时 switchTab」、未知 id 不崩溃；
- 我的页：草稿与 `dirty`、滑块/时间/水平/日期事件、保存前弹窗、取消不落盘、清空记录只清 `completions`。

它不能替代模拟器：不验证 Skyline 渲染、布局、自定义导航与真机行为，只保证页面逻辑与 `wx` 调用不炸。

编译范围见 `tsconfig.test.json`（core + services + pages + tests）。

### 2.3 WXML 静态校验

`scripts/check-repo.mjs` 会按 Skyline 的约束检查 WXML：

- 标签必须闭合（手写 WXML 最常见的错误）；
- `<text>` 之外不能有裸文本（Skyline 不渲染）；
- `<scroll-view>` 必须写 `type`；
- `wx:for` 必须有 `wx:key`；
- 所有 `bindtap` / `catchtap` / `bindchange` / `bindinput` 的处理函数必须在该页 `ts` 中存在。

负向验证：临时插入 `bindtap="missingHandler"` 与裸文本后，脚本如预期报错；恢复后通过。

### 2.4 类型与依赖版本

| 工具 | 版本 |
| --- | --- |
| Node.js | v26.13.0 |
| npm | 11.20.0 |
| TypeScript | 7.0.2 |
| miniprogram-api-typings | 5.3.1 |
| 微信开发者工具 | 36.6.0（Stable，macOS） |

---

## 3. 模拟器编译被阻塞的原因

### 3.1 复现命令

```bash
/Applications/wechatwebdevtools.app/Contents/MacOS/cli open --project "$(pwd)"
/Applications/wechatwebdevtools.app/Contents/MacOS/cli auto --project "$(pwd)" --auto-port 9420 --trust-project
```

### 3.2 实际报错

```
✔ Using AppID: touristappid
✖ Fetching AppID (touristappid) detailed information
[error] { code: 'APPID_ERROR', message: 'Error: 不存在此 AppID 请检查后重新输入' }

# cli open 的报错
[error] { code: 10, message: 'Error: 错误 Error: 不存在此 AppID 请检查后重新输入 (code 10)' }
```

`cli islogin` 返回 `{"login": true}`，说明是登录态正常、**AppID 不被接受**，不是环境问题。

### 3.3 为什么现在解决不了

- 仓库使用 `touristappid` 作为占位（见 Issue #1），本机开发者工具 36.6.0 的 CLI 在
  `open` / `auto` 阶段都会校验 AppID，占位值直接失败；
- 自动化 UI 测试（`miniprogram-automator`）必须由 `cli auto` 启动模拟器，因此同样被阻塞；
- 没有真实 AppID，也无法走 `preview` / `upload` / `miniprogram-ci`。

### 3.4 拿到 AppID 后的验收步骤（待执行）

1. 在微信公众平台创建小程序，拿到 AppID；
2. 打开微信开发者工具 → 导入项目 → 目录选仓库根目录；
3. AppID 填真实值（只会写入 `project.private.config.json`，不要提交）；
4. 基础库选 `3.18.2`；「详情 → 本地设置」勾选 **开启 Skyline 渲染调试**；
5. 确认编译无错误，且模拟器左上角显示 `renderer: skyline`；
6. 逐项走查第 4 节的清单；
7. 用真机预览确认自定义导航高度、tabBar、安全区域；
8. 把结果补回本文档，并把第 1 节对应项改为 ✅。

---

## 4. 仍需人工走查的清单（模拟器 + 真机）

工程侧无法自动断言的部分，按页面记录：

### 今日

- [ ] 自定义导航高度正确，不与右上角胶囊按钮重叠
- [ ] 倒计时数字、目标完赛、目标配速显示完整不换行
- [ ] 7 天日历点：今天 / 已完成 / 训练日 / 休息日 四种状态可区分
- [ ] 休息日显示休息卡，且「接下来」列出下一次训练
- [ ] 点训练卡能进入详情，返回后状态不变

### 计划

- [ ] 阶段条 5 个阶段都能高亮到（W1/W5/W9/W11/W12）
- [ ] 12 个周次 chips 可横向滚动，选中态明显
- [ ] 上一周 / 下一周按钮在边界不越界
- [ ] 勾选复选框后：本页进度、今日页进度、详情页状态同步
- [ ] 长标题（比赛日）不撑破行

### 训练详情

- [ ] 时间线（热身 / 主课 / 收操）在长文案下排版正常
- [ ] 底部按钮不遮挡内容，iPhone 安全区留白正确
- [ ] 标记完成后按钮变「已完成 · 点击撤销」，再点能撤销

### 我的

- [ ] 日期选择器可选范围（今天 ~ +2 年）正确
- [ ] 目标完赛时间选择器可用，配速提示随之变化
- [ ] 周跑量滑块拖动时数字实时变化
- [ ] 训练水平三选一切换明显
- [ ] 保存后弹窗（改日期时）与「计划已更新」提示正常
- [ ] 清空记录只清完成记录，目标与计划保留

### 跨页面

- [ ] 冷启动后完成记录仍在（本地存储）
- [ ] 修改比赛日期后：计划日期整体平移、完成记录清空、倒计时更新
- [ ] 低版本微信 / PC 端回退到 WebView 时布局不崩（未验证）

---

## 5. 已知未验证项（明确记录，不假装通过）

1. **Skyline 实际渲染效果**：所有视觉都在文档约束下编写，但没有在模拟器里看过一眼。
2. **glass-easel WXML 编译器差异**：`wx:if` / `wx:for` / 事件绑定按标准写法，未在编译器下验证。
3. **WebView 回退路径**：`glassEaselWebview: true` 只是配置，未测试低版本微信与 PC 端。
4. **原生文字 tabBar 的视觉**：没有图标，只有文字，是否可接受需要设计确认。
5. **自定义导航在极端机型**（折叠屏、平板、鸿蒙）的表现。
6. **性能**：没有测启动耗时、setData 频率、长列表滚动帧率。
7. **无障碍**：只加了 `aria-role`，未用读屏实际测试。
8. **成绩效果**：原型不采集真实训练数据，不做任何效果验证。
9. **数据迁移**：`state.v1` 结构变更时的迁移策略未实现（当前是失效即重建）。

---

## 6. 记录约定

- 每次在模拟器/真机验证后，更新第 1 节和第 4 节的勾选状态，并写上工具版本与日期；
- 不要把「类型检查通过」写成「模拟器通过」；
- 不要把「模拟器通过」写成「真机通过」；
- 截图放在 `docs/` 之外的临时目录，不提交二进制文件。
