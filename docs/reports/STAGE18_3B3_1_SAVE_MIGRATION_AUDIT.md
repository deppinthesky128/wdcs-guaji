# Stage 18.3-B-3-1 旧存档迁移与异常保护审计报告 (`B31-04` & `B31-05`)

> **测试数据来源**：[`STAGE18_3B3_1_MIGRATION_RESULTS.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_1_MIGRATION_RESULTS.csv)（由 [`stage18_3b3_1_pet_bigint.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_1_pet_bigint.test.ts) 实测生成）

---

## 一、迁移策略与数据识别规则

旧版或异常输入经 [`deserializePetXpDetailed`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/petXpSystem.ts#L102-L390) 与 [`normalizePetsState`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L199-L312) 分类处理：

1. **规范十进制字符串 (`decimal_string`)** / **原生非负安全整数 (`bigint`)**：无损转入或保持 `bigint` 精度，`legacyPrecisionLost = false`，不重复迁移。
2. **安全旧 `Number` (`0 <= v <= Number.MAX_SAFE_INTEGER`, `safe_integer_number`)**：无损转为精确 `BigInt(v)`，`legacyPrecisionLost = false`。
3. **小数值旧 `Number` (`fractional_number_floored`)**：向下取整 `BigInt(Math.floor(v))`，标记 `precisionRisk = true` 并记录异常告警。
4. **超安全整数旧 `Number` (`v > Number.MAX_SAFE_INTEGER`, `unsafe_number_legacy_precision_lost`)**：
   - 如实提取当前 IEEE-754 浮点数可精确表达的整数值 `BigInt(Math.floor(v))`；
   - **显式标记** `exceedsSafeInteger = true`、`precisionRisk = true`、`legacyPrecisionLost = true`，`warning = 'legacy_precision_lost'`；
   - 在 `state.petXpMigrationSummary`（`unsafeNumberCount`、`precisionRiskCount`、`records[*].legacyPrecisionLost`）与运行时 `getPetXpAnomalyLog()` 留痕。绝不伪造已丢失的低位精度。
5. **科学计数法字符串 (`scientific_string_migration`)**：支持正指数格式解析；若解析值超过 `MAX_SAFE_INTEGER`，显式标记 `legacyPrecisionLost = true` 与 `warning = 'legacy_precision_lost'`。
6. **缺省字段 (`missing_default_zero`)**：兼容未写入 `xp` 的极早期宠物对象，默认 `0n`。
7. **非法值与越界值清洗 (`invalid_reset_zero` / `clamped_overflow`)**：
   - 对 `NaN`、`Infinity`、`-Infinity`、负数字/负 `bigint`、`null`、空字符串、非数字字符串、数组、对象一律清洗为 `0n`；对超过 `10^60`（或超 80 位数字字符串）钳位至 `MAX_PET_XP_BIGINT = 10n ** 60n`，全部写入 `getPetXpAnomalyLog()`。
8. **版本识别防重复与幂等性**：
   - 已持久化的新存档携带 `petXpFormatVersion = 1`；再次导入时各宠物 `xp` 已是规范十进制字符串，不会再次触发数字降级/告警或数值漂移。

---

## 二、12 类兼容与异常迁移实测结果 (`MIG-01` ~ `MIG-12`)

以下数据全部来自 `STAGE18_3B3_1_MIGRATION_RESULTS.csv` 实测输出（**12 / 12 通过**）：

| 用例编号 | 测试场景 | 输入原始值 | 迁移策略 | 实测 `BigInt` 十进制结果 | 超安全范围 | `legacyPrecisionLost` | 异常日志 | 重复归一化幂等 | 通过 |
|---|---|---|---|---|---|---|---|---|---|
| `MIG-01` | 旧版数字 `xp = 0` | `0` | `safe_integer_number` | `0` | `false` | `false` | `false` | `true` | `PASS` |
| `MIG-02` | 旧版安全整数 `xp = 125` | `125` | `safe_integer_number` | `125` | `false` | `false` | `false` | `true` | `PASS` |
| `MIG-03` | 边界 `Number.MAX_SAFE_INTEGER` | `9007199254740991` | `safe_integer_number` | `9007199254740991`（注：冻结 Lv.99 结算后归零） | `false` | `false` | `false` | `true` | `PASS` |
| `MIG-04` | 超安全旧数字 `1e20` | `1e+20` | `unsafe_number_legacy_precision_lost` | `100000000000000000000` | `true` | `true` | `true` | `true` | `PASS` |
| `MIG-05` | 旧版小数值 `987.99` | `987.99` | `fractional_number_floored` | `987` | `false` | `false` | `true` | `true` | `PASS` |
| `MIG-06` | 科学计数法字符串 `1.25e20` | `1.25e20` | `scientific_string_migration` | `125000000000000000000` | `true` | `true` | `true` | `true` | `PASS` |
| `MIG-07` | 规范十进制大数字符串 `10^30+1` | `1000000000000000000000000000001` | `decimal_string` | `1000000000000000000000000000001` | `true` | `false` | `false` | `true` | `PASS` |
| `MIG-08` | `NaN / ±Infinity / -999 / -1n` | `NaN,Infinity,-Infinity,-999,-1n` | `invalid_reset_zero` | `0` | `false` | `false` | `true` | `true` | `PASS` |
| `MIG-09` | `null / "" / "corrupt_abc" / [] / {}` | `corrupt_abc` | `invalid_reset_zero` | `0` | `false` | `false` | `true` | `true` | `PASS` |
| `MIG-10` | 缺失 `xp` 字段及空 `pets` 桶 | `undefined` | `missing_default_zero` | `0` | `false` | `false` | `true` | `true` | `PASS` |
| `MIG-11` | 多宠混合旧数/新串+错位键清除 | `45 + "120" + corrupted_qilin` | `mixed_migration_with_purge` | `45\|120` | `false` | `false` | `false` | `true` | `PASS` |
| `MIG-12` | 二次 `WDCS1.` + `localStorage` 往返 | `WDCS1_roundtrip` | `decimal_string` | `45\|120` | `false` | `false` | `false` | `true` | `PASS` |

---

## 三、R1.1 / R1.1.1 历史键名与类型防线非退化确认

- `normalizePetsState` 依旧严格校验 `typeof rawPet.id === 'string' && rawPet.id === key && Object.prototype.hasOwnProperty.call(PETS, key)`，如 `MIG-11` 中 `pet_flame_qilin` 内部错误指向其他 ID 时直接删除脏条目并将悬空 `activePetId` 清零。
- 非字符串类型 `activePetId`（如数组、数字、普通对象）及空字符串、`Object.prototype` 键继续由 `normalizePetsState` 清零；`setActivePet(state, null)` 撤回及幂等行为全部保持原测试 `10 / 10` 通过。
- 实机 Chrome Headless E2E 验证表明：浏览器读取不含 `petXpFormatVersion` 的旧版 `localStorage` JSON 存档后自动完成 `BigInt` 迁移、正常展示灵兽面板等级与紧凑经验，并以规范 `WDCS1.` 密文及 `"petXpFormatVersion": 1`、十进制字符串 `"xp"` 落盘（无 `TypeError: Do not know how to serialize a BigInt` 异常）。
