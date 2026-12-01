# Stage 18.3-B-3-5-R1｜只读源码复核与证据分层审计报告

- 基线分支：`test/stage18-3b1-v2-real-progression`
- R1 起始基线：`52455837519902f66c8fec7a7190254f3ecc9d35`（Stage 18.3-B-3-5）
- 冻结主干：`origin/main = 43960a33fd0d981082d1d0d5ad960439d499cccc`
- 审计性质：**纯只读复核，生产代码零修改、冻结数值零修改、历史 B-3-1..B-3-5 产物零覆盖**

---

## 1. 原 B-3-5 测试直接状态注入逐项审计（Section 4.1）

对 [stage18_3b3_5_final_acceptance.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_final_acceptance.test.ts) 全文检索直接状态赋值与公式直调，分级结果如下：

| 测试段与行号 | 实际注入 / 直写字段 | 分类 | 真实性与证据效力说明 |
|---|---|---|---|
| `makeCleanR29CombatState` (L307-317) | `s.level`, `s.xp=0`, `s.defeatedBosses=Object.keys(MONSTERS)`, `s.pets.owned`, `setPetXpBigInt` | **C/D** | 合成受控战前基准容器，用于隔离单/双端结算、模型及性能测试，非成长路径 |
| `B35-PHASE2` (L434-564) | 直接写入 `pets.owned[...]` 并直调 `grantActivePetXpFromKill` / `setPetXpBigInt` / `normalizePetsState` | **D** | 独立 BigInt 守恒、多宠追赶与异常拦截单元测试，数学有效但不能作真实击杀替代证据 |
| `B35-PHASE4` (L816-841) | 直接写入 `pet.level`, `pet.stageTier` | **D** | Model B `1..MAX_SAFE_INTEGER` 范围、锚点及 UI/衍生面板一致性合成矩阵 |
| `B35-PHASE5` 子项 5.1 (L874-891) | 无注入；调用 `runStage18_3b1_V2RealProgression`（从 `createInitialGameState` Lv.1 全正式入口推进至 P2 R28） | **A/B** | 真实推进 `R00 → P0(R27) → P1 → P2(R28)`，但历史 Runner 未在 R23–R27 启用出战宠物，且止步 Q10 未探 R29 |
| `B35-PHASE5` **72 组矩阵** (L1016-1116) | 虽经 `buildBenchmarkPlayerStateForRealm` 过滤装备，但随后直接覆盖 `st.level`、`st.baseAttributes`、`st.sect`、`unlockedTitles`、`tenFiends.kunpeng`、`codex.monsters`、`defeatedBosses = Object.keys(MONSTERS)`，且用 `grantActivePetXpFromKill` 代替 `tickCombat` 击杀 | **C (`SYNTHETIC_PRESEEDED_BENCHMARK`)** | **不得继续统称为“72 组真实合法成长路径”**！全部 72 组必须降格重标为 `SYNTHETIC_PRESEEDED_BENCHMARK`（预置状态数值压力测试） |
| `B35-PHASE6` (L1200-1210) | 预置起跑等级/宠物等级后，由正式 `tickCombat` 与 `calculateAndApplyOfflineProgress` 双端结算比对 7 项指标 | **C/D** | 同起点双端一致性受控对照（有效验证在线/离线同构，非完整成长过程） |
| `B35-PHASE7` (L1299-1399) & `B35-PERF` (L1434-1471) | 构造各版本存档快照、损坏样本及高性能压测环境 | **D** | 存档迁移/加密/隔离与吞吐量单元测试 |

---

## 2. 正式游戏入口源码复核（Section 5 合法推进链路）

经核查下列核心业务文件，游戏已具备完整的正式玩家操作入口：

1. **人物升级与属性点分配**：
   - `grantPlayerXp`（[questSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L107)）升级时调用 `grantUnspentAttrPoints(state, levelsGained * 3)`；
   - UI `App.tsx:handleAllocateAttr`（[App.tsx](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L635-L643)）直接调用正式业务函数 **`allocateAttributePoint(state, attr, amount)`**（[realmSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/realmSystem.ts)），无手工改写 `baseAttributes` 需求。
2. **宗门**：[`joinSect`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L1058) + [`doSectContributionTask`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L1077)。
3. **称号**：商店兑换、任务/探索解锁 + [`syncUnlockedTitles`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/titlesSystem.ts#L47) + [`equipTitle`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/titlesSystem.ts#L69)。
4. **鲲鹏十凶**：[`advanceKunpengStage`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/tenFiendsSystem.ts#L289)（1→2→3→4 阶），5 阶受 [`checkKunpengNextStage`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/tenFiendsSystem.ts#L214) 原著封印严格锁定。
5. **宠物获取与出战**：[`checkAndGrantPets`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L219)（`bamboo_forest >= 15` 获灵犬、`mine_guardian` 获猿、`crimson_demon_lord` 获火麟） + [`setActivePet`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L543)；实战经验唯一经 `startCombatActivity + tickCombat` 触发 `handleMonsterDefeated` 结算，或经 `calculateAndApplyOfflineProgress` 离线结算。
6. **锻造、采集、突破**：`startGatheringActivity` / `startCraftingActivity` / `equipInventoryItem` / `attemptRealmBreakthrough`。

---

## 3. R28 → R29 正式破境壁垒专项发现（Section 3.1 只读边界说明）

通过复核 [realms.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/realms.ts#L816-L830)、[realmSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/realmSystem.ts#L379-L395)、[combatSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L72-L86) 与 [offlineSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L323-L325)：

- **发现事实**：`REALMS[29]`（`ascend_immortal_emperor` 仙帝境）冻结门槛包含：
  `requiredBossCategoryKills: { xianzun: 99999, xianwang: 99999, quasidi: 99999 }`。
- 全仓具备这三类 `bossCategory` 标签的所有首领（`end_xianzun_1..10`, `end_xianwang_1..10`, `end_quasidi_1..10`, `special_boss_*`, `v11_*`）均带 `respawnSec >= 600`（`getEffectiveRespawnSec` 为 `1200s .. 5400s`），且 `offlineSystem.ts:325` 对 `effRespawnSec >= 60` 强制 `isSingleClearTarget = true`（单次离线仅结算 `1` 杀）。
- 因此，在**完全零注入（Zero Injection）**的正常游戏接口约束下，**累计 299,997 次限时首领击杀**需跨越超 `100,000+` 游戏小时（即使循环十席仍超过常规单测与真实人类连续挂机寿命周期）。此乃**既有冻结终局数值设定（见 [engine.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/engine.test.ts#L2916-L2924)），非 B-3 宠物系统引入的缺陷**，且按 R1 第 3.1/3.2 节原则**严格禁止修改**。
- **诚实测试策略**：
  1. 在 R1 新 Runner 中如实跑通 **零注入 `REAL_GAMEPLAY_PROGRESSION` 完整闭环**：`R00 → R23 → R24 → R25 → R26 → R27 → R28 Q1..Q10`，并实测 `R28 → R29` 在真实状态下的精确拦截项（`requiredBossCategoryKills` 真实差额）。
  2. 为验证 R29 之后 `end_xiandi_1..10` → `end_jidao_1..10` → `beyond_dao_1..10` → `special_boss_copper_coffin_lord` 的真实战斗与宠物经验发放链，基于**真实 P7（Q10 通关后）存档克隆**，仅针对上述 `bossCategoryKills` 非宠物硬壁垒作显式单点桥接并严格标定为 **`PARTIALLY_GAMEPLAY_DERIVED`**（绝不冒充零注入），随后全部通过真实 `attemptRealmBreakthrough`、`allocateAttributePoint`、`syncUnlockedMaps` 与真实 `tickCombat` 击杀推动至铜棺之主。
