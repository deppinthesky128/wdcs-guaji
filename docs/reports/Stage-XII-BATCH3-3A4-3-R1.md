# Stage XII-BATCH3-3A4-3-R1｜阶段解析异常输入收敛与在线离线生产链路回归交付报告

## 一、Git 与基线核验

- 仓库：`deppinthesky128/wdcs-guaji`
- 实施分支：`test/xii-batch3-3a4-3-r1`
- 固定父分支：`test/xii-batch3-3a4-3`
- 固定父提交：`6446f120361dbcf11369bf2aceee257f6f9b2a6d`
- 固定设计基线：`d2bdec3087c11b54e559e91be7cb7d9e3514ff00`
- 变更边界核对：
  - 未修改十三阶抗蚀数值、0.85 上限、主动抗蚀四槽位及 `Volume12View`；
  - 未新增存档字段，未修改 Schema9、WDCS1、六槽位及 V11 抗蚀体系；
  - 未修改历史报告、`OfflineReport`（D04）、`main` 或 CSV，未启动 `3A4-4`。

---

## 二、R1-A：非法非空 `r29StageId` 收敛

- 修改文件：[volume12WorldData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts)
- 在 [`StructuredV12R29StageResolution`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts#L304-L316) 增设 `'invalid_stage_id_fallback'` 来源枚举，并在 [`resolveStructuredV12R29Stage`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts#L318-L448) 明确区分「缺失 `r29StageId`」与「非空非法 `r29StageId`」：
  1. `r29StageId` 缺失（`undefined` / `null` / `''`）且 `r29InternalTier` 合法（`0..10`）：保留合法旧档兼容，返回 `ok: true, source: 'tier_only'`。
  2. `r29StageId` 合法且 `r29InternalTier` 缺失或非法：通过 `r29StageId` 精确恢复（`ok: true, source: 'stage_id_fallback'`）。
  3. `r29StageId` 非空但不属于规范表 `VOLUME12_R29_CANONICAL_STAGES`（含 `'invalid_stage_id'`、`'   '`、非字符串对象/数值等），即使 `r29InternalTier` 合法（如 `tier = 5`）或缺失/非法：一律返回 `{ ok: false, conflict: false, source: 'invalid_stage_id_fallback', stageDef: VOLUME12_R29_CANONICAL_STAGES[0], jidaoSubStage: 'none' }`，被动抗蚀安全返回 `0`，不得静默当作缺失放行 `tier_only`。
  4. `r29InternalTier` 与 `r29StageId`（含 `tier === 10` 的 `jidaoSubStage`）均合法但互相矛盾：继续维持 `ok: false, conflict: true, source: 'conflict_fallback'`。
  5. 两项均缺失：继续维持 `ok: false, conflict: false, source: 'missing_fallback'`。
- [`cloneVolume12State`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L3068-L3100) 对「合法 `tier` + 非法非空 `r29StageId`」安全归一至基础态（`r29InternalTier = 0`、`r29StageId = 'r29_xiandi_internal'`、`jidaoSubStage = 'none'`），不授予高阶被动抗蚀。

---

## 三、R1-B：在线与离线生产入口等价性测试

- 修改文件：[stage_xii_batch3_3a4.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xii_batch3_3a4.test.ts)
- 新增用例：
  - `3A4-3-R1-01`（R1-A）：验证 `r29StageId` 为 `undefined`/`null`/`''` 时的旧档 `tier_only` 兼容，以及 `'invalid_stage_id'`、`'r29_jidao_fake'`、`'   '`、`123`、`{ id: 'r29_jidao_deep' }` 等非法非空输入在“合法 `tier=5`”和“缺失 `tier`”两种条件下均返回 `ok: false, source: 'invalid_stage_id_fallback'`、被动抗蚀 `0`，且 `cloneVolume12State` 安全归一至基础态。
  - `3A4-3-R1-02`（R1-B）：通过真实生产入口对照 `advanceGame`（`120` 步 × `0.5s` 推进，共 `60s` 墙钟暴露窗口）与 `calculateAndApplyOfflineProgress`（相同 `60s` 独立窗口 `[WINDOW_START, WINDOW_END]`），在 `xii_m24_primordial_ultimate_altar`、起点侵蚀 `10`（未触及 `60`/`100` 边界）及相同功法/研究下验证 5 档组合：
    1. 仙帝锚点 `order 0`（总抗蚀 `0.10`）
    2. 半步祭道五重 `order 5`（总抗蚀 `0.35`）
    3. 半步祭道九重 `order 9`（总抗蚀 `0.55`）
    4. 祭道深耕 `order 12`（总抗蚀 `0.70`）
    5. 祭道深耕 + `tech_immortal_sutra` 叠加封顶（`0.85`）
- 差异与等价说明：两条生产链均未修改公式，共用同一 `settleV12CorruptionExposure` 与 `getV12CorruptionResistance`；在严格一致的 `60s` 暴露窗口下，`advanceGame` 因每步拆分为 `<= 0.2s` 子步（每子步执行 `toFixed(4)` 舍入）与离线单次结算仅存在微小子步累计舍入差（`<= 0.025`，相对速率差 `< 0.5%`），各档相对 `order 0` 的抗蚀衰减比例均精确符合 `(1 - R_stage) / (1 - 0.10)`。

---

## 四、改动文件与验证结果

### 4.1 改动文件统计（相对 `6446f120361dbcf11369bf2aceee257f6f9b2a6d`）

- `src/game/data/volume12WorldData.ts`（`resolveStructuredV12R29Stage` 非法非空 `r29StageId` 收敛）
- `src/game/stage_xii_batch3_3a4.test.ts`（新增 `3A4-3-R1-01`、`3A4-3-R1-02`）
- `docs/reports/Stage-XII-BATCH3-3A4-3-R1.md`（本报告）

### 4.2 验证矩阵

| 检查项 | 命令 | 结果 |
|---|---|---|
| TypeScript 编译检查 | `npm run lint`（`tsc --noEmit`） | PASS（0 error） |
| 生产构建 | `npm run build`（`vite build`） | PASS |
| 3A4 专项测试套 | `node --import tsx --test src/game/stage_xii_batch3_3a4.test.ts` | PASS（26 tests / 4 suites：26 pass, 0 fail） |
| V11 & V12 全量测试套 | `node --import tsx --test src/game/stage_xii_*.test.ts src/game/stage_xi17_*.test.ts` | PASS（286 tests / 32 suites：286 pass, 0 fail） |
| 全仓 `npm test` 对照 | `npm test` vs 父提交 `6446f120` | 405 tests：378 pass, 27 fail（与父提交 27 项既有失败逐项完全一致，`exact_equal: True`，新增失败为 0） |
