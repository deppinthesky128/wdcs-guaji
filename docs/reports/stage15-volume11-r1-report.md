# 《武道长生录》第十一卷 V11-R1 核心正确性与安全修复交付报告

- **Mod 包**：`perfect_zhetian`（版本 `11.0.0`，Save Schema `9`）
- **阶段定位**：V11-R1 核心正确性与安全修复（仅修复审计确认的技术底座缺陷与测试覆盖，不调整装备数值平衡、不扩展地图/NPC/任务/古史内容、不改动境界或全局战斗公式）
- **交付状态**：**PASS**（已完成全部核心修复、回归测试与构建验证，停止开发并等待项目负责人验收，未启动 V11-R2）

---

## 一、修复的问题

根据《第十一卷 V11 完整性与工程真实性只读审计报告》，本阶段完整修复以下三类已确认的核心工程缺陷，并顺带消除两处关联边界隐患：

1. **修复一：Test 211 采集 ID 错误假阳性 & 侵蚀临界撤退截断与浮点边界**
   - 原 `src/game/engine.test.ts:10219` 使用未注册 ID `gather_v11_jade_ash`（实际注册为 `gather_v11_pure_jade_ash`），导致 `startGatheringActivity` 静默失败并回落至 `idle` 离线结算分支，未真正覆盖离线采集收益截断。
   - 同步修复 `settleV11CorruptionExposure` 中 IEEE-754 浮点精度边界缺陷（如 `79.99 + 1.0s × 0.01/s` 因 `80 - 79.99 = 0.010000000000005116 > 0.01` 导致达到 80 却未触发撤退），以及离线常规战斗中“早期气血耗尽败退”误按完整离线时长叠加侵蚀的边界冲突。
2. **修复二：`stopActivity` 主动停止 Boss 战斗残留 `bossPhaseState`**
   - 原 `src/game/systems/engine.ts` 的 `stopActivity` 仅清空 `activeMonsterId`，未清理 `state.combat.bossPhaseState` 及 Boss 阶段运行时状态，且从 Boss 战直接切换至采集/炼制/打坐时亦可能残留阶段状态。
3. **修复三：V11 地图气血耗尽败退误返 `novice_village`（青溪新手村）**
   - 原 `combatSystem.ts`（首领技能致死路径与普攻致死路径）及 `offlineSystem.ts`（离线多阶段首领败退路径与离线常规战败退路径）均硬编码返回 `novice_village`，导致 V11 玩家气血耗尽被送回青溪新手村，与 V11 安全枢纽 `v11_above_sanctuary_anchor` 不一致。

---

## 二、修改的文件

本次仅修改 4 个核心系统文件与 1 个测试文件，新增本交付报告，未修改任何 V1–V10 地图/境界/战斗倍率/装备品质倍率/掉落保底/V11 Boss 基础数值/Schema 9/WDCS1 加密逻辑：

| 文件路径 | 改动位置 | 改动说明 |
| :--- | :--- | :--- |
| `src/game/systems/v11CorruptionSystem.ts` | `155–171`、`265–298` | `triggerV11CriticalSafeRetreat` 增加已注册安全枢纽可用性校验与回退保护；`settleV11CorruptionExposure` 修复 exact-80 浮点精度边界（`safeElapsed + 1e-9 >= timeToRetreat`）并防止非撤退分支四舍五入落到 `80`。 |
| `src/game/systems/engine.ts` | `29–46`、`60–175` | 新增 `isActiveBossCombat` 与 `clearBossCombatPhaseResidue`；在 `stopActivity` 及跨活动切换入口（采集/制作/打坐/仙道专修）精确清理 Boss 阶段状态，且停止普通战斗时不破坏 `sessionKills`/`sessionXp`/`sessionCopper`/`skillCooldowns`/`lastDamageText` 等无关战斗数据。 |
| `src/game/systems/combatSystem.ts` | `102–156`、`260–266`、`392–409`、`751–768` | 新增并导出统一落点解析函数 `resolveCombatDefeatRetreatTarget`；在线首领技能致死路径与普攻致死路径统一调用该函数；目标进入冷却停机路径同步清空 `bossPhaseState`。 |
| `src/game/systems/offlineSystem.ts` | `156–173`、`320–346`、`423–449`、`599–625` | 离线采集与常规战截断时间增加 `1e-9` 浮点保护；离线常规战早期气血耗尽败退按实际存活战斗时长计算侵蚀（避免与侵蚀撤退冲突）；离线多阶段 Boss 与常规战败退统一调用 `resolveCombatDefeatRetreatTarget`；目标锁定回退路径同步清空 `bossPhaseState`。 |
| `src/game/engine.test.ts` | `35–65`、`10216–10279`、`10514–10925` | 修复 Test 211 假阳性并补全断言；新增 V11-R1 专项回归测试 Test 215、Test 216、Test 217。 |
| `docs/reports/stage15-volume11-r1-report.md` | 全文 | 本阶段交付验收报告。 |

---

## 三、每项修复的实现方式

### 1. Test 211 假阳性与侵蚀临界撤退截断
- **测试修正**：将 `gather_v11_jade_ash` 更正为已注册的 `gather_v11_pure_jade_ash`，在离线结算前强断言 `startGatheringActivity(...).ok === true`、`state.activity.type === 'gathering'` 与 `actionId === 'gather_v11_pure_jade_ash'`；结算后强断言 `activitySummary` 走真实采集路径、`cultivationGained === 0`、完成次数严格等于 `Math.floor(600 / effDur)`（严格小于 3600s 未截断产出），且零丢失装备、材料、永久属性与境界数据。
- **浮点与冲突防护**：
  - `settleV11CorruptionExposure` 将触发判定更新为 `safeElapsed + 1e-9 >= timeToRetreat`，未达 80 时上限钳制在 `79.9999`，确保“刚好达到 80”必撤退、“未达 80”绝不提前撤退或静默停留在 80。
  - `offlineSystem.ts` 在离线采集与常规战使用 `Math.floor(timeToRetreat + 1e-9)` 精确对齐 `t_retreat`；并在常规战已因气血耗尽败退时将侵蚀结算时长限制在实际战斗存活时长 `actualExposureSec`，避免气血败退与侵蚀临界撤退互相覆盖。

### 2. Boss 阶段状态残留清理
- 在 `src/game/systems/engine.ts` 中新增 `isActiveBossCombat(state)`，明确区分 Boss 战斗（含 `bossPhaseState` 存在、`activity.targetTier === 'boss'` 或目标为 Boss/多阶段怪物）与普通战斗。
- `stopActivity(state)` 在退出 Boss 战斗时彻底清空 `bossPhaseState`（一并清除阶段索引、护盾、无敌计时器、阶段技能冷却与横幅文本）及 `monsterHp`/`monsterMaxHp`/`respawnTimer`；退出普通战斗时仅置 `idle` 与 `activeMonsterId = null`，完整保留 `sessionKills`、`sessionXp`、`sessionCopper`、`skillCooldowns`、`lastDamageText` 等非 Boss 战斗状态。
- 同步在 `startGatheringActivity`、`startCraftingActivity`、`startCultivatingActivity`、`startImmortalBranchTraining` 切换离开战斗时清理 `bossPhaseState`，保持切图（`stopActivityIfLeavingCombatMap`）、读档（`parseSaveJson`）与离线恢复规则一致，不改动 Boss 胜利结算逻辑。

### 3. 统一战败安全撤退落点规则
- 在 `src/game/systems/combatSystem.ts` 导出统一纯函数 `resolveCombatDefeatRetreatTarget(state, sourceMapId?, mapRegistry = MAPS)`：
  1. 仅当 Mod `perfect_zhetian` 启用、来源地图属于 `regionGroup === 'above_heavens'`（覆盖全部 10 张 V11 主图与 1 张隐藏图 `v11_gap_beginningless`），且 `MAPS['v11_above_sanctuary_anchor']` 真实存在并标记为 `v11SafeHub: true` 时，返回 `{ mapId: 'v11_above_sanctuary_anchor', mapName: '上苍·白玉锚界台', isV11SafeHub: true }`。
  2. V1–V10 与原版地图严格沿用既有 `novice_village`（青溪新手村）撤退规则，绝不向其他卷章扩散。
  3. 当 V11 安全枢纽不可用时，按 `novice_village -> mapRegistry 首个安全图` 回退，保证绝不写入未注册的无效地图 ID。
- 在线首领技能致死（`combatSystem.ts:393`）、在线普攻致死（`combatSystem.ts:752`）、离线多阶段 Boss 败退（`offlineSystem.ts:328`）与离线战斗统一落点（`offlineSystem.ts:604`）全部收敛至该函数，保证在线与离线、侵蚀撤退与气血败退落点完全一致且互不冲突。

---

## 四、新增测试

修复前测试总数：**214 项**（其中原 1–207 项为基线与阶段 16 测试，208–214 项为 V11 初版测试，Test 211 存在假阳性）。
修复后测试总数：**217 项**（保留全部原有 207 项及 208–214 项，修复 Test 211 并新增 3 项综合回归测试覆盖 19+ 细分子场景）。

| 测试编号与名称 | 验证目标 |
| :--- | :--- |
| **Stage 17 Test 211（已修复）**<br>`Unified Online & Offline v11Corruption Engine (Formula, 50% Cap, Safe Retreat at 80->68, Clock Rollback & 3 Purifications)` | 修正 `gather_v11_pure_jade_ash`，真实验证 `activity.type === 'gathering'` 路径、精确 `t_retreat = 600s` 截断收益（严格小于 3600s）、返航 `v11_above_sanctuary_anchor`、侵蚀保留 `68` 以及零装备/材料/属性/境界损失。 |
| **Stage 17 V11-R1 Test 215（新增）**<br>`Online & Offline V11 Corruption Critical Retreat Truncation & Exact-80 Boundary Coverage` | 全覆盖 6 类侵蚀临界场景：① 离线采集侵蚀临界截断；② 离线常规战斗侵蚀临界截断（对比 600s 截断击杀 vs 3600s 全时长击杀）；③ 离线多阶段 Boss 战触发侵蚀临界撤退；④ 在线 `tickGame` 达 80 触发安全撤退；⑤ 在线与离线未达 80（<80）不提前撤退；⑥ 刚好达到 80 边界（含离线精确 600s 与在线 `79.99 + 1.0s` IEEE-754 浮点边界）。 |
| **Stage 17 V11-R1 Test 216（新增）**<br>`Boss Combat stopActivity Cleanup Across Phases 1-4, Fresh Re-entry Init, Normal Combat Preservation & Victory Integrity` | 全覆盖 6+ 类 Boss 停止场景：4 阶段终局首领在阶段 1 / 阶段 2 / 阶段 3 / 阶段 4 主动调用 `stopActivity` 后零残留（`bossPhaseState === undefined`、血量/护盾/无敌/技能冷却全清）；退出后重进同一 Boss 从阶段 1 完整初始化；Boss 战直接切换打坐自动清残留；普通战斗停止完整保留 `sessionKills`/`sessionXp`/`sessionCopper`/`skillCooldowns`/`lastDamageText`；切图停战与在线击败 Boss 掉落/剧情旗标结算不受破坏。 |
| **Stage 17 V11-R1 Test 217（新增）**<br>`Unified Combat Defeat Safe Retreat Destination (V11 Normal/Regional/Final/Hidden/Offline vs V1-V8 & V10 Legacy + Fallback Guard)` | 全覆盖 8 类战败撤退场景：V11 普通怪物在线战败、V11 区域 Boss（技能致死与普攻致死双路径）战败、V11 终章 Boss 战败、V11 隐藏图（`v11_gap_beginningless`）战败、V11 离线普怪与多阶段 Boss 气血耗尽战败（均返回 `v11_above_sanctuary_anchor` 且不伪造侵蚀撤退）；V10 在线与离线战败、V1 与 V8 在线与离线战败（严格维持 `novice_village`）；安全枢纽缺失时 `resolveCombatDefeatRetreatTarget` 安全回退至已注册地图。 |

---

## 五、自动化测试与构建结果

- **自动化测试（`npm test`）**：**217 / 217 PASS**（0 fail，0 skipped，耗时 `~4.10s`）
  - 修复前：214 / 214（含 Test 211 假阳性）
  - 修复后：217 / 217（Test 211 真实覆盖 + Test 215–217 全部通过）
- **TypeScript 类型检查（`npm run lint` / `tsc --noEmit`）**：**PASS（0 errors）**
- **生产构建（`npx vite build`）**：**PASS**（`vite v8.4.0`，1761 modules transformed，`dist/assets/index-4bFxRyS8.js` 3,346.55 kB，耗时 `1.17s`）
- **Playwright E2E**：经核查当前仓库目录不存在 `e2e/`、`tests/` 或 `scripts/` 下的 Playwright E2E 脚本，且本次改动不涉及 UI 组件与页面渲染逻辑，因此标记为“无现成 E2E 用例可执行”。

---

## 六、V1–V10 回归结果

- **原有 1–207 项测试**：**207 / 207 PASS**（100% 保留未删减任何断言），涵盖 V1–V10 全卷剧情、357 探索节点、61 任务、Mod 独立加载/停用/热切换、WDCS1 加密存档、Schema 迁移与离线结算。
- **V1–V10 战败撤退不变量**：Test 217 实测验证 V1（`bamboo_forest`）、V8（`immortal_domain`）、V10（`ultimate_ancient_land`）在线与离线战败仍严格撤回 `novice_village`，V11 撤退规则零扩散。
- **Schema 9 与原著红线**：Test 208 / 209 / 213 验证 Schema `8 -> 9` 迁移、WDCS1 加密往返、V9/V10 `aboveHeavensSealed === true` 与 `canonUltimateTrueBodiesUntouched === true` 均完整保留。

---

## 七、已知风险

1. **V11 内容完整度与终局数值平衡尚未处理（按任务书边界未在本阶段改动）**：
   - 审计报告指出的 V11 内容缺口（NPC 2/14、主线任务 2/15、支线任务 0、古史线索 0/20、探索节点 5/13、核心材料 6/12、装备 5/12、地图 3–10 精英怪缺失）以及 V11 `primordial` 装备与 `weirdDmgBonus` 叠加偏高问题，按任务书要求严格不在 V11-R1 改动，留待后续阶段排期处理。
2. **缺少自动化浏览器 E2E 脚本**：当前工程暂无持久化 Playwright E2E 测试套件，UI 层仅在先前阶段做过人工/临时浏览器检查。

---

## 八、当前 Git 状态

- **Git 元数据核查结果**：工作区 `/app/applet` 下**不存在 `.git` 目录**（执行 `ls -la .git` 返回 `No such file or directory`）。
- **结论**：当前分支、Commit Hash 与 `git status` **无法核验**；已严格遵守任务书要求，未自行执行 `git init` 或任何 Git 操作。

---

## 九、是否建议进入 V11-R2

**建议进入 V11-R2。**

V11-R1 要求的全部核心正确性与安全修复（Test 211 假阳性消除与全路径侵蚀截断、Boss 主动退出阶段状态清零、V11 线上/离线统一战败撤退落点）均已落地并通过 217/217 自动化测试、TypeScript 检查与生产构建，V1–V10 零回归。本阶段已停止开发，等待项目负责人验收确认后再开启 V11-R2。
