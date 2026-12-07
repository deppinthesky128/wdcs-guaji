# Stage XII-REALM-AUDIT-04｜安澜击败记录迁移上下文修复独立只读复核报告

## 一、固定审计基线与审计分支

- **项目仓库**: `https://github.com/deppinthesky128/wdcs-guaji`
- **被审计源码分支**: `test/xii-realm-harden-02`
- **被审计源码 SHA**: `e137d22abc8e8a9a003f39a863284190605d782d`
- **上游对照基线**: `test/xii-realm-harden-01` @ `354c7ee8cc9bffa5cf46a8fc75f985089977065f`
- **前序审计证据（只读参照）**: `test/xii-realm-audit-03` @ `75512be31abfc268972c5b9fe5c61ef9a45999cd`
- **本阶段独立审计分支**: `test/xii-realm-audit-04`（由 `e137d22abc8e8a9a003f39a863284190605d782d` 直接创建，未合入任何实施分支，未修改 `main`）
- **最终结论**: **CONDITIONAL PASS**

> **判定依据说明**：`NEW-AUD3-01` 已被完整修复并在全部独立迁移、存档、加密与破坏性对抗探针下验证关闭；`npm run lint`（`0` 错误）、隔离 Vite 生产构建（`1798` 模块 `0` 错误）及第十二卷全部 `5` 组专项测试（`44 / 44`）全部通过。但因隔离全仓测试仍存在与基线 `354c7ee8` 完全一致的 `27` 项历史遗留 Stage 18.x 失败，且本批次未在浏览器端重跑 Playwright E2E（虽本批对 UI/组件零改动），同时 `saveSystem.ts` 反序列化层对非 V12 调用方的 `defeatedBosses` 非数组类型归一化仍存在 `1` 处低风险 P3 观察项，依规范判定为 **CONDITIONAL PASS**。

---

## 二、实际变更文件清单与源码只读证明

本阶段严格遵循只读审计边界：

- **相对 `e137d22abc8e8a9a003f39a863284190605d782d` 的审计分支新增文件（仅 `1` 个）**：
  - `docs/reports/Stage-XII-REALM-AUDIT-04.md`（本报告）
- **`src/`、测试文件、游戏配置、Schema、历史报告、历史 CSV 变更**：**`0` 行修改**（所有动态校验、双基线对比与对抗探针均在独立沙盒 `/tmp/audit04-target` 与 `/tmp/audit04-base` 执行）。
- **被审计批次 `354c7ee8..e137d22a` 实际源码改动核验（仅 `4` 个文件）**：
  - `src/game/systems/modSaveMigration.ts`
  - `src/game/systems/characterAppearanceSystem.ts`
  - `src/game/stage_xii_realm_harden_02.test.ts`
  - `docs/reports/Stage-XII-REALM-HARDEN-02.md`
  - 边界隔离确认：`git diff --stat 354c7ee8..e137d22a` 对 `statsSystem.ts`、`explorationSystem.ts`、`v12ScalingSystem.ts`、`volume12System.ts`、`saveSystem.ts`、`bossPhaseEngine.ts`、`combatSystem.ts`、`offlineSystem.ts`、`v11CorruptionSystem.ts`、`src/components/`、`src/App.tsx` 均为 **`0` 改动**。

---

## 三、A01–A05 逐项审计结果

| 审计项 | 审计内容 | 结论 | 核心核验摘要 |
|---|---|---|---|
| **A01** | `NEW-AUD3-01` 原始缺陷闭环验证 | **PASS（已关闭）** | 在 `354c7ee8` 与 `e137d22a` 双沙盒运行同一原始探针：`354c7ee8` 下五项全 `false`、`mSys.anlan = 0`；`e137d22a` 下五项全 `true`、`mSys.anlan = 0.11`。 |
| **A02** | 迁移证据来源可信性 | **PASS**（附 `1` 项跨系统 P3 观察） | `toggleModPack` 与 `migrateGameStateModSchema` 均直接传入当前 `GameState.defeatedBosses`，无任何其他 `migrateModSaveBucket` 运行时调用点；伪造休眠桶或畸形字符串 `defeatedBosses` 无法绕过 `resolveVerifiedV12AnlanState`。 |
| **A03** | Fail-Closed 与安澜状态独立性 | **PASS** | 五项布尔独立覆盖 10 类实证/破坏组合，无状态串扰或孤立突破；无 `evidence` 调用 `migrateModSaveBucket` 及空白/非字符串/非数组输入均严格归零。 |
| **A04** | Mod 存档迁移完整链 | **PASS** | 覆盖活动迁移、休眠桶迁移、`snapshotModSaveBucket`、连续多次 `OFF -> ON`、`trySaveGameToSlot` / `loadSaveSlot`、备份预览/恢复、`WDCS1` 加解密后反复开关，状态全程一致。 |
| **A05** | 范围边界与兼容性 | **PASS** | `REALMS.length === 30`、R29 `realmIndex === 29`、13 阶结构、未入 V12 不生成 `volume12`、Mod 默认关闭、`realmIndex > 22` 冻结、Schema 9 / WDCS1 / 6 槽位及 H01/H02/H04/H05 均未被破坏。 |

---

## 四、A01：`NEW-AUD3-01` 原始探针修复前后对照

### 4.1 复现前置与探测脚本

在隔离脚本 `/tmp/audit04-probe.ts` 中构造 `AUDIT-03` 精确场景：R29 玩家已进入 V12，`anlanState` 五项为 `true`，`lore.plotFlags` 不包含任何 `flag_v12_anlan_*`，`defeatedBosses = ['v12_boss_anlan_xiandi', 'v12_boss_anlan_jidao', 'v12_boss_anlan_altar_protector']`，依次执行 `toggleModPack(state, 'perfect_zhetian', false, { bypassRealmLock: true })` 与 `toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true })`。

### 4.2 双沙盒实测对照表

| 观测字段 | 修复前（`/tmp/audit04-base` @ `354c7ee8`） | 修复后（`/tmp/audit04-target` @ `e137d22a`） | 状态 |
|---|---|---|---|
| `volume12.anlanState.xiandiDefeated` | `false` | `true` | **已闭环** |
| `volume12.anlanState.enteredMist` | `false` | `true` | **已闭环** |
| `volume12.anlanState.jidaoDefeated` | `false` | `true` | **已闭环** |
| `volume12.anlanState.darkMarkObtained` | `false` | `true` | **已闭环** |
| `volume12.anlanState.altarProtectorCleared` | `false` | `true` | **已闭环** |
| `evaluateV12SysMultiplier().components.anlan` | `0` | `0.11` | **已闭环** |
| `state.defeatedBosses`（保留情况） | 3 项完整保留 | 3 项完整保留 | 一致 |

---

## 五、A02：迁移证据来源与权威性路径追踪

### 5.1 全部运行期 `migrateModSaveBucket` 调用点盘点

全仓 `rg -n "migrateModSaveBucket" src/` 核实，除测试文件外，生产代码仅存在以下 **`2`** 处调用，无任何遗漏路径：

1. **`toggleModPack`（启用路径）** — `src/game/systems/characterAppearanceSystem.ts:359-361`
   - 传入 `{ defeatedBosses: state.defeatedBosses }`（当前运行态根字段）。
   - 紧随其后 L395 `cloneVolume12State(bucket.volume12, { plotFlags: bucket.lore?.plotFlags, defeatedBosses: state.defeatedBosses })` 与 L447 `syncAllWorldLore` -> `syncVolume12Progress`（L1718 `resolveVerifiedV12AnlanState`）同样使用当前 `state.defeatedBosses`。
2. **`migrateGameStateModSchema`** — `src/game/systems/modSaveMigration.ts:445-463`
   - 对休眠桶 `state.modSaves.perfect_zhetian`（L447-449）传入 `{ defeatedBosses: state.defeatedBosses }`。
   - 若 `modRec.enabled && state.volume12`（L458-463），同样传入 `{ plotFlags: state.lore?.plotFlags, defeatedBosses: state.defeatedBosses }`。

### 5.2 `GameState.defeatedBosses` 产生、清洗、迁移与恢复权威性追踪

- **产生**：正常战斗胜利仅由 `combatSystem.ts:1239-1240` 与 `offlineSystem.ts:926-927` 在击败 `tier === 'boss'` 时写入 `state.defeatedBosses`；V12 真实击败还经 `volume12System.ts:1460-1473`（`recordV12CombatVictory`）同步授予 `flag_v12_anlan_*` 与 `anlanState.* = true`。
- **隔离封存**：`ModPackSaveBucket`（`src/game/types.ts:3928-3954`）不含 `defeatedBosses` 字段；`toggleModPack(false)` 删除 `state.volume12` 时不会覆盖或删除基础层 `state.defeatedBosses`。
- **清洗与反序列化校验**：
  - `migrateModSaveBucket`（`modSaveMigration.ts:384-386`）显式检查 `Array.isArray(evidence?.defeatedBosses)` 并过滤 `typeof id === 'string' && id.length > 0`；
  - `resolveVerifiedV12AnlanState`（`volume12WorldData.ts:565`）再次执行 `Array.isArray(evidence.defeatedBosses)` 检查并使用精确字符串匹配（`bosses.includes(...)`）；
  - `saveSystem.ts:805-806`、`885` 与 `importEncryptedSave`（HMAC-SHA256 防篡改 `WDCS1`）在恢复顶层 `volume12` 与休眠桶时使用同一反序列化后的 `data.defeatedBosses` / `merged.defeatedBosses`。
- **非权威来源防替换实测（`a02` 探针）**：
  - 向休眠桶直接注入 `anlanState = 全 true`（`defeatedBosses = []`）：`migrateGameStateModSchema` 与 `toggleModPack(true)` 均全部归零为 `false`；
  - 旧桶保留 `xiandiDefeated = true` 但当前 `state.defeatedBosses` 已被清除时，`toggleModPack(true)` 以当前 `state.defeatedBosses` 为准，立即将其清零为 `false`（未使用旧桶遗留态替代权威实证）；
  - 明文存档中篡改 `defeatedBosses = "v12_boss_anlan_xiandi"`（字符串伪造）：`parseSaveJson` 后 `volume12.anlanState` 全为 `false`（**注**：`merged.defeatedBosses` 本身在 `saveSystem.ts:697` 未强制转为数组，V12 逻辑安全，非 V12 模块若调 `.push` 属既有低风险 P3 问题，见第九节）。

---

## 六、A03：安澜五项状态独立性与 Fail-Closed 验证矩阵

于 `/tmp/audit04-target` 运行独立探针（逐一隔离构造 `GameState`，无共享状态），结果如下：

| 安澜状态字段 | 1. 仅 `plotFlags` | 2. 仅 `defeatedBosses` | 3. 双来源同时 | 4/5. 无实证（含 `anlanState=true` 伪造） | 6. 有实证但 `anlanState=false` | 7. 主 `true`/前置 `false` | 8. 单项合法+其余伪造 | 9. 空白/非字符串/非数组 | 10. 缺失 `evidence` 直接迁移 |
|---|---|---|---|---|---|---|---|---|---|
| `xiandiDefeated` | `true`（无串扰） | `true`（无串扰） | `true` | `false` | `false` | 主 `true`（独立） | 未实证清 `false` | `false` | `false` |
| `enteredMist` | `true`（无串扰） | `true`（无串扰） | `true` | `false` | `false` | 保持 `false`（不自动抬升） | 未实证清 `false` | `false` | `false` |
| `jidaoDefeated` | `true`（无串扰） | `true`（无串扰） | `true` | `false` | `false` | 主 `true`（独立） | 未实证清 `false` | `false` | `false` |
| `darkMarkObtained` | `true`（无串扰） | `true`（无串扰） | `true` | `false` | `false` | 保持 `false`（不自动抬升） | 未实证清 `false` | `false` | `false` |
| `altarProtectorCleared` | `true`（无串扰） | `true`（无串扰） | `true` | `false` | `false` | N/A | 仅合法项留 `true`（`mSys.anlan=0.04`） | `false` | `false` |

> **关键边界确认**：`resolveVerifiedV12AnlanState` 逻辑未做任何放宽；输入 `['', '   ', 'v12_boss_anlan_xiandi ', ' v12_boss_anlan_jidao', 'v12_boss_anlan_altar_protector\n', 'fake_boss', null, 123]` 或非数组字符串时，直接入口、`migrateModSaveBucket` 与 `Mod OFF -> ON` 均全部返回 `false`。

---

## 七、A04 & A05：存档、加密、快照恢复链与边界兼容性

1. **完整迁移与持久化链（`/tmp/audit04-probe.ts` `a04` 实测）**：
   - 构造 R29 五重（`半步祭道五重`）+ 仅 `defeatedBosses` 安澜全通档，连续保存生成滚动备份；
   - **`inspectSaveSlotBackup` + `getEffectiveRealmDisplay`（备份恢复预览）**：准确识别 `半步祭道五重`；
   - **`recoverSaveSlotFromBackup` 恢复**：恢复后切 Mod OFF，存读 `slot_1`，休眠桶 `modSaves.perfect_zhetian.volume12.anlanState` 五项均保持 `true`；
   - **`WDCS1` 加密导出（Mod OFF 态）-> 导入 -> 连续 2 轮 Mod OFF -> ON**：五项安澜与 3 项 `defeatedBosses` 均完全保留，无“首次正确、二次清零”现象；
   - **`WDCS1` 加密导出（Mod ON 态）-> 导入 -> 再执行 Mod OFF -> ON**：五项安澜与 `defeatedBosses` 依然完整保留。
2. **范围边界与兼容性（`a05` 实测）**：
   - `REALMS.length === 30`，未入 V12 R29 显示 `仙帝` 且 `volume12 === undefined`（`migrateGameStateModSchema` 后仍不生成 `volume12`）；
   - 新存档默认 `enabledMods.perfect_zhetian === false`；
   - R29 未传 `bypassRealmLock` 调用 `toggleModPack(..., false)` 返回 `{ ok: false }`，冻结规则完整保留；
   - Schema 9 缺省旧存档加载时 `volume12 === null`（未自动授予或污染）。

---

## 八、测试质量审查与全仓/双基线隔离测试对照

### 8.1 `stage_xii_realm_harden_02.test.ts` 测试有效性审查

按照审计清单逐项核查新增测试：
- **真实调用链 vs 仅测实现函数**：覆盖了 `toggleModPack`、`trySaveGameToSlot`、`loadSaveSlot`、`migrateGameStateModSchema`、`exportEncryptedSave`、`importEncryptedSave`、`snapshotModSaveBucket`、`evaluateV12SysMultiplier`、`checkV12R29InternalBreakthrough` 等真实入口，未仅测内部 helper。
- **多次迁移**：`H02-03` 覆盖了连续 `3` 轮 `Mod OFF -> save -> load -> migrateGameStateModSchema -> Mod ON -> WDCS1 -> Mod OFF -> ON`。
- **测试输入与真实数据结构**：`H02-01`/`H02-02` 为复现 `NEW-AUD3-01`（仅 `defeatedBosses` 无 `flag_v12_anlan_*`）手动赋值是必要条件；`recordV12CombatVictory` 真实击杀路径在 `HARDEN-01` 与本次独立探针 `a02RealKill` 中均已验证。
- **状态来源验证**：同时验证正向（`plotFlags` / `defeatedBosses`）与负向（无实证、缺失参数、`anlanState=false`、混合伪造、非数组、前后空格、非字符串）。
- **独立前置状态**：`H02-02` 为 `3 × 6 = 18` 组场景分别新建独立角色实例，不存在共享污染。
- **小范围覆盖补充**：`stage_xii_realm_harden_02.test.ts` 未直接包含 `inspectSaveSlotBackup` / `recoverSaveSlotFromBackup`（已由本次独立 `a04` 探针补充验证通过）。

### 8.2 隔离沙盒构建、专项测试与双基线全仓测试实测

于 `/tmp/audit04-target`（`e137d22a`）与 `/tmp/audit04-base`（`354c7ee8`）独立运行：

1. **`npm run lint`（`tsc --noEmit`）**：**`0` 错误**（PASS）。
2. **`npx vite build --outDir /tmp/audit04-dist`**：**✓ 1798 modules transformed，`0` 错误**（PASS）。
3. **第十二卷全部 `5` 组专项测试**（`node --import tsx --test src/game/stage_xii_*.test.ts`）：**`44 / 44` PASS，`0` fail，`0` cancelled，`0` skipped**，含：
   - `stage_xii_map_01.test.ts`：`22 / 22` PASS
   - `stage_xii_realm_implement_01_b1.test.ts`：`6 / 6` PASS
   - `stage_xii_realm_implement_01_b2.test.ts`：`6 / 6` PASS
   - `stage_xii_realm_harden_01.test.ts`：`6 / 6` PASS
   - `stage_xii_realm_harden_02.test.ts`：`4 / 4` PASS
4. **全仓测试双基线隔离实测对照**（`node --import tsx --test src/game/*.test.ts`，`51` vs `50` 文件）：
   - **目标 `e137d22a`（`/tmp/audit04-target`）**：总测试 **`563`**、Suites `23`、通过 **`536`**、失败 **`27`**、取消 `0`、跳过 `0`（退出码 `1`）。
   - **基线 `354c7ee8`（`/tmp/audit04-base` 重跑）**：总测试 **`559`**、Suites `22`、通过 **`532`**、失败 **`27`**、取消 `0`、跳过 `0`（退出码 `1`）。
   - **逐条差异比对（`diff -u`）**：两组失败列表 **100% 完全一致**，本批次新增回归为 **`0`**；新增 `4` 项测试全部通过。全仓 `27` 项基线历史遗留失败明细如下（均非本批引入，但依规范不得隐藏或写成 PASS）：
     1. `engine.test.ts` (1): `not ok 243` — `Ascension Gear Chain 4: Guaranteed 1 boss marrow drop across all 8 tiers (Online & Offline) & zero drop in Vanilla`
     2. `stage18Audit.test.ts` (4): `not ok 265, 267, 268, 269` — `Stage 18.1 Test 7`, `Stage 18.2 Test 9`, `Test 10`, `Test 11`
     3. `stage18_3a.test.ts` (1): `not ok 274` — `Stage 18.3-A P1 Test 4`
     4. `stage18_3b1.test.ts` (5): `not ok 278, 279, 280, 281, 282` — `B1-1 Test 3`, `B1-2 Test 4`, `Test 5`, `Test 6`, `Supplement Test 7`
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

## 九、P0–P3 问题分级清单

- **已关闭缺陷**：
  - `NEW-AUD3-01`（原 P2）：**CLOSED** — `migrateModSaveBucket`、 `migrateGameStateModSchema` 与 `toggleModPack` 已形成完整实证上下文闭环，无其他遗漏迁移入口，Fail-Closed 逻辑未放宽。
- **P0 / P1 / P2（本批次新增）**：**无（0 项）**。
- **P3 / 低风险观察项与延后边界**：
  - `AUD4-OBS-01`（P3，既有跨系统反序列化防护）：`saveSystem.ts:697`（`parsePlainSaveJsonDetailed`）通过 `...(data as Partial<GameState>)` 合并存档时，未对 `merged.defeatedBosses` 做顶层 `Array.isArray` 强归一化。虽 `resolveVerifiedV12AnlanState` 与 `migrateModSaveBucket` 均自带 `Array.isArray` 校验从而对 V12 安澜免疫，但建议后续常规加固时在 `saveSystem.ts` 补齐 `defeatedBosses: Array.isArray(data.defeatedBosses) ? data.defeatedBosses.filter((x): x is string => typeof x === 'string') : fallback.defeatedBosses`。
  - 既有延后项：继续保持 `AUD-05`、`AUD-07`、`NEW-AUD3-02`、`NEW-AUD3-03` 原记录，本阶段按只读约束未修改。

---

## 十、最终结论与尚未覆盖的风险

- **最终结论**：**CONDITIONAL PASS**
- **核心判断**：`NEW-AUD3-01` 已彻底关闭，V12 第十二卷所有 `5` 组专项测试（`44 / 44`）及跨系统实证/加密/备份探针全部通过，且相比基线 `354c7ee8` 零新增回归。
- **未覆盖路径与残留风险声明**：
  1. 本阶段未重新运行 Chrome Playwright 桌面/移动浏览器真机 UI E2E（虽 `e137d22a` 对 `src/components/` 与 `src/App.tsx` 为零改动，前序 `AUDIT-03` 已完成该 UI 面真机实测）。
  2. 全仓仍存在上述 `27` 项 Stage 18.x 历史测试失败及按范围延后的 `AUD-05` / `AUD-07`。

本轮只读审计结束，等待后续合并或下一阶段决策。
