# Stage XII-REALM-HARDEN-02｜安澜击败记录在 Mod 存档迁移中的实证上下文修复报告

- **源码基线**: `test/xii-realm-harden-01` @ `354c7ee8cc9bffa5cf46a8fc75f985089977065f`
- **审计参照**: `test/xii-realm-audit-03` @ `75512be31abfc268972c5b9fe5c61ef9a45999cd`（仅作 `NEW-AUD3-01` 证据参照，未合入本分支）
- **新实施分支**: `test/xii-realm-harden-02`（由 `354c7ee8cc9bffa5cf46a8fc75f985089977065f` 直接创建）
- **最终结论**: **CONDITIONAL PASS**（`npm run lint` / `tsc --noEmit` 0 错误；隔离目录 Vite 生产构建 `0` 错误；第十二卷全部 `5` 组测试 `44 / 44` 通过，其中新增 `stage_xii_realm_harden_02.test.ts` `4 / 4` 通过；`NEW-AUD3-01` 原始复现探针在 `toggleModPack(false -> true, { bypassRealmLock: true })` 后 5 项安澜状态全部按 `defeatedBosses` 实证正确保留；全仓 `51` 个测试文件隔离运行 `563` 项通过 `536` 项，其余 `27` 项失败与基线 `354c7ee8` 既有历史 Stage 18.x 失败条目完全一致，本批新增回归为 `0`。因全仓仍存在前述 `27` 项历史遗留失败且 `AUD-05` / `AUD-07` 按范围冻结延后，判定为 **CONDITIONAL PASS**）

---

## 一、精确修改与新增文件清单（共 `4` 个文件）

| 文件路径 | 变更类型 | 核心符号 / 修改说明 |
|---|---|---|
| `src/game/systems/modSaveMigration.ts` | 修改 | 为 `migrateModSaveBucket` 增加可选参数 `evidence?: { defeatedBosses?: readonly string[] }`、过滤非法非字符串元素并向 `cloneVolume12State` 透传 `defeatedBosses`；在 `migrateGameStateModSchema` 迁移休眠 `modSaves.perfect_zhetian` 桶时传入 `{ defeatedBosses: state.defeatedBosses }` |
| `src/game/systems/characterAppearanceSystem.ts` | 修改 | 在 `toggleModPack` 重新启用 Mod（L359）调用 `migrateModSaveBucket` 时透传 `{ defeatedBosses: state.defeatedBosses }` |
| `src/game/stage_xii_realm_harden_02.test.ts` | 新增 | 专门覆盖 `H02-01`～`H02-04`：`NEW-AUD3-01` 复现修复、三类安澜状态 6 组合独立验证、连续 Mod 开关、混合/畸形输入、存取档、`WDCS1` 与 R00–R29 兼容性 |
| `docs/reports/Stage-XII-REALM-HARDEN-02.md` | 新增 | 本阶段实施与回归验证报告 |

> 严守禁止范围：未修改 H01（`statsSystem.ts` / `explorationSystem.ts`）、H02/H04（`v12ScalingSystem.ts`）、H05（`App.tsx` / `Modals.tsx` / `TitleScreen.tsx`）、R29 13 阶结构、`AUD-05`、`AUD-07`、历史 Stage 18.x 测试、既有报告及历史 CSV。

---

## 二、`migrateModSaveBucket` 修复前后的实证上下文对照

1. **修复前（`354c7ee8`）**：
   - `migrateModSaveBucket(bucket)`（`src/game/systems/modSaveMigration.ts:407`）调用 `cloneVolume12State(next.volume12, { plotFlags: next.lore?.plotFlags })` 时未接收也未传递 `defeatedBosses`。
   - `toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true })`（`characterAppearanceSystem.ts:359`）与 `migrateGameStateModSchema(state)`（`modSaveMigration.ts:440`）均先调用 `migrateModSaveBucket`，导致仅依赖 `state.defeatedBosses` 佐证、但缺少 `flag_v12_anlan_*` 的合法 `anlanState` 在 `characterAppearanceSystem.ts:393` 读取到 `state.defeatedBosses` 前即被提前清零。
2. **修复后（本分支）**：
   - `migrateModSaveBucket(bucket, evidence)` 新增可选 `evidence?: { defeatedBosses?: readonly string[] }`，内部以 `Array.isArray(...)` 与 `typeof id === 'string' && id.length > 0` 清洗后传给 `cloneVolume12State(..., { plotFlags: next.lore?.plotFlags, defeatedBosses: safeDefeatedBosses })`。
   - `migrateGameStateModSchema`（L440）与 `toggleModPack`（L359）均透传 `{ defeatedBosses: state.defeatedBosses }`。
   - **Fail-Closed 不放松**：无 `evidence` 调用 `migrateModSaveBucket(bucket)` 或 `defeatedBosses` 为空/伪造/非数组时，`resolveVerifiedV12AnlanState` 仍严格归零；且不从 `anlanState` 反推生成 `defeatedBosses`。

---

## 三、`NEW-AUD3-01` Mod OFF→ON 原始探针修复前后对照

执行 `toggleModPack(false -> true, { bypassRealmLock: true })`（前置：`defeatedBosses = ['v12_boss_anlan_xiandi', 'v12_boss_anlan_jidao', 'v12_boss_anlan_altar_protector']`，无 `flag_v12_anlan_*` 剧情旗标，`anlanState` 五项全 `true`）：

| 状态字段 | 修复前（`AUDIT-03` @ `354c7ee8`） | 修复后（本分支 `test/xii-realm-harden-02`） |
|---|---|---|
| `xiandiDefeated` | `false`（被错误清零） | `true` |
| `enteredMist` | `false`（被错误清零） | `true` |
| `jidaoDefeated` | `false`（被错误清零） | `true` |
| `darkMarkObtained` | `false`（被错误清零） | `true` |
| `altarProtectorCleared` | `false`（被错误清零） | `true` |

---

## 四、安澜三项状态独立性及 6 类实证组合测试结果

在 `src/game/stage_xii_realm_harden_02.test.ts`（`H02-02` 与 `H02-03`）针对 `xiandiDefeated`（含关联 `enteredMist`）、`jidaoDefeated`（含关联 `darkMarkObtained`）与 `altarProtectorCleared` 分别通过 `Mod OFF -> ON` 逐项覆盖以下场景，全部 **PASS**：

1. **仅 `plotFlags` 佐证**：目标状态与对应前置关联状态在 `Mod OFF -> ON` 后均保留 `true`，相邻两项安澜状态保持 `false`（无串扰）。
2. **仅 `defeatedBosses` 佐证**：目标状态与对应前置关联状态在 `Mod OFF -> ON` 后均保留 `true`，相邻两项安澜状态保持 `false`。
3. **两种来源同时佐证**：完整保留，无串扰。
4. **两种来源均缺失（孤立 `anlanState = true`）**：`Mod OFF -> ON` 与 `migrateModSaveBucket` 严格清零为 `false`。
5. **实证存在但 `anlanState = false`（矛盾状态）**：保守保持 `false`，绝不自动抬升。
6. **主状态 `true`、关联前置 `enteredMist`/`darkMarkObtained` 为 `false` 但 Boss 击败记录存在**：主状态保留 `true`、关联前置保持独立 `false`，互不越界覆盖；混合合法与伪造状态时仅保留拥有合法实证的条目。

---

## 五、存档、加密、迁移与快照恢复回归结果

- `npm run lint`（`tsc --noEmit`）：**0 错误**。
- Vite 生产构建（隔离沙盒 `npx vite build --outDir /tmp/wdcs-harden02-dist`）：**✓ 1798 modules transformed，0 错误**。
- 第十二卷全部 `5` 组专项测试（`node --import tsx --test src/game/stage_xii_*.test.ts`）：**`44 / 44` PASS，`0` FAIL**：
  - `stage_xii_map_01.test.ts`：`22 / 22` PASS
  - `stage_xii_realm_harden_01.test.ts`：`6 / 6` PASS
  - `stage_xii_realm_harden_02.test.ts`：`4 / 4` PASS（新增覆盖 `H02-01`～`H02-04`）
  - `stage_xii_realm_implement_01_b1.test.ts`：`6 / 6` PASS
  - `stage_xii_realm_implement_01_b2.test.ts`：`6 / 6` PASS
- 覆盖行为确认：连续 `3` 轮 `Mod OFF -> ON`、休眠桶 `trySaveGameToSlot` + `loadSaveSlot` + `migrateGameStateModSchema`、`WDCS1` 加密导出/导入、`snapshotModSaveBucket`、`defeatedBosses` 数组不可变性、非 `bypassRealmLock` 冻结规则、畸形/非数组/`forged_boss` 拦截及 `R00–R28` / 未入 V12 R29 原有行为全部验证通过。

---

## 六、全仓测试隔离运行与源码基线 `354c7ee8` 逐项对照

于临时隔离沙盒 `/tmp/wdcs-harden02-sandbox`（`git archive 354c7ee8` 解包并覆写本批 3 个修改/新增文件）运行 `node --import tsx --test src/game/*.test.ts`：

- **总测试文件**: `51`；**Suites**: `23`；**总用例**: **`563`**；**通过**: **`536`**；**失败**: **`27`**；**取消**: `0`；**跳过**: `0`。（较基线 `354c7ee8` 新增 `stage_xii_realm_harden_02.test.ts` `4` 项，全部通过。）
- **全仓 27 项失败明细（经与基线 `354c7ee8` 审计日志逐条比对 100% 完全一致，本批新增回归为 `0`）**：
  1. `engine.test.ts` (1): `not ok 243` — `Ascension Gear Chain 4: Guaranteed 1 boss marrow drop across all 8 tiers (Online & Offline) & zero drop in Vanilla`
  2. `stage18Audit.test.ts` (4): `not ok 265, 267, 268, 269` — `Stage 18.1 Test 7`, `Stage 18.2 Test 9/10/11`
  3. `stage18_3a.test.ts` (1): `not ok 274` — `Stage 18.3-A P1 Test 4`
  4. `stage18_3b1.test.ts` (5): `not ok 278, 279, 280, 281, 282` — `B1-1 Test 3`, `B1-2 Test 4/5/6`, `Supplement Test 7`
  5. `stage18_3b1_v2.test.ts` (4): `not ok 296, 297, 299, 300` — `Task C`, `Task D`, `Tasks F & G`, `Tasks H & I`
  6. `stage18_3b1_v2_1.test.ts` (1): `not ok 309` — `V2.1 Independent Same-Seed Online vs Offline RNG Matrix`
  7. `stage18_3b1_v2_1_r1.test.ts` (1): `not ok 314` — `R1-LEDGER-01 & R1-LEDGER-02`
  8. `stage18_3b3_2_pet_curve_catchup.test.ts` (1): `not ok 342` — `B32-PARITY-01`
  9. `stage18_3b3_3_pet_scale_model_b.test.ts` (1): `not ok 356` — `B33-T8`
  10. `stage18_3b3_4_pet_special_rewards.test.ts` (2): `not ok 361, 362` — `B34-T4`, `B34-T5 & T6`
  11. `stage18_3b3_5_final_acceptance.test.ts` (2): `not ok 368, 369` — `B35-PHASE5`, `B35-PHASE6`
  12. `stage18_3b3_5_r1_1_evidence_audit.test.ts` (1): `not ok 372` — `B35-R1.1-01`
  13. `stage18_3b3_5_r1_real_progression.test.ts` (1): `not ok 377` — `B35-R1-03`
  14. `stage18_3b3_5_r2_realm_breakthrough.test.ts` (1): `not ok 381` — `B35-R2-04`
  15. `stage18_7_r4_current_realm_breakthrough.test.ts` (1): `not ok 391` — `R4-GATE-06`

---

## 七、新增问题与 P0–P3 分级

- **P0 / P1 / P2**：本批次修复后 **无新增 P0、P1 或 P2 问题**，`NEW-AUD3-01` 已关闭。
- **P3 / 延后边界**：既有 `NEW-AUD3-02`、`NEW-AUD3-03` 及范围外 `AUD-05`、`AUD-07` 未在本批修改，维持原记录。

---

## 八、最终结论

**最终结论：CONDITIONAL PASS**（`NEW-AUD3-01` 已完整修复并通过 `44 / 44` 第十二卷专项及全仓无回归验证；因全仓保留 `27` 项既有历史 Stage 18.x 失败及明确延后的 `AUD-05` / `AUD-07`，依标准评为 **CONDITIONAL PASS**）。本批次实施结束，等待下一轮独立只读复核。
