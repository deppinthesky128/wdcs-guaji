# 宠物系统阶段性冻结与后续开发锚点（PET SYSTEM FUTURE DEVELOPMENT ANCHOR）

> **阶段锚点**：Stage 18.3-B-1-V2.1-R1  
> **基准分支 / 提交**：`test/stage18-3b1-v2-real-progression`（`main` 未合并，保持在 `43960a3`）  
> **文档定位**：未来继续开发、平衡或重构《武道长生录》宠物/灵兽系统的**唯一阶段性入口文档**。

---

## A. 当前系统架构

| 模块职责 | 源码路径 | 函数 / 类型符号 | 职责说明 |
|---|---|---|---|
| 宠物实例数据结构 | `src/game/types.ts` (L782–787) | `PetInstance` | `{ id: string; level: number; xp: number; stageTier: number }` |
| 宠物静态定义配置 | `src/game/data/techniques.ts` (L654–685) | `PETS` | 当前实装 3 只灵兽：`pet_bamboo_hound`（青竹灵犬）、`pet_iron_ape`（玄铁通臂猿）、`pet_flame_qilin`（赤焰幼麟），含 `baseBonuses`（`atk`, `def`, `maxHp`, `cultivationPct`, `dropRatePct`） |
| 宠物获取入口 | `src/game/systems/questSystem.ts` (L142–162) | `checkAndGrantPets(state)` | 按青竹山林累计 15 杀、击败 `mine_guardian`、击败 `crimson_demon_lord` 解锁；初始 `{ level: 1, xp: 0, stageTier: 1 }`；若尚无出战宠物或当前 `activePetId` 失效则通过 `setActivePet(state, petId)` 自动出战 |
| 宠物正式出战入口 | `src/game/systems/questSystem.ts` (L233–264) | `setActivePet(state, petId)` | 校验拥有权与 `PETS[petId]` 合法性，执行 `normalizePetsState(state)` 后再次核验 `state.pets.owned[petId]` 存在（防止异常数据造成悬空 `activePetId`），更新 `activePetId` 与图鉴 |
| 宠物经验曲线与升级入口 | `src/game/systems/questSystem.ts` (L164–169, L266–340) | `MAX_PET_LEVEL` / `xpForPetLevel` / `grantActivePetXp` | 仅对当前合法出战宠物按 `Math.max(1, Math.floor(monsterXpPerKill * 0.5)) * kills` 发放经验，执行溢出跨级与 `MAX_PET_LEVEL = 99` 封顶处理 |
| 宠物战斗属性加成 | `src/game/systems/statsSystem.ts` (L285–296) | `computeDerivedStats(state)` | 按 `petScale = 1 + (petInst.level - 1) * 0.15 + (petInst.stageTier - 1) * 0.4` 计算出战灵兽对 `atk`, `def`, `maxHp`, `cultivationMult` 的实时加成 |
| 宠物掉落加成 | `src/game/systems/combatSystem.ts` (L873–876) | `handleMonsterDefeated` | 若存在出战宠物，读取 `PETS[activePetId].baseBonuses.dropRatePct` 叠加击杀掉落率（注：当前实现未随 `level` 或 `stageTier` 放大 `dropRatePct`） |
| 在线战斗经验接入 | `src/game/systems/combatSystem.ts` (L938–940) | `handleMonsterDefeated` | 在线单杀结算 `grantPlayerXp` 后立即调用 `grantActivePetXp(state, monster.xpReward, 1)` |
| 离线战斗经验接入 | `src/game/systems/offlineSystem.ts` (L809–811) | `calculateAndApplyOfflineProgress` | 离线结算 `kills > 0` 调用 `grantPlayerXp` 后立即调用 `grantActivePetXp(state, monster.xpReward, kills)`（同时 `L993` 调用 `checkAndGrantPets`） |
| 存档清洗与兼容入口 | `src/game/systems/saveSystem.ts` (L545–547)；`src/game/systems/questSystem.ts` (L171–231) | `parsePlainSaveJson` -> `normalizePetsState(state)` | 清洗缺损/NaN/负值 `level`/`xp`/`stageTier`、执行溢余升级滚动并清理悬空 `activePetId` |
| UI 图鉴与出战交互 | `src/components/ProgressionViews.tsx` (L445–487)；`src/App.tsx` (L3442–3447) | `ProgressionViews` + `onSelectPet` | 展示 3 只灵兽 `Lv.${owned.level}` 与基础加成，点击按钮通过 `setActivePet(d, petId)` 切换携带/取消出战 |
| 相关自动化测试 | `src/game/stage18_3b1_v2_1.test.ts`；`src/game/stage18_3b1_v2_1_r1.test.ts` | `PET-01..10`、`R1-PET-ROB-01..02`、`R1-PET-03-SPLIT` | 覆盖获取、出战校验、在线/离线 1:1 经验、溢出封顶、未出战冻结、属性成长、Mod 隔离、加密/旧存档兼容与破坏性输入防护 |

---

## B. 当前已实现功能

| 状态分类 | 功能/模块 | 验证依据 |
|---|---|---|
| **已完成 · 已测试 · 已验证** | `pet_bamboo_hound`、`pet_iron_ape`、`pet_flame_qilin` 获取解锁与初始 `Lv.1 / xp=0 / stageTier=1` | `PET-01` (`stage18_3b1_v2_1.test.ts`) + `checkAndGrantPets` (`questSystem.ts`) |
| **已完成 · 已测试 · 已验证** | `setActivePet` 正式出战/收回/拒绝未拥有或异常数据 + `checkAndGrantPets` 统一接入 | `PET-05..06`, `R1-PET-ROB-01..02` (`stage18_3b1_v2_1_r1.test.ts`) + Playwright UI 点击切换 |
| **已完成 · 已测试 · 已验证** | 在线战斗与离线挂机出战灵兽经验发放（`50% monsterXpReward × kills`）及 1:1 一致性 | `PET-02..04`、`RNG_MULTI_*` (`20/20 EXACT MATCH`) |
| **已完成 · 已测试 · 已验证** | 升级溢出结算、`MAX_PET_LEVEL = 99` O(1) 防卡死封顶、未出战/收回 0 XP 隔离 | `PET-03`、`R1-PET-03-SPLIT`、`PET-05` |
| **已完成 · 已测试 · 已验证** | 灵兽等级对 `atk / def / maxHp / cultivationRate` 成长计算与收回回落 | `PET-09` (`computeDerivedStats`) |
| **已完成 · 已测试 · 已验证** | 加密存档导入导出、旧存档缺失字段清洗与异常 `activePetId` 防悬空 | `PET-10`、`R1-PET-ROB-02`、`normalizePetsState` |
| **仅有实现但无进阶玩法入口** | `PetInstance.stageTier` 字段与 `statsSystem.ts` 中的 `(stageTier - 1) * 0.4` 系数 | 源码存在字段与计算公式，但游戏中**没有任何提升 `stageTier` 的系统或交互入口**（始终保持 `stageTier = 1`） |
| **尚未实现** | UI 灵兽当前经验进度条（`xp / xpForPetLevel(level)`）、高阶宠物技能、高境界专用灵兽、多宠物协同或出战阵型 | `ProgressionViews.tsx` 目前仅展示 `Lv.${owned.level}`，未渲染 `xp` 条或独立技能 |

---

## C. 当前冻结规则（仅描述当前实现，不代表永久设计）

- **等级上限**：`MAX_PET_LEVEL = 99`（`questSystem.ts` L164）。
- **升级经验公式**：`xpForPetLevel(level) = Math.floor(120 * Math.pow(lv, 1.65) + lv * 40)`（`lv = Math.max(1, Math.min(99, Math.floor(level)))`）：
  - **单级升级经验含义**：`xpForPetLevel(level)` 表示宠物从当前整数等级 `level` 升至 `level + 1` 所需经验（例如 `Lv.1 -> Lv.2` 需 `160` XP；`Lv.98 -> Lv.99` 需 `235,501` XP；`xpForPetLevel(99) = 239,453` 仅为 `level=99` 时的函数取值，因已达封顶上限 `MAX_PET_LEVEL = 99` 而不再参与实际升级消耗）。
  - **Lv.1 → Lv.99 累计升级经验**：$\sum_{lv=1}^{98} \text{xpForPetLevel}(lv) = \mathbf{8,874,257}$ XP（按 `grantActivePetXp()` 与 `normalizePetsState()` 实码循环累加并实测核验：投入 `8,874,256` 停留 `Lv.98 / xp=235,500`，再投入 `+1` 精确达 `Lv.99 / xp=0`）。
  - **Lv.99 封顶后 XP 处理方式**：触发 `level >= MAX_PET_LEVEL` 后强制 `pet.level = 99`、`pet.xp = 0`（溢余清零且 `grantActivePetXp` 提前返回 `xpGained: 0`）。
  - **代码来源与核验日期**：`src/game/systems/questSystem.ts`（`MAX_PET_LEVEL` L164、`xpForPetLevel` L166–169、`normalizePetsState` L202–214、`grantActivePetXp` L306–326）；核验日期：**2026-12-01（UTC）/ 2026-11-30（PST）**。
- **经验来源与比例**：仅来自**战斗击杀**（在线单杀 + 离线挂机结算），比例固定为 `perKillXp = Math.max(1, Math.floor(monsterXpPerKill * 0.5))`；采矿、炼丹、锻造、打坐、任务奖励不提供宠物经验。
- **出战条件**：仅当 `state.pets.activePetId` 指向 `state.pets.owned` 中实际存在的合法 `PETS` 条目时获得经验与属性/掉率加成；同时最多出战 1 只。
- **属性成长公式**：`petScale = 1 + (petInst.level - 1) * 0.15 + (petInst.stageTier - 1) * 0.4`，线性放大 `atk / def / maxHp / cultivationPct`；`dropRatePct` 取 `baseBonuses.dropRatePct` 固定值。
- **存档结构**：`GameState.pets: { activePetId: string | null; owned: Record<string, PetInstance> }`，由 `normalizePetsState` 在读档与切换出战时严格校验 `owned` 键名与内部 `id` 一致性、`PETS[key]` 合法性、数值规范化及 `activePetId` 合法性清洗。

---

## D. 待开发议题清单

| # | 待开发议题 | 当前状态 | 是否已验证 | 影响范围 | 未来需要作出的策划决策 | 后续允许改生产代码？ |
|---|---|---|---|---|---|---|
| 1 | 宠物经验曲线与玩家境界的匹配关系 | 沿用冻结曲线 `120 * lv^1.65 + 40 * lv` | 已验证行为正确；平衡未调优 | `questSystem.ts`、`statsSystem.ts` | 确定各境界（凡俗 / 仙道早期 / 仙王 / 准仙帝）对应的理想升级节奏 | **是**（需独立策划批准） |
| 2 | 高境界 Boss 经验奖励导致宠物快速封顶 | 高阶怪物 `xpReward` 达 `1e8–1e22`，出战宠物极快直达 `Lv.99` | 已在 `PET-03` 及 `Q1–Q10` 复测确认 | `questSystem.ts` (`grantActivePetXp`) | 决定是否引入基于宠物自身等级/怪物等级差的衰减系数、境界压制或分阶经验池 | **是**（需独立策划批准） |
| 3 | `Lv.99` 之后是否应存在长期成长空间 | 达到 `Lv.99` 后 `xp` 归零冻结 | 已测试封顶无报错 | `questSystem.ts`、`types.ts`、`statsSystem.ts` | 决定是否在满级后开启飞升/转生/资质觉醒或保持 `Lv.99` 封顶 | **是**（需独立策划批准） |
| 4 | `stageTier`（进阶阶段）与宠物等级的长期关系 | 字段与 0.4x 系数存在，无实际进阶系统 | 仅静态公式存在，无玩法测试 | `types.ts`、`questSystem.ts`、UI/工坊 | 设计进阶条件（材料/等级门槛/境界要求）、进阶上限及属性膨胀控制 | **是**（需独立策划批准） |
| 5 | 不同品质宠物的成长差异 | `uncommon / rare / epic` 仅底数 `baseBonuses` 不同，成长倍率均同为 `0.15/级` | 已验证底数差异 | `techniques.ts` (`PETS`)、`statsSystem.ts` | 决定高品质灵兽是否应拥有更高成长系数或更高等级/进阶上限 | **是**（需独立策划批准） |
| 6 | 宠物技能和战斗定位 | 无主动/被动战斗技能，仅提供静态面板与掉率 | 未实现 | `combatSystem.ts`、`offlineSystem.ts` | 明确宠物是否参与独立回合/协同攻击、辅助回血、破防或保留纯光环定位 | **是**（需独立策划批准） |
| 7 | 多宠物培养与出战策略 | 仅支持单主宠出战，后备宠物 0 经验 | 已测试后备 0 XP | `types.ts`、`questSystem.ts`、UI | 决定是否开放主宠+助战位、图鉴收集全局羁绊或共享经验机制 | **是**（需独立策划批准） |
| 8 | 在线、离线成长体验的一致性 | 单杀口径 1:1 严格一致，但长期多杀按结算一次跳级 | 已验证单杀 20/20 一致 | `combatSystem.ts`、`offlineSystem.ts` | 确定离线报告 `OfflineReport` 是否展示宠物升级明细与获得经验总量 | **是**（需独立策划批准） |
| 9 | 宠物经验显示、升级提示和成长反馈 | 日志已有突破通知；UI 卡片仅显示 `Lv.X`，无经验条/进阶标签 | UI 等级渲染已在 Chrome E2E 验证；经验条未实现 | `ProgressionViews.tsx`、`OfflineSummaryModal` | 设计灵兽面板 XP 进度条、属性实时预览及离线结算弹窗宠物条目 | **是**（需独立策划批准） |

---

## E. 后续开发接口（本阶段不得提前实现）

未来进入独立宠物系统专题时，建议按以下清晰接口边界演进：

1. **宠物经验规则配置（`PET_XP_CURVE_CONFIG`）**：按品质/阶位配置 `xpForPetLevel(level, rarity, stageTier)`、跨境界经验衰减或软上限。
2. **宠物等级成长配置（`PET_LEVEL_SCALING_CONFIG`）**：解耦攻击/防御/气血/修炼倍率/掉率随 `level` 的各自增长权重（替换单一 `0.15` 常数）。
3. **宠物阶段成长配置（`PET_STAGE_TIER_SPECS` + `advancePetStageTier(state, petId)`）**：定义 `stageTier` 突破门槛、消耗灵材、解锁词条与上限扩展。
4. **宠物属性成长配置（`computePetContribution(petInst, petDef)`）**：由 `statsSystem.ts` 与 `combatSystem.ts` 统一调用，避免散落计算。
5. **宠物技能配置（`PetSkillDefinition` + `resolvePetCombatTriggers`）**：独立接入在线 `tickCombat` 与离线离散模拟，保持双端口径同源。
6. **宠物培养系统（`petTrainingSystem.ts`）**：统一托管喂养、洗髓、羁绊共鸣与协助槽位逻辑。
7. **宠物成长审计工具（`auditPetProgression`）**：在各境界基准构筑下自动评估宠物对战力比重，防止后期属性失衡或一刀突破门槛异常。

---

## F. 冻结声明

> Stage 18.3-B-1-V2.1-R1 不负责完成宠物系统的最终数值平衡。本阶段保留当前已实现的宠物经验与升级机制，完成必要的状态入口健壮性检查，并建立后续开发锚点。未来宠物成长数值、等级上限、阶段成长及技能体系的任何调整，必须经过独立策划、模拟、测试与用户验收，不得自动纳入本阶段。

---

## G. R1.1 修订记录

- **修订日期**：2026-12-01（UTC）/ 2026-11-30（PST）
- **修订内容**：
  1. 原 C 节误将 `Lv.1 -> Lv.99` 累计经验粗估写为 `约 7.63e6 XP`，现经脚本与 `grantActivePetXp()` 实测核算修正为精确值 **`8,874,257` XP**（单级 `Lv.98 -> Lv.99` 为 `235,501` XP；`xpForPetLevel(99) = 239,453` 仅公式估值但不消耗）。
  2. 补充 `normalizePetsState` 键名与内部 `id` 严格一致性清洗规则描述（R1.1 已加固：凡 `rawPet.id !== key` 或非合法 `PETS` ID 的异常条目直接剔除，不通过改写 `id` 掩盖冲突）。
