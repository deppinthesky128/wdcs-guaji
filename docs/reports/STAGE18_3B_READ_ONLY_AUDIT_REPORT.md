# 《武道长生录》Stage 18.3-B-0 后期数值体系只读审计总报告

- **审计日期**：2026-11-30
- **审计性质**：**100% 只读源码审查 + 确定性战斗与数值仿真**（严守阶段约束：未修改任何业务代码、测试断言、配置、数值公式或存档结构）
- **交付物全集（共 9 份，全部位于 `docs/reports/`）**：
  1. [B0-1 玩家成长与乘区审计报告](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B_PLAYER_GROWTH_AUDIT.md)
  2. [B0-2 七件后期新增与终局装备递进审计](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B_EQUIPMENT_PROGRESSION_AUDIT.md)
  3. [B0-3 六种核心材料可达性与掉率审计](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B_MATERIAL_ACCESSIBILITY_AUDIT.md)
  4. [B0-3 材料全链路依赖明细表 (`CSV`)](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B_MATERIAL_DEPENDENCY.csv)
  5. [B0-4 终局全量首领难度与梯度审计](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B_BOSS_DIFFICULTY_AUDIT.md)
  6. [B0-5 126 组实战 TTK 与生存仿真明细表 (`CSV`)](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B_TTK_MATRIX.csv)
  7. [B0-5 TTK、DPS 与在线/离线一致性审计](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B_TTK_SURVIVABILITY_AUDIT.md)
  8. [B0-6 未来成长空间预算与扩展冲击评估](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B_FUTURE_GROWTH_BUDGET.md)
  9. **本文档**：Stage 18.3-B-0 总结报告与 18.3-B-1 改造优先级路线图

---

## 一、核心执行摘要

对 **R28 准仙帝 → R29 仙帝 → 祭道 → 祭道之上** 全路径（36 套合法构筑 × 52 尊终局首领 × 126 组在线/离线仿真）展开源码级核查后，确认当前后期数值存在 **三处严重结构性倒挂** 与 **四重隐藏机制失真**：

1. **R28 开荒并非“数值微偏低”，而是“四重耦合致死”**：R28 `A_开荒`（12/12 组全灭）拥有 `渊海劫光战戟` 后仍被 `end_quasidi_1` 在 **`t = 0.60s`** 首刀拍死（`theoryDeathSec = 0.123s–0.225s`），同时普攻完全 `NORMAL_CLAMPED` 为 `1` 伤——根源在全身防具跨阶断档 + Boss `49%` 无视防御 + Boss 单击实伤超出玩家 `MaxHP` `3.4 倍`以上。
2. **两级跨阶段首领梯度彻底倒挂**：
   - **第一处断崖**：Mod 校准仅覆盖 R28/R29，跳过祭道，使 **`end_jidao_10` (`6.75e28 HP`) 反比前阶 `end_xiandi_10` (`3.14e32 HP`) 弱 `4,652 倍`**，祭道变成理论 TTK 仅 **`7.17e-12s ~ 1.93e-8s`** 的零难度木桩；
   - **第二处倒挂**：守门小 Boss **`beyond_dao_9/10` (`8.20e38 DEF`, `1.25e39 ATK`, `1.35e40 HP`) 比终极 Boss `三世铜棺之主` (`3.95e36 DEF`, `8.57e36 ATK`, `3.14e39 HP`) 强 `207.6× DEF`、`145.9× ATK`、`4.3× HP`**。
3. **《超脱源海》三件套完全压废唯一终极掉落《三世铜棺》**：三件套单件攻击 (`8e33–1.6e34`) 比 `三世铜棺` (`4.94e30`) 高出 **数千倍**；穿上三件套后，换上 `0.04% noPity` 掉落（6h CD）的 `三世铜棺`，角色总 ATK 仅涨 **`+0.011%`**，HP/DEF 增长 **`0.000%`**；而空拿 `三世铜棺`（无三件套）会在 `t = 0.60s` 被 `三世铜棺之主` 反杀。
4. **0.35s 地板与开局无冷却爆发遮掩了所有问题，且未来空间已负溢出**：114/126 组战斗被 `独断万古·他化自在`（`32.24×` × `223×–738×` 暴伤）压缩在 `0.35s` 首击结束（`TICK_FLOOR_MASKED`）；当前 `BEYOND C_极限` 已溢出 `三世铜棺之主` **`5,660×`**，若按原样加入未来 `+40×` 系统，溢出将暴涨至 **`226,000×`**。

---

## 二、问题分级汇总清单 (`P0`–`P3`)

| 编号 | 级别 | 问题描述 | 量化实证数据 | 源码定位 |
| :--- | :---: | :--- | :--- | :--- |
| **F-01** | **P0** | **R28 准仙帝 `A_开荒` 首击必死且普攻不破防** | 12/12 组全判 `RETREAT @ 0.60s`；`theoryDeathSec = 0.123s–0.225s`；普攻 `NORMAL_CLAMPED = 1`；全靠一把武器撑起 `99.99%` HP/DEF | [`endgameBossData.ts#L251-L263`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L251-L263)、[`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L196-L276) |
| **F-02** | **P0** | **祭道域 (`end_jidao_1..10`) 较 R29 `end_xiandi` 强度暴跌 `4,652×`** | `end_jidao_10 = 6.75e28 HP` vs `end_xiandi_10 = 3.14e32 HP`；祭道 18 组实战理论 TTK `7.17e-12s–1.93e-8s`，Boss 攻击玩家全 1 伤害 | [`globalBalanceData.ts#L201-L204`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L196-L276)、[`endgameBossData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L596-L773) |
| **F-03** | **P0** | **守门 Boss `beyond_dao_9/10` 反超终极首领 `三世铜棺之主` 208 倍防御** | `beyond_dao_10` (`8.20e38 DEF / 1.25e39 ATK / 1.35e40 HP`) vs `铜棺之主` (`3.95e36 DEF / 8.57e36 ATK / 3.14e39 HP`)；`铜棺之主` 打不穿 `BEYOND A` 开荒防御 | [`endgameBossData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L596-L1168) |
| **F-04** | **P1** | **《超脱源海》三件套原生 ATK 比《三世铜棺》高 `6,478 倍`** | 穿三件套后装 `三世铜棺` 仅涨 **`+0.011% ATK / +0.000% HP&DEF`**；裸穿 `三世铜棺` 反而在 `0.60s` 被 Boss 拍死 | [`endgameBossData.ts#L306-L450`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L306-L450) |
| **F-05** | **P1** | **0.35s 时间地板与 `32.24×` 无 CD 首击爆发掩盖大量机制失真** | 114/126 组在 `t = 0.35s`（0 Boss 击）秒杀；遮蔽 R29 A 险死（首击吃 `87%` HP）与 BEYOND A/B 对 `beyond_dao_10` 普攻归 1 的现象 | [`combatSystem.ts#L460-L795`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L460-L795) |
| **F-06** | **P1** | **衍生上限全满且 `hitRate` 溢至 36,678%；未来 `+40×` 空间为负** | `critRate(95%) / speed(3.2) / armorPen(65%) / dmgRed(55%) / baseAttr(1e8)` R28 起即废；`BEYOND C` 已溢出 `5,660×`，叠 `+40×` 后达 **`226,000×`** | [`statsSystem.ts#L99-L587`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts#L99-L587) |
| **F-07** | **P2** | **R28 仙帝神兵《大罗剑胎》被《永劫镇帝戟》压废 `5,882 倍`** | 均需战胜仙帝才有用武之地，`永劫镇帝戟` (`2.60e26`) 却远超 `0.1% noPity` `大罗剑胎` (`4.42e22`) | [`endgameBossData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L251-L450) |
| **F-08** | **P2** | **材料掉率受 `50×` 压缩后 `超脱原初之火` 约需 10h 等刷新** | 无 `noPity` 受 6 杀保底保护，但 `end_jidao` 60m CD 凑 30 份需约 10 轮；工坊随机升品 `primordial (5.2×)` 进一步抬高防具权重 | [`pityAndSupplySystem.ts#L79-L98`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/pityAndSupplySystem.ts#L79-L98)、[`skills.ts#L1498-L1547`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/skills.ts#L1498-L1547) |
| **F-09** | **P2** | **历史审计工具 `globalBalanceAuditSystem` 越界装配 R29→祭道之上** | [`buildBenchmarkPlayerStateForRealm(29)`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/globalBalanceAuditSystem.ts#L257-L384) 把 R29 快照误穿 `eq_beyond_origin_*` 至 `4.76e40 HP`（实为 `2.99e29`），且未纳入称号/神通 | [`globalBalanceAuditSystem.ts#L198-L212`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/globalBalanceAuditSystem.ts#L198-L212) |
| **F-10** | **P2** | **三流派后期永久劣化为 `blade > sword > five_elements`** | `five_elements` 实算 DPS 仅 `blade` `59%–68%`（固定剑气/元素失效 + 战斗暴击 `0.90 < 0.95` + 缺斩杀） | [`combatSystem.ts#L493-L750`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L493-L750) |
| **F-11** | **P3** | **`enhanceLevel` 死钩子 & V11 离线 `0 HP` 自动吃药技术债 & 命名偏差** | (a) 全库无玩家强化功能，`enhanceLevel` 恒为 0；(b) [`bossPhaseEngine.ts#L349, L418`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/bossPhaseEngine.ts#L349-L418) 受 Stage 17 `Test 215` 锁定；(c) `beyond_origin` 实名“超脱源海/因果” | [`statsSystem.ts#L151-L165`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts#L151-L165)、[`bossPhaseEngine.ts#L349-L418`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/bossPhaseEngine.ts#L349-L418) |

---

## 三、跨问题耦合依赖关系（为何禁止“头痛医头”）

| 上游锚点 | 直接耦合影响 | 若单独修改的崩溃风险 |
| :--- | :--- | :--- |
| **`applyModGlobalMonsterCalibration` 只校 R28/R29** (`F-02`) | 把 `end_xiandi_10` 拉高到 `3.14e32` 后，策划被迫用极大跨度武器与天赋配合它，导致离开校准区的 `end_jidao_1..10` 被抛下 4 个数量级 | 只给 `end_jidao` 补血而不对齐 R29 毕业与 祭道 过渡，会导致祭道 A/B 出现第二处 R28 式全灭 |
| **防具跨阶沙漠 (`F-01`, `F-04`)** | R00–R27 缺少鞋子/护肩/双戒梯队，迫使策划把全部生存/攻血塞进后七件成品（尤其 `eq_beyond_origin_*` 三件套） | 只粗暴砍低 `超脱源海三件套` 而不重算 `铜棺之主` 门槛与中段护具，玩家将连 `beyond_dao_10` 也打不穿 (`NORMAL_CLAMPED`) |
| **天赋 `328×` × 暴伤 `738×` × 首刀技能 `32.24×` (`F-05`, `F-06`)** | 单刀系数膨胀上千万倍，但又被 `0.35s` 攻击间隔抹平为全员 `0.35s` 结束 | 若直接把 Boss 血量硬乘 `5,000×` 来填未来 `40×` 预算，开荒期还没拿到技能/外挂系统的玩家将被反手秒杀 |
| **衍生品级硬上限全面堵死 (`F-06`)** | 暴击率/破甲/攻速/减伤在 R28 即全部达顶 | 后续任何新装备与新天赋只能继续拼“堆 `ATK / critDmg` 指数”，否则新属性全是 0 收益 |

---

## 四、审计证据可信度分级声明

1. **源码读数与自动化仿真直接实测验证**：
   - `STAGE18_3B_PLAYER_GROWTH_AUDIT.md` 全部 36 套构筑的面板层级拆解与硬上限触顶比值（直调真实 [`computeDerivedStats`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts#L99-L587)）；
   - `STAGE18_3B_TTK_MATRIX.csv` 全部 126 组战斗（直调在线 `tickCombat` 核心步进与 Stage 18.3-A 离线主步进，确认 126/126 胜负结果一致，并比对 [`bossPhaseEngine.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/bossPhaseEngine.ts#L349-L418)）；
   - `STAGE18_3B_BOSS_DIFFICULTY_AUDIT.md` 全部 52 尊终局首领经 [`applyModGlobalMonsterCalibration`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L196-L276) 运行时覆写后的最终战斗属性；
   - `STAGE18_3B_EQUIPMENT_PROGRESSION_AUDIT.md` 5 种 BEYOND 配装对 `beyond_dao_1/10` 与 `三世铜棺之主` 的实战结果对比；
   - `npm test` 基线测试验证（保持全部已有测试用例未经改动全绿通过）。
2. **基于代码确定性公式的精密推算验证**：
   - [`pityAndSupplySystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/pityAndSupplySystem.ts#L79-L98) 的 `50×` 稀释与 `6` 杀保底期望回合（`60m / 360m` 冷却折算时长）；
   - `B0-6` 中 `+2× / +4× / +10× / +40×` 未来外挂乘数对首刀溢出倍数的严格线性放大结果。
3. **未包含及客观受限项（如实声明）**：
   - 未通过真实挂机等待 `6–10 小时` 实机浏览器计时来复现 `360 分钟` Boss 刷新冷却及采矿挂机；
   - 因源码全库确实无玩家强化升级界面或入口，`enhanceLevel > 0` 的养成路径无法做实机验证（仅确认了乘法钩子存在）。

---

## 五、Stage 18.3-B-1 正式数值重构推荐路线图（待人工审定后执行）

1. **第一步（定基准主轴与Boss梯队）**：统一将 `end_jidao_1..10` → `beyond_dao_1..10` → `special_boss_copper_coffin_lord` 纳入连续单调校准曲线（彻底抹除 `end_jidao` `4,652×` 凹陷及 `beyond_dao_10` > `铜棺之主` 的 `208×` 倒挂）。
2. **第二步（修复装备权责与武器主体地位）**：收回 `超脱源海三件套` 上的畸形主攻权重，使其回归“高血防 + 副词条支撑防具”；同时大幅抬升 `大罗剑胎`（R28 仙帝档）与 `三世铜棺`（祭道之上唯一真主武）的主属性统治力，确保拿了终极掉落能带来数倍级质变而非 `+0.011%`。
3. **第三步（打通 R28 开荒生存与中段防具拼图）**：在 R28 入门门槛前补齐可稳定获取的护甲/鞋/披风/饰品减伤曲线（或同步回调 `end_quasidi` 初期单发攻击与破甲压力），让 `R28 A_开荒` 在常规构筑下具有稳定的 `5s–15s` 可战斗空间，无需靠先手赌秒。
4. **第四步（重整衍生上限、拆解首击遮蔽并封存未来预算）**：收束开局技能无 CD + 暴伤/天赋核爆倍率，将 R29–BEYOND 的开荒/毕业/极限与 `future +40×` 映射到 `25s–45s → 4s–8s → 0.5s–2s` 清晰梯队；同时修订 `globalBalanceAuditSystem.ts` 的 `getItemEffectiveMinRealm` 以尊重 Boss/地图前置解锁门槛，确保自动化审计口径永不失真。
