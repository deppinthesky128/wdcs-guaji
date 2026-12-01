# Stage 18.3-B-3-1 旧存档迁移与异常保护审计报告 (`B31-04`, `B31-05` & `R1` 修订)

> **测试数据来源**：[`STAGE18_3B3_1_MIGRATION_RESULTS.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_1_MIGRATION_RESULTS.csv)（由 [`stage18_3b3_1_pet_bigint.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_1_pet_bigint.test.ts) 实测生成）

---

## 一、迁移四类溯源与异常处理规则 (`R1-02` & `R1-03`)

旧版或异常输入经 [`deserializePetXpDetailed`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/petXpSystem.ts#L179-L498) 与 [`normalizePetsState`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L199-L316) 严格分类：

1. **精确迁移 / 精确读取 (`precisionProvenance = 'exact'`)**：
   - 规范十进制字符串 (`decimal_string`)、非负安全 `bigint` (`already_bigint`)、安全整数 `0 <= v <= Number.MAX_SAFE_INTEGER` (`safe_integer_number`) 及缺失字段默认值 (`missing_default_zero`)。
   - `legacyPrecisionLost = false`，`precisionRisk = false`。
2. **来源不明的科学计数法字符串 (`precisionProvenance = 'unknown_source_scientific'` 或 `'fractional_truncated'`)**：
   - 先完整解析系数、小数点位置与有符号指数获取真实整数部分（如 `"0e100" → 0n`、`"0.01e61" → 10n**59n`、`"0.1e61" → 10n**60n`、`"1.25e20" → 125000000000000000000n`、`"1e-3" → 0n`、`"1234e-2" → 12n`）。
   - 因文本本身可能精确、无法凭格式反推上游是否经 IEEE-754 导出：**`legacyPrecisionLost = false`**，同时保留 `precisionRisk = true` 并写入 provenance warning（`scientific_string_unknown_provenance` 或 `scientific_string_fraction_truncated`），于 `petXpMigrationSummary.unknownProvenanceCount` 统计。
3. **已确认发生精度损失的旧 `Number` (`precisionProvenance = 'confirmed_number_precision_lost'`)**：
   - 仅限实际类型就是 `number` 且超过 `Number.MAX_SAFE_INTEGER` 的历史值（如 `1e20`）：提取 IEEE-754 浮点当前可读整数，显式标 **`legacyPrecisionLost = true`**、`warning = 'legacy_precision_lost'`，于 `petXpMigrationSummary.confirmedPrecisionLossCount` / `unsafeNumberCount` 与 `getPetXpAnomalyLog()` 留痕。
4. **超限导入钳位 vs 运行时持久化拒绝 (`'clamped_overflow'` vs `'persistence_rejected_overflow'`)**：
   - 外部导入或科学计数法解析若真实数值超过 `MAX_PET_XP_BIGINT = 10n ** 60n`（如 `"1e61"`、`"1.01e60"`）：导入阶段按既定上限钳位至 `10^60` 并记录 `scientific_string_exceeds_max_clamped`；
   - 运行时持久化与导出（`serializePetXp` / `serializeGameStateToJson` / `saveGameToStorage` / `exportEncryptedSave`）：若发现未钳位超限经验（`> 10^60`），**拒绝静默替换成 `10^60`**，保留原运行时状态及既有存档并抛出/返回明确失败结果，异常记录记入 `getPetXpAnomalyLog()` (`strategy = 'persistence_rejected_overflow'`)。

---

## 二、兼容迁移与科学计数法边界实测结果 (`MIG-01..12` + `SCI-01..09`)

以下 **21 / 21** 项用例全部源自 [`STAGE18_3B3_1_MIGRATION_RESULTS.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_1_MIGRATION_RESULTS.csv) 实测输出：

| 用例编号 | 输入原始值 | 迁移策略 | 实测 `BigInt` 结果 | 溯源分类 (`precisionProvenance`) | `legacyPrecisionLost` | 告警码 (`warning_code`) | 结论 |
|---|---|---|---|---|---|---|---|
| `MIG-01` | `0` (`number`) | `safe_integer_number` | `0` | `exact` | `false` | — | `PASS` |
| `MIG-02` | `125` (`number`) | `safe_integer_number` | `125` | `exact` | `false` | — | `PASS` |
| `MIG-03` | `9007199254740991` (`MAX_SAFE_INTEGER`) | `safe_integer_number` | `9007199254740991`（冻结 Lv.99 后归零） | `exact` | `false` | — | `PASS` |
| `MIG-04` | `1e+20` (`number`) | `unsafe_number_legacy_precision_lost` | `100000000000000000000` | `confirmed_number_precision_lost` | **`true`** | `legacy_precision_lost` | `PASS` |
| `MIG-05` | `987.99` (`number`) | `fractional_number_floored` | `987` | `fractional_truncated` | `false` | `legacy_fractional_number_floored` | `PASS` |
| `MIG-06` | `"1.25e20"` (`string`) | `scientific_string_migration` | `125000000000000000000` | `unknown_source_scientific` | **`false`** | `scientific_string_unknown_provenance` | `PASS` |
| `MIG-07` | `"10^30+1"` 十进制串 | `decimal_string` | `1000000000000000000000000000001` | `exact` | `false` | — | `PASS` |
| `MIG-08` | `NaN/±Infinity/-999/-1n` | `invalid_reset_zero` | `0` | `sanitized_invalid` | `false` | `invalid_negative_number` | `PASS` |
| `MIG-09` | `null / "" / "corrupt_abc" / [] / {}` | `invalid_reset_zero` | `0` | `sanitized_invalid` | `false` | `invalid_non_decimal_string` | `PASS` |
| `MIG-10` | `undefined` / 空 `pets` | `missing_default_zero` | `0` | `exact` | `false` | `missing_xp_field_default_zero` | `PASS` |
| `MIG-11` | `45 + "120" + 错位qilin` | `mixed_migration_with_purge` | `45\|120` | `exact` | `false` | — | `PASS` |
| `MIG-12` | `WDCS1` + `localStorage` 二次往返 | `decimal_string` | `45\|120` | `exact` | `false` | — | `PASS` |
| `SCI-01` | `"0e100"` | `scientific_string_migration` | `0` | `unknown_source_scientific` | `false` | `scientific_string_unknown_provenance` | `PASS` |
| `SCI-02` | `"0.01e61"` | `scientific_string_migration` | `10^59` | `unknown_source_scientific` | `false` | `scientific_string_unknown_provenance` | `PASS` |
| `SCI-03` | `"0.1e61"` | `scientific_string_migration` | `10^60` | `unknown_source_scientific` | `false` | `scientific_string_unknown_provenance` | `PASS` |
| `SCI-04` | `"1.25e20"` | `scientific_string_migration` | `125000000000000000000` | `unknown_source_scientific` | `false` | `scientific_string_unknown_provenance` | `PASS` |
| `SCI-05` | `"1e61"` | `clamped_overflow` | `10^60`（钳位） | `clamped_overflow` | `false` | `scientific_string_exceeds_max_clamped` | `PASS` |
| `SCI-06` | `"1e-3"` | `scientific_string_migration` | `0` | `fractional_truncated` | `false` | `scientific_string_fraction_truncated` | `PASS` |
| `SCI-07` | `"1234e-2"` | `scientific_string_migration` | `12` | `fractional_truncated` | `false` | `scientific_string_fraction_truncated` | `PASS` |
| `SCI-08` | `"00.010e61"` | `scientific_string_migration` | `10^59` | `unknown_source_scientific` | `false` | `scientific_string_unknown_provenance` | `PASS` |
| `SCI-09` | `"1.01e60"` | `clamped_overflow` | `10^60`（钳位） | `clamped_overflow` | `false` | `scientific_string_exceeds_max_clamped` | `PASS` |

---

## 三、R1-03 超限持久化保护与 R1.1 / R1.1.1 非退化确认

- **超限专项 (`B31-R1-OVERFLOW-01..07`) 全部通过**：
  1. `addPetXp` 注入 `10n**60n + 95n`（由 `10n**60n - 5n + 100n`）及浮点 `1e65`：均返回 `clamped = true`、记录 `clamped_overflow` 审计条目并安全钳位至 `MAX_PET_XP_BIGINT`。
  2. `setPetXpBigInt` 注入 `10n**60n + 999n`：返回 `clamped = true`、`requestedXp = 10n**60n + 999n` 并写入告警日志。
  3. `serializePetXp` 与 `serializeGameStateToJson` 遇运行时超限值 `10n**60n + 12345n`：抛出 `PetXpPersistenceOverflowError`（拒绝静默改写为 `10^60`），不篡改运行时对象。
  4. `saveGameToStorage` 返回 `false`、`trySaveGameToStorage` 返回明确 `{ ok: false, reason }`，原 `localStorage` 正常存档完好无损。
  5. `exportEncryptedSave` 抛出 `PetXpPersistenceOverflowError`、`exportEncryptedSaveDetailed` 返回 `{ ok: false, reason }`，[`ProgressionViews.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/ProgressionViews.tsx#L569-L586) 捕获并向玩家提示失败原因。
  6. `getPetXpAnomalyLog()` 完整留存 `persistence_rejected_overflow` 原始值与上限 `10^60`。
  7. 正常合法超安全大数 `1e40 + 1`（`10n**40n + 1n`）导出、存储与 `WDCS1.` 加解密往返完全正常。
- **R1.1 / R1.1.1 非退化 & Chrome E2E**：`10 / 10` 原历史防线测试及 `google-chrome` 实机加载旧 `localStorage` 存档均通过（`0` 运行时异常、`0` console error）。
