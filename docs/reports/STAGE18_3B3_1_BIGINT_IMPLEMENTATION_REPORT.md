# Stage 18.3-B-3-1 BigInt 宠物经验架构实施报告 (`B31-02`, `B31-03` & `R1` 修订)

> **分支与基线**：`test/stage18-3b1-v2-real-progression`（基于 `8025d69` 执行 `Stage 18.3-B-3-1-R1` 修订）  
> **实施范围**：仅完成 `BigInt` 宠物经验内部数据架构、集中接口、十进制持久化、旧存档兼容迁移、科学计数法解析边界修正及超限持久化拒绝保护；严格冻结经验公式、`MAX_PET_LEVEL = 99`、50% 经验比例、`petScale`、B-3-2 成长规则与特型 Boss 奖励。

---

## 一、核心数据类型与版本设计

### 1.1 [`src/game/types.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L782-L833)
- `PetInstance.xp` 升级为运行时 **`bigint`**（[`PetInstance`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L827-L832)）。
- 新增迁移与溯源审计类型：
  - [`PetXpMigrationStrategy`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L782-L792)：包含 `already_bigint`、`decimal_string`、`safe_integer_number`、`unsafe_number_legacy_precision_lost`、`fractional_number_floored`、`scientific_string_migration`、`missing_default_zero`、`clamped_overflow`、`persistence_rejected_overflow`、`invalid_reset_zero`。
  - [`PetXpPrecisionProvenance`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L794-L800)：精确区分 `exact`、`unknown_source_scientific`、`fractional_truncated`、`confirmed_number_precision_lost`、`clamped_overflow`、`sanitized_invalid`。
  - [`PetXpMigrationRecord`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L802-L814) 与 [`PetXpMigrationSummary`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L816-L826)（含 `confirmedPrecisionLossCount` 与 `unknownProvenanceCount` 分类计数）。
- 在 [`GameState`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts) 顶层增加可选字段 `petXpFormatVersion?: number` 与 `petXpMigrationSummary?: PetXpMigrationSummary`：
  - 保持 `state.pets` 仍严格为 `{ owned, activePetId }` 两键结构，完全兼容既有 `R1.1.1` 对 `state.pets` 的深相等校验。

---

## 二、集中化 BigInt 宠物经验系统 ([`src/game/systems/petXpSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/petXpSystem.ts))

| 导出符号 | 职责 | R1 加固与约束 |
|---|---|---|
| `CURRENT_PET_XP_FORMAT_VERSION` | `= 1` | 标记采用十进制整数字符串持久化的格式版本 |
| `MAX_PET_XP_DECIMAL_DIGITS` / `MAX_PET_XP_BIGINT` | `80` 位 / `10n ** 60n` | 业务合法宠物经验上界；拒绝静默越界扩展 |
| `PetXpPersistenceOverflowError` | 超限持久化拒绝异常类 | 携带未截断 `rawRepresentation` 与 `maxAllowed` |
| `getPetXpBigInt(pet)` | 安全读取宠物当前经验为 `bigint` | 非法格式经 `deserializePetXp` 清洗，永不产生 `NaN` |
| `setPetXpBigInt(pet, xp, auditSink?)` | 统一写入 `bigint` | 拦截非 `bigint`、负值归零、超上限钳位并留痕 `requestedXp` 与 `getPetXpAnomalyLog()` |
| `addPetXp(pet, delta, auditSink?)` | 统一增量写入 | 大数/超限 `delta`（包括 `1e65` 等超限 `number`）必然记录异常日志与 `requestedXp` |
| `subtractPetXp(pet, delta, auditSink?)` | 统一扣减 | 不足扣减时安全归零并写入异常告警 |
| `comparePetXp(a, b)` | 统一比较（`-1 \| 0 \| 1`） | 支持 `PetInstance`、`bigint`、十进制字符串及数字统一比对 |
| `serializePetXp(xp, auditSink?)` | 规范十进制字符串序列化 | 对超过 `MAX_PET_XP_BIGINT` 的输入写入 `persistence_rejected_overflow` 日志并抛出 `PetXpPersistenceOverflowError`，拒绝静默截断为 `10^60` |
| `validatePetXpPersistence(owned, context)` | 存盘前无副作用检查 | 在不改动运行时状态前提下检验是否包含超限宠物经验 |
| `deserializePetXp(value, auditSink?)` / `deserializePetXpDetailed` | 反序列化与迁移分析 | 先按系数/小数点/有符号指数求真实整数部分后再判上限；严格区分精确字符串、未知来源科学计数法与确认精度损失旧 `Number` |
| `formatPetXpCompact(xpInput)` | UI 纯 `BigInt` 紧凑格式化 | 纯 `BigInt` 整数除法/切片格式化 `万` / `亿` / `a.bc×10^e` |
| `getPetXpAnomalyLog()` / `clearPetXpAnomalyLog()` | 运行时审计日志（最多 200 条） | 记录 `timestamp`、`context`、`rawRepresentation`、`strategy`、`warning` 及 `maxAllowed` |

[`src/game/systems/questSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts) 重新导出上述全部基础设施符号。

---

## 三、R1 关键修订说明 (`R1-01` ~ `R1-03`)

1. **`R1-01` 科学计数法真实整数解析 ([`parseScientificIntegerString`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/petXpSystem.ts#L98-L173))**：
   - 修复此前因 `exp > 60` 先行截断导致的 `"0e100"` / `"0.01e61"` / `"0.1e61"` 误判，以及负指数（如 `"1e-3"`）不支持问题。
   - 改为先定位非零数字与移位小数点 `decPos = intPart.length + exp`：零系数恒得 `0n`；全落在小数部分（`decPos <= firstNonZero`，如 `"1e-3"`）按整数规则截断得 `0n`；`"0.01e61"` 准确得 `10n ** 59n`；`"0.1e61"` 准确得 `10n ** 60n`；`"1e61"` / `"1.01e60"` 在求得真实超限整数后按 `MAX_PET_XP_BIGINT` 钳位并明确记录。
2. **`R1-02` 精确风险 vs 已确认精度损失语义区分**：
   - 科学计数法字符串文本本身可能精确，`legacyPrecisionLost` 不再因数值超过 `Number.MAX_SAFE_INTEGER` 而误设为 `true`，而是保留 `precisionRisk = true` 并赋 `precisionProvenance = 'unknown_source_scientific'`（告警码 `scientific_string_unknown_provenance` / 截断小数部分时 `scientific_string_fraction_truncated`）。
   - 仅当输入为超过 `Number.MAX_SAFE_INTEGER` 的实际 JS `number` 时，才记 `legacyPrecisionLost = true`（`precisionProvenance = 'confirmed_number_precision_lost'`、`warning = 'legacy_precision_lost'`）。
3. **`R1-03` 超限经验持久化 Fail-Closed 保护 ([`saveSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L267-L384))**：
   - 保留 `saveGameToStorage(state): boolean` 与 `exportEncryptedSave(state): string` 现有签名兼容，并补充返回结构化结果的 `trySaveGameToStorage`、`getLastSaveFailureReason`、`exportEncryptedSaveDetailed`。
   - 若运行时出现 `xp > MAX_PET_XP_BIGINT`：
     - `serializePetXp` / `serializeGameStateToJson` 拒绝静默替换成 `10^60`，直接记录异常日志并抛出 `PetXpPersistenceOverflowError`；
     - `saveGameToStorage` / `trySaveGameToStorage` 存前校验失败即返回 `false` / `{ ok: false, reason }`，原 `localStorage` 存档与运行时 `state` 均完整保留不被破坏；
     - `exportEncryptedSave` 拒绝生成伪正常密文，`ProgressionViews.tsx` 在导出界面捕获后展示明确失败提示，防止用户误以为数据完整保存。

---

## 四、冻结条款与上游边界核对

- **冻结项零改动核对**：`MAX_PET_LEVEL = 99`、`xpForPetLevel(level)`（`floor(120 * level^1.65 + level * 40)`）、50% 杀怪经验折算比例、特型 Boss 奖励（含 `special_boss_copper_coffin_lord` 保持默认 `5.00e19` 方案 A 口径）、`petScale`、`PETS` 基础属性、`computeDerivedStats`、Mod 境界锁方案 B 及 V11 原著规则均**零改动**。
- **上游 `MonsterDefinition.xpReward: number` 诚实边界**：`grantActivePetXp` 入口接收的 `monsterXpPerKill` 仍为上游 `number`；若配置超过 `Number.MAX_SAFE_INTEGER`，进入 `Math.floor(monsterXpPerKill * 0.5)` 前即受原生 `Number` 精度位限制，留待后续 B-3-2 / B-3-4 统筹。
