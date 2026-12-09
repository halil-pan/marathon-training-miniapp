# 12 周马拉松训练计划

<!-- hl-brand:block:halio-badges -->
<a href="https://github.com/halil-pan#gh-light-mode-only"><img alt="HL: open source" src="./assets/badges/light/signature.svg#gh-light-mode-only"></a>
<a href="https://github.com/halil-pan#gh-dark-mode-only"><img alt="HL: open source" src="./assets/badges/dark/signature.svg#gh-dark-mode-only"></a>
<a href="./LICENSE#gh-light-mode-only"><img alt="license: MIT" src="./assets/badges/light/license.svg#gh-light-mode-only"></a>
<a href="./LICENSE#gh-dark-mode-only"><img alt="license: MIT" src="./assets/badges/dark/license.svg#gh-dark-mode-only"></a>
<!-- /hl-brand:block:halio-badges -->

<img src="./assets/logo/icon-144.png" width="96" height="96" alt="12 周马拉松训练计划图标">

给一个目标赛事和完赛时间，排出 12 周训练计划。打开小程序只回答三个问题：今天练什么、为什么练、练多少。

## 功能

- **12 周结构**：基础期 → 进展期 → 巅峰期 → 减量期 → 比赛周，按目标日期排到具体每一天。
- **四个页面**：今日（倒计时、本周负荷、今天这一课）、计划（周次切换、阶段、周跑量、训练列表）、训练详情（配速、时长、目的、热身/主课/收操、完成按钮）、我的（目标赛事、比赛日期、目标完赛时间、训练水平）。
- **改了目标就重排**：修改比赛日期或目标成绩后，计划日期与统计同步重算。
- **完成记录**：训练完成状态保存在本机，今日页与计划页自动同步。
- **安全提示**：每节课附注意事项，页面保留医疗边界，不做成绩承诺。

## 使用

尚未发布。用微信开发者工具导入本仓库**根目录**（`miniprogramRoot` 指向 `miniprogram/`），基础库 3.18.2，并在「本地设置」里开启 Skyline 渲染调试。仓库里是 `touristappid`，真实 AppID 只需在工具里改，不会写进仓库。

## 状态

- 12 周计划原型已完成：四个页面可交互，计划由纯函数生成，完成状态跨页同步。
- 本地模拟器编译与仓库自检通过；真机与线上验收未做（没有真实 AppID 与真机测试）。
- 验证到哪一步见 [docs/verification.md](docs/verification.md)。

## 开发

```sh
npm install
npm run check     # 仓库自检 + 类型检查 + 单测
```

核心逻辑放在 `miniprogram/core/`，不依赖 `wx`，可以直接在 Node 里测。训练理论依据与不确定性见 [docs/training-science.md](docs/training-science.md)，技术约束见 [docs/engineering.md](docs/engineering.md)，默认值与文案红线见 [docs/product.md](docs/product.md)。

## 边界

- **不是医疗建议**：有心血管疾病、既往运动损伤、孕期或术后恢复期，请先咨询医生。
- **不是教练处方**：配速由目标成绩推算，没有心率或乳酸阈数据时只能算起点。
- **不做成绩承诺**：12 周结构和配速表是产品默认值，不是「照做就能 PB」。
- 数据只在本机，没有登录、云同步与埋点。

## 许可

[MIT](LICENSE)。
