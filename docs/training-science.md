# 马拉松科学训练方法：理论依据与证据边界

> 适用对象：本仓库的产品、设计和工程同学。
> 用途：说明「12 周原型计划」里每条规则的来源、强度，以及**哪些只是产品默认值**。
> 不是：医疗建议、个体化教练处方、成绩承诺。

文档版本：v0.1（2026-12）· 维护人：仓库维护者 · 下次复核建议：新增证据或调整计划规则时

---

## 0. 怎么读这份文档

每条结论都带一个来源编号（`[1]`…`[27]`），并在段首标明结论类型：

| 标记 | 含义 | 能不能直接进产品 |
| --- | --- | --- |
| **研究结论** | 来自系统综述 / meta 分析 / RCT / 前瞻队列的具体结果 | 可以作为默认值的依据，但要写明适用人群和条件 |
| **专业共识** | 专业组织立场声明、国际共识会议文件 | 可以作为安全边界和通用建议 |
| **产品启发式** | 为了让大众跑者「今天知道练什么」而设计的规则，没有直接实验证据支持这样做效果更好 | **必须**在产品里标注为默认值，不能包装成科学结论 |

引用格式：`作者. 标题. 期刊 年份;卷(期):页码. DOI / PMID / PMCID`。所有条目都可公开访问，优先给 DOI 与 PubMed 链接。

**证据强度说明（简单版）**：

- 系统综述 / meta 分析：结论更稳，但常受原始研究异质性限制；
- 单个 RCT：能说明因果，但样本、周期、人群有限；
- 前瞻队列：能说明关联，不能单独证明因果；
- 专家共识：是当前专业判断的汇总，不等于实验证据；
- 描述性研究（精英训练画像）：能说明「高水平的人在做什么」，**不能**说明「这样做就能让你达到同样水平」。

---

## 1. 一页速查：结论、强度和产品用法

| # | 结论 | 类型 | 来源 | 在原型里的用法 |
| --- | --- | --- | --- | --- |
| 1 | 高水平耐力运动员长期训练中约 80% 的课次是低强度，约 20% 为高强度；对已高度训练的运动员再加高强度，没有令人信服的长期增益 | 研究结论（描述性 + 干预综述） | [1] | 12 周里低强度课占多数，质量课每周最多 1 次 |
| 2 | 精英运动员的强度分布多为「金字塔型」，部分人在特定阶段用「极化型」；前瞻 RCT 显示极化分布在部分人群优于阈值为主 | 研究结论（综述） | [2][3] | 大众跑者默认偏低强度 + 少量质量课，不做「天天阈值」 |
| 3 | 业余跑者 8 周内「极化」与「聚焦」两种分布成绩提升相近，聚焦组少花约 17% 时间 | 研究结论（RCT，n=38） | [4] | 默认值选择「时间成本更低」的方案，并说明差异不大 |
| 4 | 新手马拉松跑者每周 6 练与每周 4 练（总量少 20%）15 周后马拉松表现无差异 | 研究结论（对照实验，n=51） | [5] | 入门默认每周 4 次，不为了「看起来努力」加课次 |
| 5 | 顶级马拉松选手周跑量与训练速度都更高；马拉松成绩与 VO₂peak 相关（解释约 59% 方差） | 研究结论（横断面） | [6] | 说明「精英跑量不能直接套用」，给周跑量设上限 |
| 6 | 新手跑者两周内周跑量增幅 >30% 时，距离相关损伤风险有升高趋势（HR 1.59，95% CI 0.96–2.66，P=0.07） | 研究结论（前瞻队列，探索性） | [7] | 周跑量倍数表控制在 +15% 以内，并明确不是「10% 定律」 |
| 7 | 训练负荷变化与跑步损伤关系的系统综述：证据非常有限；10% 与 24% 周增幅之间未发现差异（HR 0.8，95% CI 0.6–1.3） | 研究结论（系统综述） | [8] | 不写「每周必须 +10%」，只写「避免突然大幅增加」 |
| 8 | 随机试验中，以「强度进展」为主与以「跑量进展」为主的两组损伤比例相近 | 研究结论（RCT，n=447 完成期） | [9] | 不把某一种进展方式说成唯一正确 |
| 9 | 长期高训练负荷可能降低损伤风险，而训练不足同样可能增加风险；关键是负荷与准备的匹配 | 研究结论 / 观点综述 | [10] | 计划里保留「回落周」，也保留足够基础跑量 |
| 10 | 赛前减量：2 周、跑量非线性下降 41–60%、保持强度与频率，成绩提升最明显 | 研究结论（meta 分析，27 项研究） | [11] | 第 11 周跑量降到约 65%，第 12 周以比赛为主 |
| 11 | 减量应保持强度、明显降量、频率降幅 ≤20%；非线性减量优于阶梯式；常见提升约 3%（0.5–6%） | 专业共识（叙述性综述） | [12] | 减量周保留 1 次短刺激，不做「完全停训」 |
| 12 | 力量训练可改善跑步经济性（多数研究 2–8%）、计时赛与冲刺表现；对 VO₂max 通常无影响；每周 2–3 次、多种模式 | 研究结论（系统综述，24 项） | [13] | 每周提示 2 次力量，质量课前一天不做下肢大重量 |
| 13 | 跑步经济性可通过力量、爆发力、高原、减重等多种途径改善，但单一手段效果有限 | 研究结论（综述） | [14] | 不把「跑姿改造」当成万能解 |
| 14 | 运动营养立场声明：按运动时长分层安排碳水，注重个体耐受与实战演练 | 专业共识 | [15][16] | 长距离课要求演练补给，比赛日不试新方案 |
| 15 | 运动相关低钠血症主要与过量饮水有关；按口渴与体重变化补水，不把补盐当作可靠预防手段 | 专业共识（国际共识会议） | [17] | 明确写入「不要强迫自己大量喝水」 |
| 16 | 补液目标：避免体重丢失 >2%，个体出汗差异大，应个性化 | 专业共识（ACSM 立场声明） | [18] | 长距离课提示记录体重变化 |
| 17 | 热病是急症：热射病需立即降温并送医 | 专业共识（ACSM 立场声明） | [19] | 高温提示写在长距离课的 safety 字段 |
| 18 | 长距离比赛心脏骤停总体发生率低（马拉松约 1.01/10 万），多为心血管疾病；旁观者 CPR 提高生存率 | 研究结论（登记研究） | [20][21] | 医疗边界写「有心血管病史先就医」 |
| 19 | 能量可用性不足（REDs）影响骨健康、内分泌与表现，男女都可能发生 | 专业共识（IOC 2023） | [22] | 不鼓励「低热量 + 高跑量」组合 |
| 20 | 过度训练综合征需排除诊断，核心处理是减负荷与恢复 | 专业共识（ECSS/ACSM 联合） | [23] | 状态不佳时允许「降级执行」 |
| 21 | 主观自评指标（疲劳、睡眠、酸痛）在监测训练反应上优于多数客观指标 | 研究结论（系统综述） | [24] | 原型只用「完成/未完成」，不假装能算恢复 |
| 22 | AI 生成的马拉松计划在结构上常对齐主流原则，但个体化不足、配速建议不一致，需要专业监督 | 研究结论（描述性比较） | [25] | 本产品自我定位为「默认值 + 教育」，不是教练替代品 |
| 23 | 成人每周应进行 150–300 分钟中等强度或 75–150 分钟高强度有氧活动，并每周 2 次力量训练 | 专业共识（WHO 2020） | [26][27] | 「我的」页说明计划低于/高于公共健康下限时的含义 |

> 说明：本表是「当前产品规则的证据索引」，不是对文献的完整综述。若要改规则，先改这张表，再改代码。

---

## 2. 训练量与频率

**研究结论**：精英耐力运动员每周训练 10–13 次，绝大部分课次是低强度 [1]。顶级马拉松选手的周跑量和高强度速度都显著高于次一级选手 [6]。新手马拉松跑者在 15 周准备中，每周 6 练与每周 4 练（总量少 20%）的马拉松表现没有差异 [5]。

**这意味着什么**

- 跑量对成绩重要，但**「多」本身不是目标**；对大众跑者，能长期维持的量比峰值更重要。
- 加课次不会自动带来更好结果；4 次/周足以完成一次新手马拉松准备（在样本条件下）。
- 精英的周跑量（常见 150–200 km 量级）与本产品用户（10–60 km/周）不是同一问题，不能直接套用 [6]。

**产品启发式**：周跑量由用户自己填的「基准」决定，再乘阶段系数，并受水平上限约束（入门 55 km/周、进阶 78、高阶 100）。上限是产品为了保护大众跑者设的，不是研究结论。

**不确定性**：现有研究多来自特定人群（丹麦/北美跑者、大学生、精英样本），对中国大众跑者的外推有限。

---

## 3. 长距离跑

**研究结论**：新手马拉松跑者的对照实验中，较低总量的组同样完成了马拉松准备 [5]，说明长距离课的价值在于「覆盖比赛时长与供能需求」，而不在于把每周总量堆到某个数字。

**专业共识**：长距离课是马拉松准备的核心课之一，但需要配合补给演练与恢复安排；具体距离/时长没有统一标准（不同教练体系差异很大）。

**产品启发式**：长距离占周跑量的 32%–42%（基础 32%、进展 36%、巅峰 42%、减量 34%），入门跑者周跑量低时长距离最低 6 km。比例随阶段上升，是为了避免「周跑量 32 km、最长只跑 13 km」这种准备不足的组合；它来自「保证一次长课、又不让单次超过周量一半」的产品判断，**没有直接实验证据**支持某个具体比例是最优值。

**安全提示**：长距离课需要演练补给、注意高温、避免比赛日首次尝试新方案（见第 7 节）。出现意识模糊、呕吐、剧烈头痛等疑似低钠血症症状必须停止并求助 [17]。

---

## 4. 强度分布：低强度为主，质量课占少数

**研究结论**：对高水平耐力运动员的描述性研究反复观察到约 80% 课次为低强度（约 2 mmol/L 血乳酸），约 20% 为高强度；对已高度训练者继续增加高强度，缺乏令人信服的长期增益 [1]。精英训练分布多为金字塔型，部分人在赛季特定阶段采用极化型；前瞻 RCT 在部分人群中显示极化分布优于以阈值为主的分布 [2][3]。

**研究结论（反例很重要）**：38 名业余跑者 8 周训练，极化组（77/3/20）与聚焦组（40/50/10）在 VO₂max、阈值速度、跑步经济性上提升相近，聚焦组还少花约 17% 时间 [4]。这说明：**对业余跑者，「怎么做」的差异可能小于「能不能持续做」**。

**产品启发式**：

- 每周最多 1 次质量课（节奏跑 / 间歇 / 比赛配速），其余为轻松跑与长距离；
- 基础期不安排高强度间歇，只做加速跑（strides）；
- 质量课配速由目标成绩线性推算（节奏 = 马配 −10 秒/km，间歇 = 马配 −45 秒/km），并给 ±6 秒区间；
- 一周内不叠加两次质量课；质量课前一天不安排下肢大重量力量。

**不确定性**：80/20 来自精英描述性研究，不是「大众跑者的处方剂量」；业余跑者的最优分布仍无定论 [2][4]。

---

## 5. 周期化与减量

**研究结论**：27 项研究的 meta 分析显示，2 周减量、跑量非线性下降 41–60%、维持强度与频率，成绩提升效应最大（effect ≈ 0.59–0.72）[11]。

**专业共识**：减量应保持强度、明显降低跑量（可达 60–90%）、频率降幅不超过 20%；非线性（渐进）减量优于阶梯式；减量期 4 天到 28 天以上都可能有效；成绩常见提升约 3%（0.5–6%）[12]。

**产品启发式**：12 周结构为 基础期 W1–4 / 进展期 W5–8 / 巅峰期 W9–10 / 减量期 W11 / 比赛周 W12；W11 跑量系数 0.65，W12 只保留比赛和两次短轻松跑；W7 设为回落周（0.90）以避免连续加量。

**注意**：W11 的「65%」比文献里的 41–60% 降幅更保守（降得更多），因为大众跑者往往在赛前紧张加练；这是产品选择，不是最优值。

---

## 6. 力量训练

**研究结论**：系统综述（24 项研究）显示，力量训练可改善跑步经济性（多数研究 2–8%）、1.5–10 km 计时赛与冲刺表现；对 VO₂max 通常无影响；不负面影响身体成分；建议每周 2–3 次、包含多种模式（大重量、爆发力、增强式）[13]。跑步经济性还受多因素影响，单一手段效果有限 [14]。

**专业共识**：力量训练是耐力项目的重要补充，但需要与跑量协调，避免在质量课前造成下肢疲劳（本条为训练学共识，非单一文献结论）。

**产品启发式**：每周提示 2 次、每次 15–20 分钟的基础力量（深蹲/髋铰链/提踵/侧向稳定），巅峰期降为 1 次维持，减量期只做激活。

**不确定性**：现有研究样本多为中长跑运动员（≥6 个月训练经验），大众马拉松跑者的最优剂量未知。

---

## 7. 营养、补水与运动相关低钠血症

**专业共识（营养）**：ACSM/AND/DC 联合立场声明按运动时长分层给出碳水建议，强调个体耐受、赛前赛中演练和总能量充足 [15]。运动中碳水摄入需要个体化，葡萄糖 + 果糖等多转运糖可提高吸收上限 [16]。

**专业共识（补水）**：ACSM 立场声明建议：运动前数小时开始补水；运动中目标是避免体重丢失超过 2%；出汗率和汗钠个体差异大，应通过运动前后体重测量估算个体需求；电解质/碳水饮料在特定情况下优于纯水 [18]。

**专业共识（低钠血症）**：第三届国际运动相关低钠血症共识指出，过量饮水是主要风险因素，应避免「越多越好」的补水观念；目前没有证据支持常规补盐可以可靠预防运动相关低钠血症；出现意识模糊、呕吐、剧烈头痛、协调障碍等症状需立即停止运动并就医 [17]。

**专业共识（热病）**：运动性热病是急症，热射病需要立即降温并转运，不能只靠补水解决 [19]。

**产品启发式**：

- 长距离课固定提示「按平时习惯演练补给，比赛日不首次尝试」；
- 明确写「不要强迫自己大量喝水」；
- 不提供具体克数/毫升数的个体化处方（因为缺少用户体重、出汗率、天气等输入）；
- 出现红旗症状时，产品只做「停止 + 就医」提示，不做处理建议。

**边界**：营养与补水建议必须保留个体差异；孕期、慢性病、服药人群需要医生或注册营养师参与。

---

## 8. 负荷管理与伤病风险

**研究结论（证据有限，方向不一致）**：

- 874 名新手跑者的前瞻队列：两周内周跑量增幅 >30% 与距离相关损伤风险升高相关（HR 1.59，95% CI 0.96–2.66，P=0.07），未达统计学显著；三组总体损伤率无显著差异 [7]。
- 系统综述：纳入 4 项研究，其中 3 项提示负荷增加与损伤风险相关；但「10% 增幅」与「24% 增幅」之间未发现差异（HR 0.8，95% CI 0.6–1.3）[8]。
- 随机试验（Run Clever）：以强度进展为主 vs 以跑量进展为主，16 周内损伤比例相近 [9]。
- 训练负荷与损伤的关系不是单调的：长期高负荷可能带来保护作用，训练不足也可能增加风险 [10]。
- 训练错误的系统综述把「训练量/强度突然变化」列为常见相关因素，但原始研究质量参差 [28]。

**所以，关于「每周加 10%」**：

> 「每周最多增加 10%」是**经验规则**，不是科学定律。现有证据既不能证明 10% 是安全阈值，也不能证明超过 10% 必然受伤 [7][8][9]。本产品不使用「10% 法则」作为卖点，而是在周跑量倍数表之上再加一条硬约束：**相邻两周增幅不超过 15%**（回落周之后重新爬升也受限），并安排回落周与减量周；这是一种**保守的产品默认值**，不是被验证的最优方案。

**产品启发式**：基础期从基准的 80% 起步，逐周到 100%，进展期最高到 115%，巅峰期 120%，随后回落与减量；同时设置水平上限。目标是在「足够刺激」与「可恢复」之间给一个不会太激进的默认起点。

---

## 9. 大众跑者与精英跑者的差异

**研究结论**：顶级马拉松选手的周跑量与训练速度都显著更高，成绩与 VO₂peak 强相关 [6]。精英训练分布（80/20）来自「已经能承受大跑量」的人群 [1]。

**必须避免的推论**：

1. ❌ 「精英每周 180 km，所以我也要」——人群、年限、恢复条件、天赋完全不同 [6]。
2. ❌ 「80/20 是科学定律」——它是描述性观察 + 部分 RCT 结果，人群与剂量仍需界定 [1][2][4]。
3. ❌ 「照表执行就能 PB」——成绩受训练年限、体重、恢复、赛道、天气、遗传等多因素影响，计划只能控制其中一小部分。

**产品启发式**：默认值随「训练水平」变化（课次数量、周跑量上限、质量课类型），并在「我的」页明确写出当前水平对应的描述。

---

## 10. 监测、恢复与个体化

**研究结论**：系统综述显示，主观自评指标（疲劳、睡眠质量、肌肉酸痛、压力）在监测训练反应方面优于多数常用客观指标 [24]。

**专业共识**：过度训练综合征是排除性诊断，核心处理是降低负荷与保证恢复；没有单一生物标志物可以确诊 [23]。能量可用性不足（REDs）会影响骨健康、内分泌、免疫与表现，男女均可发生 [22]。

**产品启发式**：原型只记录「完成 / 未完成」，不声称能评估恢复状态，也不给出「 readiness 分数」，避免制造虚假精确感。后续若要加恢复评分，应优先使用主观量表并结合个体基线。

---

## 11. 医疗边界与红旗症状

**研究结论**：美国 2000–2010 年 1090 万人次长距离比赛中发生 59 例心脏骤停（0.54/10 万；马拉松 1.01/10 万），多数由心血管疾病导致；旁观者 CPR 是生存的重要预测因素 [20]。2010–2023 年的更新登记研究继续报告低发生率与病因分布 [21]。

**产品必须表达的边界**：

- 本计划不替代医生、康复师或专业教练的个体化建议；
- 有心血管疾病、既往运动损伤、孕期、术后恢复期、进食障碍史，应先咨询医生；
- **立即停止并就医**的红旗：胸痛或胸闷、晕厥前兆、异常心悸、静息心率持续异常升高、意识模糊、呕吐、剧烈头痛、协调障碍、无法缓解的关节锐痛、发热伴全身症状；
- 疑似运动相关低钠血症（意识模糊、呕吐、头痛、抽搐）时，停止运动、寻求医疗帮助，**不要**继续大量喝水 [17]；
- 疑似热射病（高热、意识改变、皮肤灼热）时立即降温并呼叫急救 [19]。

---

## 12. 「12 周原型计划」如何映射到证据

| 计划规则 | 取值 | 证据定位 | 备注 |
| --- | --- | --- | --- |
| 周期结构 | 基础 4 周 / 进展 4 周 / 巅峰 2 周 / 减量 1 周 / 比赛周 | 产品启发式（参考 [11][12] 的减量结论） | 12 周是产品选择的长度，不是唯一正确答案 |
| 周跑量倍数 | 0.80 → 1.20，W7 回落 0.90，W11 0.65 | 产品启发式（保守于 [7][8] 的观察区间） | 不是「10% 法则」 |
| 周环比增幅上限 | ≤15%，回落周后重新爬升同样受限 | 产品启发式 | 阈值是保守选择，无实验证据 |
| 准备度提示 | 峰值周 <45 km 或最长长距离 <23 km → 标注「低跑量完赛方案」 | 产品启发式 | 让用户知道当前跑量能支持什么 |
| 每周课次 | 入门 4 / 进阶 5 / 高阶 6 | 研究结论支持 4 次/周可完成新手准备 [5] | 课次上限是产品选择 |
| 质量课 | 每周 ≤1 次；基础期只做 strides | 研究结论 [1][2][3]，反例 [4] | 业余跑者差异可能不大，优先可持续性 |
| 长距离占比 | 基础 32% / 进展 36% / 巅峰 42% / 减量 34% | 产品启发式 | 无直接最优比例证据；低跑量用户提高占比，避免长课过短 |
| 跑量准备度提示 | 峰值周 <45 km 或最长长距离 <23 km → 提示低跑量方案 | 产品启发式 | 阈值来自训练学经验，不是研究结论 |
| 配速推导 | 由目标成绩线性推算 | 产品启发式 | 目标成绩 ≠ 能力，故给出「目标偏激进」提示 |
| 配速区间 | 质量课 ±6 秒/km，轻松跑 ±12 秒/km | 产品启发式 | 用于降低「死盯配速」的风险 |
| 力量提示 | 每周 2 次，巅峰期 1 次 | 研究结论 [13] | 文献支持 2–3 次；频率按阶段调整属产品判断 |
| 减量 | W11 跑量 65%，保留短刺激 | 研究结论 [11] + 共识 [12] | 降幅比文献更保守，属产品选择 |
| 安全文案 | 每节课都有 safety 字段 | 专业共识 [17][18][19][20] | 红旗症状固定出现在长距离与强度课 |
| 目标提示 | 目标配速明显快于水平基准时提示「不承诺达成」 | 产品启发式 | 避免过度承诺 |

**证据映射的自检问题**（改规则前先回答）：

1. 这条规则是研究结论、专业共识，还是产品启发式？
2. 如果是启发式，产品里有没有把它标成默认值？
3. 换人群（新手 / 女性 / 40+ / 有伤病史）还成立吗？
4. 如果用户不照做，产品会怎么提示？会不会变成道德压力？

---

## 13. 明确的不确定性（不要假装知道）

1. **最优周跑量增幅**：没有统一定论，10% 与 24% 之间未发现差异 [8]，>30% 的关联也未达显著 [7]。
2. **业余跑者的最优强度分布**：极化 vs 金字塔 vs 阈值为主，证据不一致 [2][3][4]。
3. **长距离的最优占比与最长距离**：缺少剂量-反应研究。
4. **大众跑者的力量训练最优剂量**：多来自运动员样本 [13]。
5. **个体化配速**：目标成绩 ≠ 当前能力；没有心率/乳酸阈数据时，线性推算只能算起点。
6. **恢复监测**：单靠「完成/未完成」无法评估恢复；主观量表更适合，但本原型未实现 [24]。
7. **中国人群数据**：多数研究来自欧美样本，外推需谨慎。
8. **AI 课表的长期效果**：目前只有定性比较研究，缺少 RCT [25]。

---

## 14. 参考文献

所有链接可公开访问（PubMed 摘要 / 出版社 DOI / 官方文件）。访问日期：2026-12。

1. Seiler S. What is best practice for training intensity and duration distribution in endurance athletes? *Int J Sports Physiol Perform.* 2010;5(3):276–291. doi:10.1123/ijspp.5.3.276 · PMID 20861519 · https://pubmed.ncbi.nlm.nih.gov/20861519/
2. Stöggl TL, Sperlich B. The training intensity distribution among well-trained and elite endurance athletes. *Front Physiol.* 2015;6:295. doi:10.3389/fphys.2015.00295 · PMCID PMC4621419 · https://pubmed.ncbi.nlm.nih.gov/26578968/
3. Seiler KS, Kjerland GØ. Quantifying training intensity distribution in elite endurance athletes: is there evidence for an "optimal" distribution? *Scand J Med Sci Sports.* 2006;16(1):49–56. doi:10.1111/j.1600-0838.2004.00418.x · PMID 16430681 · https://pubmed.ncbi.nlm.nih.gov/16430681/
4. Festa L, Tarperi C, Skroce K, La Torre A, Schena F. Effects of different training intensity distribution in recreational runners. *Front Sports Act Living.* 2019;1:70. doi:10.3389/fspor.2019.00070 · PMCID PMC7739641 · https://pubmed.ncbi.nlm.nih.gov/33344993/
5. Dolgener FA, Kolkhorst FW, Whitsett DA. Long slow distance training in novice marathoners. *Res Q Exerc Sport.* 1994;65(4):339–346. doi:10.1080/02701367.1994.10607638 · PMID 7886283 · https://pubmed.ncbi.nlm.nih.gov/7886283/
6. Billat VL, Demarle A, Slawinski J, Paiva M, Koralsztein JP. Physical and training characteristics of top-class marathon runners. *Med Sci Sports Exerc.* 2001;33(12):2089–2097. doi:10.1097/00005768-200112000-00018 · PMID 11740304 · https://pubmed.ncbi.nlm.nih.gov/11740304/
7. Nielsen RØ, Parner ET, Nohr EA, Sørensen H, Lind M, Rasmussen S. Excessive progression in weekly running distance and risk of running-related injuries: an association which varies according to type of injury. *J Orthop Sports Phys Ther.* 2014;44(10):739–747. doi:10.2519/jospt.2014.5164 · PMID 25155475 · https://pubmed.ncbi.nlm.nih.gov/25155475/
8. Damsted C, Glad S, Nielsen RO, Sørensen H, Malisoux L. Is there evidence for an association between changes in training load and running-related injuries? A systematic review. *Int J Sports Phys Ther.* 2018;13(6):931–942. PMCID PMC6253751 · PMID 30534459 · https://pubmed.ncbi.nlm.nih.gov/30534459/
9. Ramskov D, Rasmussen S, Sørensen H, Parner ET, Lind M, Nielsen RO. Run Clever – No difference in risk of injury when comparing progression in running volume and running intensity in recreational runners: a randomised trial. *BMJ Open Sport Exerc Med.* 2018;4(1):e000333. doi:10.1136/bmjsem-2017-000333 · PMCID PMC5841490 · https://pubmed.ncbi.nlm.nih.gov/29527322/
10. Gabbett TJ. The training–injury prevention paradox: should athletes be training smarter and harder? *Br J Sports Med.* 2016;50(5):273–280. doi:10.1136/bjsports-2015-095788 · PMID 26758673 · https://pubmed.ncbi.nlm.nih.gov/26758673/
11. Bosquet L, Montpetit J, Arvisais D, Mujika I. Effects of tapering on performance: a meta-analysis. *Med Sci Sports Exerc.* 2007;39(8):1358–1365. doi:10.1249/mss.0b013e31806010e0 · PMID 17762369 · https://pubmed.ncbi.nlm.nih.gov/17762369/
12. Mujika I, Padilla S. Scientific bases for precompetition tapering strategies. *Med Sci Sports Exerc.* 2003;35(7):1182–1187. doi:10.1249/01.MSS.0000074448.73931.11 · PMID 12840640 · https://pubmed.ncbi.nlm.nih.gov/12840640/
13. Blagrove RC, Howatson G, Hayes PR. Effects of strength training on the physiological determinants of middle- and long-distance running performance: a systematic review. *Sports Med.* 2018;48(5):1117–1149. doi:10.1007/s40279-017-0835-7 · PMCID PMC5889786 · https://pubmed.ncbi.nlm.nih.gov/29249083/
14. Barnes KR, Kilding AE. Strategies to improve running economy. *Sports Med.* 2015;45(1):37–56. doi:10.1007/s40279-014-0246-y · PMID 25164465 · https://pubmed.ncbi.nlm.nih.gov/25164465/
15. Thomas DT, Erdman KA, Burke LM. American College of Sports Medicine joint position statement: nutrition and athletic performance. *Med Sci Sports Exerc.* 2016;48(3):543–568. doi:10.1249/MSS.0000000000000852 · PMID 26891166 · https://pubmed.ncbi.nlm.nih.gov/26891166/
16. Jeukendrup A. A step towards personalized sports nutrition: carbohydrate intake during exercise. *Sports Med.* 2014;44(Suppl 1):S25–S33. doi:10.1007/s40279-014-0148-z · PMID 24791914 · https://pubmed.ncbi.nlm.nih.gov/24791914/
17. Hew-Butler T, Rosner MH, Fowkes-Godek S, et al. Statement of the Third International Exercise-Associated Hyponatremia Consensus Development Conference, Carlsbad, California, 2015. *Clin J Sport Med.* 2015;25(4):303–320. doi:10.1097/JSM.0000000000000221 · PMID 26102445 · https://pubmed.ncbi.nlm.nih.gov/26102445/
18. American College of Sports Medicine (Sawka MN, Burke LM, Eichner ER, Maughan RJ, Montain SJ, Stachenfeld NS). Position stand: exercise and fluid replacement. *Med Sci Sports Exerc.* 2007;39(2):377–390. doi:10.1249/mss.0b013e31802ca597 · PMID 17277604 · https://pubmed.ncbi.nlm.nih.gov/17277604/
19. American College of Sports Medicine. Position stand: exertional heat illness during training and competition. *Med Sci Sports Exerc.* 2007;39(3):556–572. doi:10.1249/MSS.0b013e31802fa199 · PMID 17473783 · https://pubmed.ncbi.nlm.nih.gov/17473783/
20. Kim JH, Malhotra R, Chiampas G, et al. Cardiac arrest during long-distance running races. *N Engl J Med.* 2012;366(2):130–140. doi:10.1056/NEJMoa1106468 · PMID 22236223 · https://pubmed.ncbi.nlm.nih.gov/22236223/
21. Kim JH, Rim AJ, Miller JT, et al. Cardiac arrest during long-distance running races. *JAMA.* 2025;333(19):1699–1707. doi:10.1001/jama.2025.3026 · PMCID PMC11955904 · https://pubmed.ncbi.nlm.nih.gov/40159341/
22. Mountjoy M, Ackerman KE, Bailey DM, et al. 2023 International Olympic Committee's (IOC) consensus statement on relative energy deficiency in sport (REDs). *Br J Sports Med.* 2023;57(17):1073–1097. doi:10.1136/bjsports-2023-106994 · PMID 37752011 · https://pubmed.ncbi.nlm.nih.gov/37752011/
23. Meeusen R, Duclos M, Foster C, et al. Prevention, diagnosis, and treatment of the overtraining syndrome: joint consensus statement of the European College of Sport Science and the American College of Sports Medicine. *Med Sci Sports Exerc.* 2013;45(1):186–205. doi:10.1249/MSS.0b013e318279a10a · PMID 23247672 · https://pubmed.ncbi.nlm.nih.gov/23247672/
24. Saw AE, Main LC, Gastin PB. Monitoring the athlete training response: subjective self-reported measures trump commonly used objective measures: a systematic review. *Br J Sports Med.* 2016;50(5):281–291. doi:10.1136/bjsports-2015-094758 · PMID 26423706 · https://pubmed.ncbi.nlm.nih.gov/26423706/
25. Montaruli G, Nikolaidis PT, Racil G, Maffulli N, Migliaccio GM, Padulo J. Artificial intelligence-generated marathon training programs: reliable tools in exercise prescription for athletic performance? *Br Med Bull.* 2026;157(1):ldag010. doi:10.1093/bmb/ldag010 · PMID 41722095 · https://pubmed.ncbi.nlm.nih.gov/41722095/
26. World Health Organization. WHO guidelines on physical activity and sedentary behaviour. 2020. https://www.who.int/publications/i/item/9789240015128
27. Bull FC, Al-Ansari SS, Biddle S, et al. World Health Organization 2020 guidelines on physical activity and sedentary behaviour. *Br J Sports Med.* 2020;54(24):1451–1462. doi:10.1136/bjsports-2020-102955 · PMID 33239350 · https://pubmed.ncbi.nlm.nih.gov/33239350/
28. Nielsen RO, Buist I, Sørensen H, Lind M, Rasmussen S. Training errors and running related injuries: a systematic review. *Int J Sports Phys Ther.* 2012;7(1):58–75. PMID 22389869 · https://pubmed.ncbi.nlm.nih.gov/22389869/

---

## 15. 变更记录

| 日期 | 版本 | 变更 |
| --- | --- | --- |
| 2026-12 | v0.1 | 初版：训练量、强度分布、周期化、力量、营养补水、负荷管理、医疗边界，并映射 12 周原型 |

## 16. 维护约定

1. 改 `miniprogram/core/plan.ts` 里的任何倍数、比例、配速公式，必须同步更新第 12 节的映射表。
2. 新增文献优先选择系统综述 / meta 分析 / 专业组织共识；引用必须给 DOI 或 PMID。
3. 不允许把产品启发式写成「研究证明」；新增启发式必须写清楚「为什么这样选」。
4. 任何营养/补水的具体数字，如果没有对应文献页码支持，就不要写进产品文案。
