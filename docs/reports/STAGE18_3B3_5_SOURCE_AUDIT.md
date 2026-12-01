# Stage 18.3-B-3-5｜全量源码与依赖审计报告（Source & Dependency Audit）

- 基线分支：`test/stage18-3b1-v2-real-progression`
- 基线提交：`224c9d955b0da32b113a831cb04a385bf473fba8`（Stage 18.3-B-3-4）
- 冻结主干：`origin/main = 43960a33fd0d981082d1d0d5ad960439d499cccc`
- 审计性质：**纯只读全链路代码与调用依赖审计**

---

## 1. 全量调用关系图

```mermaid
flowchart TD
  KillOn["在线击杀 handleMonsterDefeated (combatSystem.ts:950-951)"] --> PlayerXp["grantPlayerXp (questSystem.ts:107)"]
  KillOff["离线结算 calculateAndApplyOfflineProgress (offlineSystem.ts:810-811)"] --> PlayerXp
  PlayerXp -->|"levelsGained > 0"| Catchup["catchUpOwnedPetsToPlayerLevel (questSystem.ts:289)"]
  Catchup --> Cap["getPlayerPetMaxLevel = floor(state.level)"]
  Catchup --> Solver["solvePetLevelUpBigInt (petXpSystem.ts:1443)"]

  KillOn --> PetKill["grantActivePetXpFromKill (questSystem.ts:582)"]
  KillOff --> PetKill
  LegacyWrap["grantActivePetXp (questSystem.ts:718)"] -->|"纯委托无独立实现"| PetKill
  PetKill --> Resolve["resolvePetXpReward (petXpSystem.ts:1750+)"]
  Resolve -->|"优先读取十进制字符串"| Special["SPECIAL_PET_XP_REWARDS (endgameBossData.ts:568)"]
  Resolve -->|"常规默认 50% (floor/2n)"| HalfBigInt["playerXpReward BigInt / 2n"]
  PetKill --> Solver

  SaveOut["serializeGameStateToJson / trySaveGameToStorage (saveSystem.ts:274,294)"] -->|"十进制字符串 & fail-closed 校验"| PetPersist["validatePetXpPersistence + validatePetOwnedLevelsPersistence"]
  SaveIn["parseSaveJson / loadGameFromStorage (saveSystem.ts:347,444)"] --> Norm["normalizePetsState (questSystem.ts:353)"]
  Norm --> Deser["deserializePetXpDetailed (petXpSystem.ts)"]

  Stats["computeDerivedStats (statsSystem.ts:587)"] --> ModelB["computePetBonuses -> computePetScaleModelB (statsSystem.ts:190,339)"]
  PanelUI["ProgressionViews.tsx (L464)"] --> ModelB
  Stats --> CombatOn["在线战斗 (combatSystem.ts)"]
  Stats --> CombatOff["离线模拟 (offlineSystem.ts)"]
```

---

## 2. 核心审计文件与逐项检查结论

| 审计范围 | 文件路径 | 核心检查结果 |
|---|---|---|
| 宠物经验核心引擎 | [petXpSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/petXpSystem.ts) | 仅存唯一 `BigInt` + `10^40` 定点曲线解析与 `16` 步有界二分求解；`resolvePetXpReward` 对超安全 `number` 诚实标注 `legacyPrecisionLost: true`，超 `MAX_PET_XP_BIGINT` fail-closed 拒收 |
| 任务/追赶/发放入口 | [questSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts) | 所有 `pet.xp` 写入全部经过 `setPetXpBigInt`；旧接口 `grantActivePetXp` 已纯委托 `grantActivePetXpFromKill`；`catchUpOwnedPetsToPlayerLevel` 检查全部已拥有宠物且严守 `playerLevel` 上限 |
| 宠物属性与衍生面板 | [statsSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts) | `computePetBonuses` 与 `computePetScaleModelB` 为全工程唯一宠物属性算法（Lv.1–100 精确延续 + Lv>100 有理幂次渐近软上限 + `stageTier` 独立乘区） |
| 在线战斗 | [combatSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts) | `tickCombat` 与 `handleMonsterDefeated` 含零血/重复击杀防重入守卫；人物与宠物经验仅各发一次；掉率加成直接取 `petDef.baseBonuses.dropRatePct`（与 UI 一致） |
| 离线结算 | [offlineSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts) | 先 `grantPlayerXp`，后统一调用 `grantActivePetXpFromKill(state, monster, monster.xpReward, kills)`，与在线同入口同规则 |
| 存档与加密持久化 | [saveSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts) | 保存前先跑 `validatePetXpPersistence` + `validatePetOwnedLevelsPersistence`，超限返回 `{ ok: false }` 不损坏原存档；读取经 `parseSaveJson -> normalizePetsState` 幂等迁移 |
| Mod 隔离与高阶 Boss | [modSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSystem.ts)、[endgameBossData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts) | `beyond_dao_1..10` 与 `special_boss_copper_coffin_lord` 均挂接纯十进制 `petXpReward`；`getDisplayMonster` 展开保留字段且 `perfect_zhetian` OFF 时严格隔离 |
| UI 展示组件 | [ProgressionViews.tsx](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/ProgressionViews.tsx) | 第 464 行直接调用 `computePetBonuses` 与 `getPetXpProgressBigInt`，无 UI 独立双套算法 |

---

## 3. 审计重点问答与分级定性

1. **是否存在绕过统一入口直接修改宠物 `xp` 的代码？** — 否（全部写入集中于 `petXpSystem.ts` 与 `questSystem.ts` 的 `setPetXpBigInt`）。
2. **是否存在 Number 与 BigInt 混算导致低位丢精？** — 否（内部经验与曲线累计全 `BigInt`，`petXpReward` 由字符串直转 `BigInt`；仅上游超过 `Number.MAX_SAFE_INTEGER` 的传统 `number` 诚实标注 `legacyPrecisionLost`）。
3. **是否存在重复发放或遗漏发放？** — 否（在线具备防重入守卫，离线统一走 `grantActivePetXpFromKill`）。
4. **是否存在不同 UI/战斗路径使用不同宠物属性算法？** — 否（UI `ProgressionViews.tsx`、在线战斗、离线战斗统一调用 `computePetBonuses`）。
5. **是否存在正常流程突破人物等级上限或静默丢弃溢出？** — 否（`solvePetLevelUpBigInt` 严格封顶 `playerCap = floor(state.level)`，溢出经验保留于 `pet.xp`）。
6. **关于 `stageTier` 上限（Section 7.2）审计**：
   - 经全仓检索 `src/`，所有宠物定义（[techniques.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/techniques.ts#L654-L685)）与唯一正式获取入口 `checkAndGrantPets`（[questSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L224)）均固定初始化 `stageTier = 1`，**当前游戏不存在任何玩家正常流程可提升 `stageTier` 至异常超大值的升级入口**。
   - 若外部篡改 JSON 将 `stageTier` 注入为极大数值（如 `1e12`），`normalizePetsState`（[questSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L407-L410)）当前采用 `Math.max(1, Math.floor(rawPet.stageTier))`，虽不因非有限数崩溃且受 `computePetBonuses` 非有限 fail-closed 兜底，但无额外阶位上限校验。按第七阶段规则定级为 **P2**（仅限外部篡改/测试注入，禁止擅自新增未经批准硬上限）。

**本阶段结论**：生产源码 **P0 = 0、P1 = 0、P2 = 2**（含已知 P2-2 离线定时 Boss 统计口径）。无需对生产代码做任何修改，转入全量自动化审计验证。
