# 12 周马拉松训练计划 · 微信小程序原型

一个可以点击的微信小程序训练原型，用来验证一件事：

> **科学训练能不能被跑者每天理解和执行？**

首屏回答三个问题——今天练什么、为什么练、练多少；其余页面负责「12 周结构」和「目标调整」。

- 原生小程序 + TypeScript + Skyline 渲染引擎 + glass-easel 组件框架
- 4 个页面：今日 / 计划 / 训练详情 / 我的
- 12 周计划由纯函数生成：基础期 → 进展期 → 巅峰期 → 减量期 → 比赛周
- 完成记录与目标设置保存在本机，页面之间自动同步
- 全部训练文案附安全提示，明确医疗边界，不做成绩承诺

---

## 状态

| 项 | 状态 |
| --- | --- |
| 工程初始化（Issue #1） | 已完成，`npm run check` 通过 |
| 训练科学文档（Issue #2） | 已完成，28 条可追溯来源 |
| 12 周计划原型（Issue #3） | 已完成，4 页可交互 |
| 本地模拟器编译 | 见 `docs/verification.md` |
| 真机 / 线上验收 | **未做**（没有真实 AppID 与真机测试） |

> 原型只验证「理解与执行」，不验证成绩效果。所有强度、跑量比例都是产品默认值，理论依据与不确定性见 `docs/training-science.md`。

---

## 快速开始

### 1. 安装开发依赖（可选，但建议）

```bash
npm install
```

只装 `typescript`、`miniprogram-api-typings`、`@types/node`，用于类型检查与单测；小程序运行时不需要它们。

### 2. 用微信开发者工具打开

1. 打开「微信开发者工具」→ 导入项目；
2. 目录选择**本仓库根目录**（`project.config.json` 在根目录，`miniprogramRoot` 指向 `miniprogram/`）；
3. AppID 默认是 `touristappid`（游客模式占位）。有真实 AppID 时在「详情 → 基本信息」修改，只会写入 `project.private.config.json`，不会污染仓库；
4. 基础库选择 `3.18.2` 或更新版本；
5. 确认「详情 → 本地设置」里勾选 **开启 Skyline 渲染调试**。

### 3. 跑检查

```bash
npm run check     # 仓库自检 + 类型检查 + 55 个单测
```

---

## 目录

```
miniprogram/
  core/        纯逻辑：日期、配速、12 周计划生成、状态、视图模型（可在 Node 中测试）
  services/    wx API 适配：本地存储、全局 store、自定义导航尺寸
  pages/       today / plan / session / profile
docs/          training-science.md（理论依据）、engineering.md、product.md、verification.md
tests/         node:test 单测
scripts/       check-repo.mjs（仓库约定自检）
```

架构原则：`core/` 不依赖 `wx`，`services/` 只做适配，页面只做渲染与事件。这样计划算法和状态同步可以在 CI 里直接测。

---

## 命令

| 命令 | 作用 |
| --- | --- |
| `npm run typecheck` | 严格模式类型检查（`noEmit`） |
| `npm test` | 编译到 `.tmp/` 后运行 `node --test`（含页面级冒烟测试） |
| `npm run check` | 仓库自检 + 类型检查 + 单测 |

---

## 文档

| 文件 | 内容 |
| --- | --- |
| [`docs/training-science.md`](docs/training-science.md) | 训练量、强度分布、长距离、周期化、力量、营养补水、负荷管理、医疗边界；区分研究结论 / 专业共识 / 产品启发式，并映射到 12 周计划 |
| [`docs/engineering.md`](docs/engineering.md) | 技术选型依据、Skyline 约束清单、数据流、测试策略、已知限制 |
| [`docs/product.md`](docs/product.md) | 验证假设、页面信息层级、视觉 token、默认值清单、文案红线 |
| [`docs/verification.md`](docs/verification.md) | 验证记录：模拟器 / 自动化 / 真机分别做到哪一步，哪些没验证 |

---

## 边界

- **不是医疗建议**：有心血管疾病、既往运动损伤、孕期、术后恢复期，请先咨询医生。
- **不是教练处方**：配速由目标成绩线性推算，没有心率 / 乳酸阈数据时只能算起点。
- **不做成绩承诺**：12 周结构和配速表是产品默认值，不是「照做就能 PB」。
- **数据只在本地**：没有登录、没有云同步、没有埋点上报；清除小程序缓存会丢记录。
- **营养与补水**：只提示「演练、别过量饮水、比赛日不试新方案」，不给个体化剂量。

出现胸痛、晕厥前兆、异常心悸、意识模糊、呕吐、剧烈头痛或无法缓解的疼痛，**立即停止并就医**。

---

## License

内部原型项目，未指定开源许可。
