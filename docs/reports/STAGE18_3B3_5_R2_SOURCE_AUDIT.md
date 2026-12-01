# Stage 18.3-B-3-5-R2｜R29突破条件全仓源码审计报告

- 基线分支：`test/stage18-3b1-v2-real-progression`
- R1.1 起始提交：`930c6bb881a038ff40b1716919d05ae111f6350c`
- 冻结主干：`origin/main = 43960a33fd0d981082d1d0d5ad960439d499cccc`

---

## 1. 源码全仓检索与定位表

对全仓 `src/` 检索 `99999`、`99,999`、`10.00万`、`requiredBossCategoryKills`、`bossCategoryKills` 与 `ascend_immortal_emperor` 后，完整审计表如下：

| 文件 | 位置 | 原始门槛 / 逻辑 | 是否属于 R29 首领击杀门槛 | 是否需要修改 | 原因 |
|---|---|---:|---|---|---|
| [`src/game/data/realms.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/realms.ts#L823-L827) | `REALMS[29].breakthroughReq.requiredBossCategoryKills` | `xianzun: 99999`, `xianwang: 99999`, `quasidi: 99999` | **是** | **是（99,999 → 999）** | 唯一权威生产配置定义处 |
| [`src/game/systems/realmSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/realmSystem.ts#L379-L395) | `checkBreakthroughRequirements()` | 动态遍历 `req.requiredBossCategoryKills` 并调用 `formatCompactCn` | 否（只读消费者） | **否** | 自动跟随 `REALMS[29]`，无需硬编码或重复修改 |
| [`src/game/systems/realmSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/realmSystem.ts#L434-L519) | `attemptRealmBreakthrough()` | 调用 `checkBreakthroughRequirements(state)` | 否（统一突破入口） | **否** | 自动遵循 `REALMS[29]` 新阈值 |
| [`src/components/CultivationView.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/CultivationView.tsx#L51-L160) | 境界突破清单渲染 (`check.checks.map`) | 渲染 `c.label` 与 `c.detail`（`${cur} / ${reqCnt}`） | 否（UI 动态展示） | **否** | 由 `checkBreakthroughRequirements` 驱动，自动展示 `999` |
| [`src/App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L704) | `handleAttemptBreakthrough` | 调用 `attemptRealmBreakthrough(next)` | 否 | **否** | 统一调用正式突破入口 |
| [`src/game/systems/combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L856-L869) | `handleMonsterDefeated()` | 若存在 `monster.bossCategory`，对应计数 `+1` | 否（在线写入入口） | **否** | 击杀统计与 `effRespawnSec` 保持原规则 |
| [`src/game/systems/offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L833-L846) | `calculateAndApplyOfflineProgress()` | 若存在 `monster.bossCategory`，对应计数 `+kills` | 否（离线写入入口） | **否** | 与在线使用同一累计规则并尊重 `effRespawnSec >= 60` 单杀上限 |
| [`src/game/systems/saveSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L182-L189) | `createInitialGameState()` | 初始化 `bossCategoryKills` 六项为 `0` | 否 | **否** | 新档初始化正确 |
| [`src/game/systems/saveSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L607-L610) | 旧档迁移归一化 | `{ ...fallback.bossCategoryKills, ...(data.bossCategoryKills ?? {}) }` | 否 | **否** | 完整保留已有计数，不对 `>999` 历史数值截断 |
| [`src/game/data/skills.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/skills.ts#L1105-L1107) | `refine_immortal_emperor_pill` | 3 项炼丹材料数量 `99999` | **否（仙帝丹配方材料）** | **严禁修改** | 任务书第 4.2 节明令禁止修改 R29 所需材料/配方 |
| [`src/game/data/talentsData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/talentsData.ts#L809) | `tal_base_uex_primordial_origin` | `requiredBossCategoryKills: { quasidi: 100 }` | **否（UEX 天赋门禁）** | **严禁修改** | 非 R29 境界直属门槛且不可改动天赋条件 |
| [`src/game/engine.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/engine.test.ts#L2917-L2920) | Stage 7 R29 测试夹具 | 预置 `99999` 测试仙帝丹与破境 | 否（历史测试夹具） | **否（无需弱化）** | `99999 >= 999` 依然通过原断言 |
| [`src/game/stage18_3b3_5_r1_real_progression.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_real_progression.test.ts#L1149-L1185) | R1 探针与历史派生测试 | `r29ProbeState` 仅 `10` 杀（`< 999` 仍阻断） | 否（历史 R1 测试） | **否（禁止修改）** | 原 `10 < 999` 阻塞断言仍成立；注意运行后需还原被重写的 R1 CSV |

---

## 2. 审计任务第 3 节 7 项核心确认

1. **三个 `99,999` 定义位置**：全部集中于 [`src/game/data/realms.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/realms.ts#L823-L827) `REALMS[29].breakthroughReq.requiredBossCategoryKills`。
2. **是否存在多个副本或硬编码**：生产代码中**不存在**第二个副本或硬编码 `99,999` 首领击杀门槛。
3. **UI 显示**：[`CultivationView.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/CultivationView.tsx#L144-L159) 直接读取 `checkBreakthroughRequirements(state)` 返回的 `detail`（`${formatCompactCn(cur)} / ${formatCompactCn(reqCnt)}`），UI 与判定天然一致。
4. **文本/成就引用**：任务与成就未硬编码 `99,999` 首领分类击杀数；`skills.ts` 中的 `99999` 属炼丹材料消耗量，不得修改。
5. **历史测试夹具依赖**：[`engine.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/engine.test.ts#L2917-L2920) 设置 `99999`（仍 `>= 999`）；R1/R1.1 历史测试中未满足时为 `10` 杀（`< 999` 仍阻断），全部保持原样通过。
6. **其他境界引用检查**：`REALMS[0..28]` 中**没有任何境界**定义 `requiredBossCategoryKills`。
7. **击杀累计统一性**：`xianzun`、`xianwang`、`quasidi` 三类击杀均通过 [`combatSystem.ts:handleMonsterDefeated`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L856-L869)（在线）与 [`offlineSystem.ts:calculateAndApplyOfflineProgress`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L833-L846)（离线）统一写入 `state.bossCategoryKills`。
