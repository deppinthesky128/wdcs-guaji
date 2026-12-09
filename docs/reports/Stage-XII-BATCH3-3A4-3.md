# Stage XII-BATCH3-3A4-3｜R29 十三阶境界被动抗蚀与抗蚀上限实施交付报告

## 一、Git 与基线核验

- 仓库：`deppinthesky128/wdcs-guaji`
- 实施分支：`test/xii-batch3-3a4-3`
- 固定源码父提交：`eff2a6a6d9359a4e6f7e02d06b2db21de5e4cc6c`（`test/xii-batch3-3a4-2-r1`）
- 固定设计基线：`d2bdec3087c11b54e559e91be7cb7d9e3514ff00`（`test/xii-batch3-3a4-design-01`）
- 前置只读审计基线：`5ded1f1d9f2d726c3f99b62c8dd3c508dbbdbf21`（`test/xii-batch3-3a4-3-audit-01`，结论：`CONDITIONAL PASS`）
- 不变量核对：
  - `main` 未修改、未合并；
  - `package.json`、`vite.config.ts`、V11 抗蚀上限（`0.50`）、`OfflineReport`（D04）、Schema9 / WDCS1 / 六槽位存储与加密体系均未改动；
  - `REALMS.length === 30` 与 R29 内部 13 阶结构保持不变；
  - 未在 `Volume12State` 写入任何独立持久化抗蚀字段（`passiveCorruptionResist` 仅存在于静态规范表并在运行时计算）。

---

## 二、核心实施清单

### 2.1 R29 十三阶被动抗蚀规范表与统一结构化解析器（P1-02）

- 文件：[volume12WorldData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts)
- 在 `Volume12R29CanonicalStageDef` 增加必填只读字段 `readonly passiveCorruptionResist: number`。
- 在 `VOLUME12_R29_CANONICAL_STAGES`（共 13 阶，严格按 `R(order) = 0.10 + 0.05 * order`，`order = 0..12`）逐项配置：
  - `order = 0`（`r29_xiandi_internal`，仙帝三个内部子阶段 `entry` / `refined` / `peak` 共用）：`0.10`
  - `order = 1..9`（`r29_half_jidao_1` 至 `r29_half_jidao_9`）：`0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.45, 0.50, 0.55`
  - `order = 10`（`r29_jidao_initial`，祭道初成）：`0.60`
  - `order = 11`（`r29_jidao_steady`，祭道稳固）：`0.65`
  - `order = 12`（`r29_jidao_deep`，祭道深耕）：`0.70`
- 旧 11 阶占位表 `VOLUME12_R29_INTERNAL_TIERS` 保持隔离，不添加也不读取任何被动抗蚀数值。
- 新增并导出纯函数 `resolveStructuredV12R29Stage`，由 `v12ScalingSystem.ts` 的 `resolveV12CanonicalStageDef` 与 `volume12System.ts` 的 `resolveCanonicalStageDef` / `cloneVolume12State` / `resolveV12R29StageFromStructuredInput` 共同调用：
  1. `r29InternalTier` 缺失、`null`、`undefined`、`NaN`、非整数或越界（`< 0 || > 10`），但 `r29StageId` 合法时：通过 `r29StageId` 精确恢复对应阶段（不再跌回 `tier = 0`），并在 `cloneVolume12State` 中同步回写修复后的 `r29InternalTier = stageDef.tier`；
  2. 两项同时缺失或无效（即使残留 `jidaoSubStage = 'deep'`）时：`ok = false`、`source = 'missing_fallback'`，被动抗蚀安全返回 `0`（不默认给予 `0.10`）；
  3. `r29InternalTier`（`0..10`）与 `r29StageId` 同时合法但互相矛盾（或 `tier === 10` 下 `jidaoSubStage` 与 `r29StageId` 互相矛盾）时：`ok = false`、`conflict = true`、`source = 'conflict_fallback'`，拒绝高阶并统一安全回退到基础态，被动抗蚀安全返回 `0`（绝不静默取高阶）。

### 2.2 统一解析器接入：`v12ScalingSystem.ts` & `volume12System.ts`

- [v12ScalingSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/v12ScalingSystem.ts)：
  - `resolveV12CanonicalStageDef(state)` 委托给 `resolveStructuredV12R29Stage`，并暴露 `resolutionOk` 与 `resolutionConflict`。
- [volume12System.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts)：
  - 将 `V12_CORRUPTION_RESIST_CAP` 从 `0.75` 上调至 `0.85`。
  - `resolveCanonicalStageDef`、`cloneVolume12State`、`resolveV12R29StageFromStructuredInput` 统一透传原始字段至 `resolveStructuredV12R29Stage`。
  - 新增并导出纯函数 `getV12PassiveRealmResistance(state)`（**P1-01 四项准入门禁**）：同时满足 `isModEnabled(state, 'perfect_zhetian')`、`state.realmIndex === 29`、`state.stage === 'immortal'`、`typeof state.volume12?.enteredAt === 'number' && Number.isFinite(enteredAt) && enteredAt > 0` 且 `resolveV12CanonicalStageDef(state).resolutionOk === true`，否则返回 `0`。
  - 新增并导出独立主动抗蚀纯函数 `getV12ActiveCorruptionResistance(state)`：完整保留四个互斥槽位（`0.25 + 0.25 + 0.20 + 0.05`，最大 `0.75`），且不前置截断。
  - 更新 `getV12CorruptionResistance(state)`：`Math.max(0, Math.min(V12_CORRUPTION_RESIST_CAP, Number((passive + active).toFixed(4))))`，确保先加后统一在 `0.85` 封顶，且在线/离线通过 `settleV12CorruptionExposure` 共用同一权威总抗蚀率。
  - 收紧 `purifyV12CorruptionSafely(state, amount, now)`（**P2-03 / E19**）：`amount` 为非数字、`NaN`、`±Infinity` 或 `< 0` 时返回 `{ ok: false, value: cur, message: '净蚀数值非法，须为非负有限数值。' }`，对 `v12Corruption` 与 `lastActionNote` 零修改；合法 `0` 仍安全返回 `{ ok: true }`。

### 2.3 UI 拆分明细与已有测试夹具同步（P2-01 & P2-02）

- [Volume12View.tsx](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/Volume12View.tsx)：
  - 使用独立纯函数分别读取 `getV12PassiveRealmResistance(state)`、`getV12ActiveCorruptionResistance(state)`、`getV12CorruptionResistance(state)` 与 `V12_CORRUPTION_RESIST_CAP`（不以 `total - passive` 反推主动抗蚀）。
  - 在侵蚀监测卡片中新增 `data-testid="v12-resistance-breakdown"` 明细条，实时展示：`境界被动 X% + 功法先贤主动 Y% → 合并总抗蚀 Z%（上限 85%[ · 已触达封顶]）`。
- [stage_xii_map_01.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_map_01.test.ts)（**P2-01**）：
  - 第 480 行上限断言由 `<= 0.75` 更新为 `<= 0.85`，保留原断言意图。
- [stage_xii_realm_implement_01_b1.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_realm_implement_01_b1.test.ts)（**P1-02 跨字段冲突收敛连带夹具同步**）：
  - 原 `B1-TEST-05` 第 386 行使用 `{ ...createDefaultVolume12State(), r29InternalTier: 3, jidaoSubStage: 'deep' }` 测“tier < 10 时伪造 jidaoSubStage 清洗”，但因 `createDefaultVolume12State()` 默认带 `r29StageId: 'r29_xiandi_internal'`，在 P1-02 启用 `r29InternalTier` 与 `r29StageId` 跨字段冲突拒绝后构成真矛盾，导致合法阶层 3 测试误入 `conflict_fallback`。已在其输入夹具补齐 `r29StageId: 'r29_half_jidao_3'`，原测试全部断言（`sanitized.jidaoSubStage === 'none'`、`sanitized.r29StageId === 'r29_half_jidao_3'` 等）零放宽、零删除。
- [stage_xii_batch3_3a4.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a4.test.ts)：
  - 新增 `Stage XII-BATCH3-3A4-3` 测试套件（`3A4-3-01` 至 `3A4-3-07`），覆盖 13 阶静态表与仙帝三子阶段共用 / 祭道三阶段独立、P1-01 四项准入门禁与 V11 隔离、P1-02 双解析器与 `cloneVolume12State` 缺省恢复及冲突回退一致性、四互斥槽位与 `0.85` 单次封顶、在线/离线暴露对齐与离线 `60` 封顶/高起点保真/在线 `100` 锁档、E19 非法净蚀零副作用、以及 `Volume12View` SSR 明细渲染与突破实时刷新。

---

## 三、改动文件统计

相对固定源码父提交 `eff2a6a6d9359a4e6f7e02d06b2db21de5e4cc6c`，仅修改以下 7 个既有源码/测试文件并新增本报告：

- `src/game/data/volume12WorldData.ts`
- `src/game/systems/v12ScalingSystem.ts`
- `src/game/systems/volume12System.ts`
- `src/components/Volume12View.tsx`
- `src/game/stage_xii_map_01.test.ts`
- `src/game/stage_xii_realm_implement_01_b1.test.ts`
- `src/game/stage_xii_batch3_3a4.test.ts`
- `docs/reports/Stage-XII-BATCH3-3A4-3.md`（本交付报告）

---

## 四、验证矩阵与实测结果

| 验证项 | 命令 / 路径 | 实际结果 | 备注 |
|---|---|---|---|
| TypeScript 编译检查 | `npm run lint` (`tsc --noEmit`) | PASS（0 error） | 全部源码与测试无类型错误 |
| 生产构建 | `npm run build` (`vite build`) | PASS | 产物 `dist/` 构建成功 |
| 3A4 专项测试套 | `node --import tsx --test src/game/stage_xii_batch3_3a4.test.ts` | PASS（24 tests / 4 suites：24 pass, 0 fail） | 含 `3A4-3-01..07` 全部通过 |
| V11 & V12 全量测试套 | `node --import tsx --test src/game/stage_xii_*.test.ts src/game/stage_xi17_*.test.ts` | PASS（284 tests / 32 suites：284 pass, 0 fail） | 含 `B1-TEST-05`、`stage_xii_map_01` 等全部通过 |
| 仓库全量 `npm test` 回归对照 | `npm test` vs 基线 `eff2a6a6` | 405 tests：378 pass, 27 fail（与基线 `eff2a6a6` 逐项比对 `exact_equal: True`，0 新增失败） | 27 项失败均为父提交 `eff2a6a6` 既有前置基线失败（`Ascension Gear Chain 4`、`Stage 18.*`、`B32/B33/B34/B35`、`R4-GATE-06` 等） |
| 真实 Chromium Playwright UI 验证 | `vite preview` + Playwright Headless Chromium 加载加密槽位并实操突破 | PASS（0 pageerror） | `slot_1` 半步一重→二重突破前后从 `境界被动 15% + 功法先贤主动 25% → 合并总抗蚀 40%（上限 85%）` 实时刷新为 `境界被动 20% + 功法先贤主动 25% → 合并总抗蚀 45%（上限 85%）`；`slot_2` 祭道深耕+全主动槽位渲染 `境界被动 70% + 功法先贤主动 75% → 合并总抗蚀 85%（上限 85% · 已触达封顶）` |
