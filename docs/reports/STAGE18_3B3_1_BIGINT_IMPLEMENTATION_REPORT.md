# Stage 18.3-B-3-1 BigInt 宠物经验架构实施报告 (`B31-02` & `B31-03`)

> **分支与基线**：`test/stage18-3b1-v2-real-progression`（基线 `670d808cbe21a69a6343cdc1a3e6c6e46083e4c0`）  
> **实施范围**：仅完成 `BigInt` 宠物经验内部数据架构、集中接口、十进制持久化、旧存档兼容迁移及全仓库访问适配；严格冻结经验公式、`MAX_PET_LEVEL = 99`、50% 经验比例、`petScale`、B-3-2 成长规则与特型 Boss 奖励。

---

## 一、核心数据类型与版本设计

### 1.1 [`src/game/types.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L782-L824)
- `PetInstance.xp` 升级为运行时 **`bigint`**（[`PetInstance`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L817-L822)）。
- 新增迁移与审计类型：
  - [`PetXpMigrationStrategy`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L782-L791)：包含 `already_bigint`、`decimal_string`、`safe_integer_number`、`unsafe_number_legacy_precision_lost`、`fractional_number_floored`、`scientific_string_migration`、`missing_default_zero`、`clamped_overflow`、`invalid_reset_zero`。
  - [`PetXpMigrationRecord`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L793-L804) 与 [`PetXpMigrationSummary`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L806-L815)。
- 在 [`GameState`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts) 顶层增加可选字段 `petXpFormatVersion?: number` 与 `petXpMigrationSummary?: PetXpMigrationSummary`：
  - 将格式版本与审计摘要放在 `GameState` 顶层而非挂载在 `state.pets` 内部，确保 `state.pets` 仍严格保持 `{ owned, activePetId }` 两键结构，完全兼容既有 `R1.1.1` 对 `state.pets` 的深相等校验。

---

## 二、集中化 BigInt 宠物经验系统 ([`src/game/systems/petXpSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/petXpSystem.ts))

| 导出符号 | 职责 | 关键约束与保护 |
|---|---|---|
| `CURRENT_PET_XP_FORMAT_VERSION` | `= 1` | 标记已采用十进制字符串持久化方案的存档版本 |
| `MAX_PET_XP_DECIMAL_DIGITS` / `MAX_PET_XP_BIGINT` | `80` 位 / `10n ** 60n` | 防止恶意超大十进制字符串或超限指数导致内存/解析异常 |
| `getPetXpBigInt(pet)` | 统一安全读取宠物当前经验为 `bigint` | 遇非法或混合格式经 `deserializePetXp` 清洗，永不抛出 `NaN` |
| `setPetXpBigInt(pet, xp, auditSink?)` | 统一写入 `bigint` | 拦截非 `bigint` 传参、负值归零（记告警）、超上限钳位至 `10n ** 60n` |
| `addPetXp(pet, delta, auditSink?)` | 统一增量写入 | 支持 `bigint \| number`，负数/非有限增量记异常并安全忽略（返回 `deltaApplied = 0n`） |
| `subtractPetXp(pet, delta, auditSink?)` | 统一扣减 | 不足扣减时钳位归零并写入异常告警日志 |
| `comparePetXp(a, b)` | 统一比较（`-1 \| 0 \| 1`） | 支持 `PetInstance`、`bigint`、十进制字符串及数字统一比对 |
| `serializePetXp(xp, auditSink?)` | 序列化为规范十进制整数字符串 | 纯十进制 `"0".."9"`，绝不输出科学计数法或经 `Number` 中转 |
| `deserializePetXp(value, auditSink?)` / `deserializePetXpDetailed` | 反序列化与迁移分析 | 精确识别安全整数、超安全整数 `legacy_precision_lost`、小数取整、科学计数法字符串及非法输入 |
| `formatPetXpCompact(xpInput)` | UI 纯 `BigInt` 紧凑格式化 | 使用 `BigInt` 整数除法/切片格式化 `万` / `亿` / `a.bc×10^e`，严禁大数强转 `Number` 相减 |
| `getPetXpAnomalyLog()` / `clearPetXpAnomalyLog()` | 运行时异常日志（最多保留 200 条） | 记录时间、调用上下文、原始表示、处理策略与告警码 |

[`src/game/systems/questSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts) 重新导出上述全部基础设施符号，确保各模块可通过统一领域边界访问。

---

## 三、跨模块改造与边界适配摘要

1. **宠物发放、归一化与结算 ([`src/game/systems/questSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L170-L416))**：
   - [`checkAndGrantPets`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L170-L185)：新获宠物初始化为 `xp: 0n`。
   - [`normalizePetsState`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L199-L312)：100% 保留 `R1.1` / `R1.1.1` 对 `owned` 键与内部 `id` 不一致、`activePetId` 非字符串/越界的清理逻辑；使用 `deserializePetXpDetailed` + `comparePetXp` + `subtractPetXp` 处理 `level < MAX_PET_LEVEL` 升级并在 `MAX_PET_LEVEL = 99` 处保持清零封顶规则，同时更新 `petXpFormatVersion = 1` 与 `petXpMigrationSummary`。
   - [`grantActivePetXp`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L338-L416)：严格保留 `perKillXp = Math.max(1, Math.floor(monsterXpPerKill * 0.5))`、50% 比例、`xpForPetLevel` 曲线及 `MAX_PET_LEVEL = 99` 封顶；升级累计与剩余经验扣减全部走 `addPetXp` / `comparePetXp` / `subtractPetXp` / `setPetXpBigInt`。
2. **存档序列化、加密与反序列化 ([`src/game/systems/saveSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L262-L610))**：
   - 新增 [`serializeGameStateToJson`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L262-L280)：在 JSON 序列化前通过 `serializePetXp` 把 `pets.owned[*].xp` 显式转为十进制字符串，写入 `petXpFormatVersion: 1`，并附加 `bigint` replacer 兜底（不使用污染全局的 `BigInt.prototype.toJSON`）。
   - `saveGameToStorage`、`loadGameFromStorage` 与 `exportEncryptedSave` 均统一路由至 `serializeGameStateToJson` + `encryptSavePayload`（`WDCS1.`）。
   - `parsePlainSaveJson` 对不含 `petXpFormatVersion` 的旧存档标记 `petXpFormatVersion: 0`，随后交由 `normalizePetsState` 执行一次性无损/带告警迁移并升级至版本 `1`。
3. **沙盒与模拟深拷贝 ([`cdkAndDiagnosticsSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/cdkAndDiagnosticsSystem.ts#L197-L220)、[`idleSimulatorSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/idleSimulatorSystem.ts#L173))**：
   - 内存克隆统一改用原生支持 `bigint` 的 `structuredClone`；沙盒持久化备份与还原切换至 `serializeGameStateToJson` / `parseSaveJson`。
4. **UI 与测试适配 ([`ProgressionViews.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/ProgressionViews.tsx#L451-L481)、[`stage18_3b1_v2_runner.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_v2_runner.ts))**：
   - 灵兽面板新增安全经验展示：`经验 {formatPetXpCompact(ownedXp)} / {formatPetXpCompact(reqXp)}`，零 `Number` 精度溢出风险。
   - `hashKeyProgressionState` 改用 `serializePetXp(getPetXpBigInt(p))` 参与 canonical SHA-256 哈希。
   - 所有历史测试文件均仅作 `bigint` / BigInt 辅助函数读取适配，零断言削弱、零跳过。

---

## 四、冻结条款与上游边界核对

- **冻结项零改动核对**：`MAX_PET_LEVEL = 99`、`xpForPetLevel(level)`（`floor(120 * level^1.65 + level * 40)`）、50% 杀怪经验折算比例、特型 Boss 奖励（含 `special_boss_copper_coffin_lord` 保持默认 `5.00e19` 方案 A 口径）、`petScale`、`PETS` 基础属性、`computeDerivedStats`、Mod 境界锁方案 B 及 V11 原著规则均**零改动**。
- **上游 `MonsterDefinition.xpReward: number` 诚实边界**：`grantActivePetXp` 入口接收的 `monsterXpPerKill` 在本阶段仍为上游 `number`；若上游配置自身超过 `Number.MAX_SAFE_INTEGER`（如 R29 `beyond_dao_4..10` 的 `1.6777216e+22`），进入 `Math.floor(monsterXpPerKill * 0.5)` 前即已带有 IEEE-754 `Number` 低位截断。本阶段确保一旦数值进入 `BigInt` 宠物经验系统，所有存储、累计、扣减、比较与 JSON/WDCS1 持久化均**绝对零丢失**。
