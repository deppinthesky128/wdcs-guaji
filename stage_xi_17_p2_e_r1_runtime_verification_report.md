# Stage XI-17-P2-E-R1｜终局投影运行时数值与构建环境只读复核报告

**核查范围**：仅针对 Stage XI-17-P2-E 验收遗留问题执行严格只读复核。  
**操作边界**：未修改任何源码、数值、依赖配置或既有文档/CSV；未执行 `git commit`、`git push` 或合并 `main`。

---

## 一、最终结论总览

| 核查项 | 最终结论 | 核心依据 |
| --- | --- | --- |
| 1. 98.5% 暴伤减免 | **PASS** | `boss_xi_plateau_nameless_projection` 原始配置 `0.985`、实例化后 `0.985`、`clampMonsterCritDmgReduction`（`isV11WeirdEntity ? 0.99 : 0.95`）返回 `0.985`、`tickCombat` 实测暴击倍率 `1.1362` 与 `0.985` 理论值 `1.1362` 完全吻合（非 `0.95` 时的 `1.454`） |
| 2. 3.5% MaxHP 承伤上限 | **PASS** | 主攻、多阶段压缩、闪避反杀、闪避反击、不灭金身反震与金刚反震全部受 `applyV11HardMaxHitCap` 约束；实机探针实测主攻/反击/反震单次伤害均严格锁定 `1.75e22` |
| 3. TypeScript 与 Build | **ENVIRONMENT BLOCKED** | 容器 `node_modules/` 缺失 `firebase` 与 `firebase/auth` 依赖，导致 `tsc --noEmit` 与 `vite build` 及依赖 `leaderboardService.ts` 的 `engine.test.ts` 受阻；未绕过、未修改任何导入或 `package.json` |
| 4. 历史资产保护 | **PASS** | 211 项 `docs/` 文件 SHA-256 全部匹配，45 项历史基准 CSV 文件 SHA-256 全部匹配，工作区未产生任何新增写盘污染 |

---

## 二、Git 与历史资产保护核查

- **当前分支**：`test/volume-11-xi17-p1`
- **本地 `HEAD`**：`99f60f9a057458664515fd17f6b90eb3680196bd`
- **远程 `origin/test/volume-11-xi17-p1`**：`99f60f9a057458664515fd17f6b90eb3680196bd`（完全一致）
- **暂存区状态**：`git diff --cached --stat` 为空（0 暂存）
- **历史工作区状态**：`git status -s` 中已有的 `docs/reports/*.csv` 与 `docs/reports/` 子目录均属基线遗留状态，本次未覆盖或修改任何条目。
- **SHA-256 完整性校验**：
  - `sha256sum -c --quiet /tmp/xi17_p2e_docs211_sha256.txt` → **211 / 211 OK**
  - `sha256sum -c --quiet /tmp/xi17_p2e_csv45_before.txt` → **45 / 45 OK**

---

## 三、98.5% 暴伤减免完整运行时调用链审计

### 3.1 六段调用链逐环节核查

1. **原始配置（[aboveHeavensWorldData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/aboveHeavensWorldData.ts#L2263-L2313)）**：
   - `XI_CH5_ENDGAME_BOSSES['boss_xi_plateau_nameless_projection']` 声明 `critDmgReduction: 0.985`、`isV11WeirdEntity: true`、`v11HardMaxHitPct: 0.035`。
2. **Boss 战斗实例化（[modSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSystem.ts#L633-L640) / [globalBalanceData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L344-L350) / [combatSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L242-L277)）**：
   - `startCombatActivity` 与 `tickCombat` 均通过 `getDisplayMonster(state, monsterId)` 获取战斗实例。
   - `PERFECT_ZHETIAN_MONSTER_OVERRIDES` 无 `boss_xi_plateau_nameless_projection` 覆盖；随后进入 `applyModGlobalMonsterCalibration(merged, MAPS)`，其第 348 行 `if (monster.isV11WeirdEntity) return monster;` 直接原样短路返回（未再重写 `critDmgReduction`）。
   - `state.combat` 本身不另行存储 `critDmgReduction` 副本，运行时每 tick 读取的 `disp.critDmgReduction` 仍为 **`0.985`**。
3. **`bossPhaseEngine.ts` 属性处理（[bossPhaseEngine.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/bossPhaseEngine.ts#L71-L89) & [L262](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/bossPhaseEngine.ts#L262)）**：
   - `getEffectiveBossStats(monster, runtime)` 仅计算阶段倍率 `{ atk, def, attackSpeed, dmgReductionBonus, ignoreDefRate }`，不改动 `critDmgReduction`。
   - `simulateOfflineMultiPhaseBossEncounter` 第 262 行调用 `clampMonsterCritDmgReduction(monster)`，因 `isV11WeirdEntity === true`（上限 `0.99`），返回 `0.985`（且离线流程实际亦禁用了投影战斗）。
4. **`v11PowerAuditSystem.ts` 属性处理（[v11PowerAuditSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/v11PowerAuditSystem.ts#L173)）**：
   - `evaluateV11PowerReadiness` 估算链路第 173 行调用 `clampMonsterCritDmgReduction(monster)`，返回 `0.985`。
5. **全仓其余暴伤减免钳制点检索（[v11CombatBalance.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/v11CombatBalance.ts#L66-L71) & [offlineSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L447)）**：
   - [clampMonsterCritDmgReduction](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/v11CombatBalance.ts#L66-L71) 已针对诡异实体放宽硬上限：`const maxCap = monster?.isV11WeirdEntity ? 0.99 : 0.95;`（因此 P0 阶段记录的全局 `0.95` 硬上限**不再作用于 `isV11WeirdEntity === true` 的投影首领**，仅保留给非 V11 诡异实体）。
   - **只读风险备忘**：[offlineSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L447) 常规单怪离线挂机结算分支仍保留 `Math.max(0, Math.min(0.95, monster.critDmgReduction ?? 0))`，但因 [offlineSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L381-L382) 已严格阻止 `isProjectionOnly` 与 `boss_xi_plateau_nameless_projection` 进入离线战斗，该行不会触发于无名投影。
6. **`tickCombat` 实际使用值与只读探针实测（[combatSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L677-L679)）**：
   - `rawCritRed = clampMonsterCritDmgReduction(monster)` 实得 `0.985`；道树穿透字段 `stats.daoIgnoreCritRed` 在全仓仅预留为 `0`（[daoTreeSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/daoTreeSystem.ts#L671)）。
   - 在不触碰 `1.75e22` 承伤硬上限的伤害区间下（玩家 `critDmg = 10.08`），实测 `tickCombat`：
     - 非暴击伤害：`9.816473288690167e+21`
     - 暴击伤害：`1.1153476950618924e+22`
     - 实测暴击倍率：`1.1362`（与 `0.985` 理论值 `1 + (10.08 - 1) × (1 - 0.985) = 1.1362` 精确吻合；若被 `0.95` 钳制则应为 `1.454`）。

### 3.2 专项必答清单

- **配置值**：`0.985`（98.5%，且 `isV11WeirdEntity: true`）
- **Boss 实例化后的值**：`0.985`（`getDisplayMonster` 与 `applyModGlobalMonsterCalibration` 原样透传，未缩水）
- **战斗计算实际使用值**：`0.985`（`clampMonsterCritDmgReduction` 返回 `0.985`，`daoIgnoreCritRed === 0`）
- **是否存在 0.95 钳制**：**对 `boss_xi_plateau_nameless_projection` 实战路径不存在**（`v11CombatBalance.ts` 对 `isV11WeirdEntity` 上限为 `0.99`；仅非 V11 实体及已屏蔽投影的 `offlineSystem.ts:447` 常规离线分支仍使用 `0.95`）
- **98.5% 是否真正生效**：**是（PASS）**

---

## 四、3.5% MaxHP 承伤上限复核（只读）

通过检索全仓 `state.combat.monsterHp` 全部写入点及只读实机探针验证：

1. **主攻命中**：[combatSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L769)（多阶段压缩后）与 [combatSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L826)（单阶段分支）均调用 `applyV11HardMaxHitCap`。实测极限伤害下输出严格为 `1.75e+22`。
2. **三影反杀（闪避 3 次突刺 `agility_dodge_3x240_strike`）**：[combatSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L938) 与 [L943](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L943) 均调用 `applyV11HardMaxHitCap`。
3. **身法 / 鲲鹏闪避反击**：[combatSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L981) 与 [L990](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L990) 均调用 `applyV11HardMaxHitCap`。实测极限反击单次严格为 `1.75e+22`。
4. **不灭金身受击反震（`body_no_crit_30hp_reflect`）**：[combatSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L1057) 与 [L1069](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L1069) 均调用 `applyV11HardMaxHitCap`。
5. **金刚反震（`counterDmg`）**：[combatSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L1103) 与 [L1112](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L1112) 均调用 `applyV11HardMaxHitCap`。实测极限反震单次严格为 `1.75e+22`。
6. **辅助引擎 / 战力评估**：[bossPhaseEngine.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/bossPhaseEngine.ts#L376) 与 [v11PowerAuditSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/v11PowerAuditSystem.ts#L185) 均已接入 `applyV11HardMaxHitCap`。

结论：**PASS**（全部分支均受 `applyV11HardMaxHitCap` 硬上限保护，`0.035 × 5e23 = 1.75e22`）。

---

## 五、构建环境复核

### 5.1 依赖探测结果

- `node_modules/firebase*`：目录不存在。
- Node 模块解析检查：
  - `require.resolve('firebase')` → `MISSING: MODULE_NOT_FOUND`
  - `require.resolve('firebase/auth')` → `MISSING: MODULE_NOT_FOUND`

### 5.2 受环境缺失阻塞而无法完成完整验证的项目

因遵循只读及不通过删除导入、Mock 生产模块或修改 `package.json` 绕过原则，以下项目当前判定为 **ENVIRONMENT BLOCKED**：

1. **`npm run lint`（`tsc --noEmit`）**：仅在 [src/services/firebase.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/services/firebase.ts#L1-L3) 与 [src/services/leaderboardService.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/services/leaderboardService.ts#L1-L152) 因缺少 `firebase/app`、`firebase/auth`、`firebase/firestore` 报 9 条 `TS2307` / 衍生 `TS7006` 错误；`src/game/` 与 `src/components/` 无任何 TS 报错，但无法以整体退出码 0 验收全工程类型检查。
2. **`npm run build`（`vite build`）**：前端模块已转译完成，但在 Rollup 打包阶段因 `src/services/leaderboardService.ts` 导入 `"firebase/auth"` 无法解析而报错终止，无法产出完整可用构建。
3. **`npm run test:current-gates` 与全量 `npm test` 中的 `src/game/engine.test.ts`**：`engine.test.ts` 引入 `QianlongLeaderboardView.tsx` → `leaderboardService.ts` → `firebase/auth`，在 ESM 加载阶段报 `ERR_MODULE_NOT_FOUND` 失败，导致上述两项脚本分别处于 `55/56` 与 `160/161`（未包含 `engine.test.ts` 内部断言）。

---

## 六、总结与后续建议（等待授权）

- 运行时数值层面：无名投影 **98.5% 暴伤减免（`0.985`）与 3.5% MaxHP 承伤硬上限（`1.75e22`）均已在真实战斗链生效**，历史资产 211/211 与 45/45 完好无损。
- 环境阻塞层面：仅因当前离线容器缺少 `firebase` 依赖（`package.json` 已声明 `"firebase": "^13.4.0"` 但未安装进 `node_modules/`），致使 `tsc --noEmit`、`vite build` 与 `engine.test.ts` 无法完成全绿验收。
- **可选后续**（需项目负责人明确授权后执行，当前已停止，未做任何写入/修复）：若需清理 `offlineSystem.ts:447` 常规离线分支的 `0.95` 硬编码以统一对齐 `clampMonsterCritDmgReduction`，或需在有完整 `node_modules/firebase` 的构建环境中复跑 `lint` / `build` / `test:current-gates` / `npm test`，请指示下一步操作。
