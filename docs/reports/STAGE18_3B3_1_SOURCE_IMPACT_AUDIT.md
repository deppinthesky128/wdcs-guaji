# Stage 18.3-B-3-1 源码审计与类型影响清单 (`B31-01`)

> **基线提交**：`670d808cbe21a69a6343cdc1a3e6c6e46083e4c0`（分支 `test/stage18-3b1-v2-real-progression`）  
> **基准验证**：修改前实跑 `npm test` 全部 **`303 / 303`** 用例通过  
> **审计范围**：全仓库 `src/`（数据类型、游戏系统、存档加解密与序列化、UI 视图、Runner 与全量测试夹具）

---

## 一、`PetInstance` 与 `GameState.pets` 结构影响总览

1. **类型定义位置**：[`src/game/types.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L782-L787) & [`types.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L3505-L3509)
   - `PetInstance.xp` 从 `number` 升级为运行时 **`bigint`**（`level: number` 与 `stageTier: number` 保持不变）。
   - `GameState.pets` 结构保持 `{ owned: Record<string, PetInstance>; activePetId: string | null }`，并在 `GameState` 顶层增加版本识别与迁移审计字段（`petXpFormatVersion?: number` 与 `petXpMigrationSummary?: PetXpMigrationSummary`，防止重复迁移、区分精确字符串/未知来源科学计数法/已确认精度损失的旧 `Number`）。
2. **`JSON.stringify` 直接序列化的破坏面分析**：
   - JS 原生 `structuredClone(state)` **原生支持 `bigint`**，但原生 **`JSON.stringify(obj)` 遇到任何未转换的 `bigint` 属性都会直接抛出 `TypeError: Do not know how to serialize a BigInt`**！
   - 若直接把 `PetInstance.xp` 设为 `bigint` 而不在持久化边界显式转换为十进制字符串：
     - `saveGameToStorage`（`localStorage` 自动存盘）、`loadGameFromStorage`（回写防重放时间戳）、`exportEncryptedSave` / `exportSaveJson`（`WDCS1.` 加密导出）、`cdkAndDiagnosticsSystem.saveSandboxBackup` 与 `cloneStateForSandbox`、`idleSimulatorSystem.runLongTermIdleSimulation`、`stage18_3b1.test.ts` 的 `parseSaveJson(JSON.stringify(saveState))` 都会在含宠存档上立即崩溃。
   - **架构对策**：禁止使用污染全局的 `BigInt.prototype.toJSON` 补丁；在 [`saveSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts) 建立唯一显式转换入口 `serializeGameStateToJson(state)`（内部调用 `serializePetXp(pet.xp)` 将合法宠物经验转为十进制整数字符串，拒绝静默截断超过 `MAX_PET_XP_BIGINT` 的超限经验，并打上 `petXpFormatVersion: 1`），`WDCS1` 与 `localStorage` 均走该入口；仅做内存深拷贝的位置改用原生保真 `bigint` 的 `structuredClone`。

---

## 二、全仓库访问点逐项审计清单

### 2.1 生产代码（Types & Systems）

| 模块路径 | 行号 | 当前访问方式与语义 | 是否需修改 | B-3-1 改造动作 |
|---|---|---|---:|---|
| [`src/game/types.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L782-L787) | L782–787 | `PetInstance.xp: number` | **是** | 改为 `xp: bigint`；增补 `PetXpMigrationRecord` / `PetXpMigrationSummary` / `PetXpPrecisionProvenance` 类型定义 |
| [`src/game/types.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L3505-L3509) | L3505–3509 | `pets: { owned: Record<string, PetInstance>; activePetId: string \| null }` | **是** | 于 `GameState` 顶层增加可选 `petXpFormatVersion?: number` 与 `petXpMigrationSummary?: PetXpMigrationSummary`（保持 `state.pets` 两键结构） |
| `src/game/systems/petXpSystem.ts`（新增） | 全文 | 新增集中化 `BigInt` 宠物经验基础设施模块 | **新增** | 实现 `getPetXpBigInt`、`setPetXpBigInt`、`addPetXp`、`subtractPetXp`、`comparePetXp`、`serializePetXp`、`deserializePetXp`、`deserializePetXpDetailed`、`formatPetXpCompact`、`validatePetXpPersistence`、`PetXpPersistenceOverflowError` 与异常审计日志收集 |
| [`src/game/systems/questSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L142-L153) | L147 | `checkAndGrantPets` 初始化 `{ id: petId, level: 1, xp: 0, stageTier: 1 }` | **是** | 改为 `xp: 0n`（通过统一初始化 / `setPetXpBigInt`） |
| [`src/game/systems/questSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L164-L169) | L164–169 | `MAX_PET_LEVEL = 99` 与 `xpForPetLevel(level)` | **冻结** | **严格保留数值公式与 99 上限不变**；仅增加 `BigInt(xpForPetLevel(lv))` 只读辅助供内部比较扣减使用 |
| [`src/game/systems/questSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L171-L238) | L171–238 | `normalizePetsState` 解析 `rawPet.xp`（仅接受 `number`）并用 Number 扣减 | **是** | 改为通过 `deserializePetXpDetailed` 解析 `bigint \| number \| string` 及异常值，记录精确/来源不明科学计数法/确认精度损失旧 Number/非法清洗告警；通过 `comparePetXp` / `subtractPetXp` 完成 `while (level < MAX_PET_LEVEL)` 升级；**100% 保留 R1.1.1 键名/类型清洗** |
| [`src/game/systems/questSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L264-L338) | L264–338 | `grantActivePetXp`：直接 `pet.xp += totalAddXp`、`if (!Number.isFinite(pet.xp))`、`pet.xp -= req` | **是** | 保持 `perKillXp = Math.max(1, Math.floor(monsterXpPerKill * 0.5))` 与 `* safeKills` 上游计算口（标注上游 `Number` 精度边界），转为 `BigInt(perKillXp) * BigInt(safeKills)`，全部读/加/比/减/清零统一经 `addPetXp` / `subtractPetXp` / `comparePetXp` / `setPetXpBigInt` 执行 |
| [`src/game/systems/combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L874-L940) | L874–877, L940 | 掉落仅读 `baseBonuses.dropRatePct`；胜场调用 `grantActivePetXp(state, monster.xpReward, 1)` | 否（只读确认） | 已统一经由 `grantActivePetXp` 入口，不直接读写 `pet.xp`；B-3-1 不改动调用参数规则 |
| [`src/game/systems/offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L811) | L811 | 调用 `grantActivePetXp(state, monster.xpReward, kills)` | 否（只读确认） | 已统一经由 `grantActivePetXp`，注意超大 `monster.xpReward * 0.5` 若超 `Number.MAX_SAFE_INTEGER` 仍受上游 `monster.xpReward: number` 约束（在报告中明确标注） |
| [`src/game/systems/statsSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts#L286-L296) | L286–296 | 只读 `petInst.level` 与 `petInst.stageTier`，不读 `petInst.xp` | 否 | 冻结不动 |
| [`src/game/systems/saveSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L260-L375) | L275, L301, L327 | `saveGameToStorage`、`loadGameFromStorage`、`exportEncryptedSave` 直接调用 `JSON.stringify(...)` | **是** | 改为调用 `serializeGameStateToJson(...)`（配合 `validatePetXpPersistence` 拒绝静默截断超限经验），在 JSON 化前把合法 `pets.owned[k].xp` 用 `serializePetXp` 转为十进制字符串并写 `petXpFormatVersion = 1`，`WDCS1` 加密层与 `parsePlainSaveJson` 往返完全兼容 |
| [`src/game/systems/saveSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L424, L555) | L424, L555 | `pets: { ...fallback.pets, ...data.pets }` 与 `normalizePetsState(merged)` | **是** | `normalizePetsState` 负责将读入的十进制字符串 / 旧 `Number` / 缺省 / 异常数据恢复/迁移为内部 `bigint`，并保留迁移版本 `petXpFormatVersion` 防重复标记 |
| [`src/game/systems/saveCrypto.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveCrypto.ts) | 全文 | 纯字符串与字节加解密 (`WDCS1.`) | 否 | 对 JSON 文本透明兼容（十进制字符串无缝加密与校验） |
| [`src/game/systems/characterAppearanceSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/characterAppearanceSystem.ts#L80-L137) | L80–137 | `modSaves` 分桶快照只保存 Mod 专属字段，不含 `state.pets` | 否 | 无影响 |
| [`src/game/systems/cdkAndDiagnosticsSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/cdkAndDiagnosticsSystem.ts#L197-L220) | L198, L204, L216 | `cloneStateForSandbox` / `saveSandboxBackup` / `restoreSandboxBackup` 直接 `JSON.stringify/parse` | **是** | `cloneStateForSandbox` 改用 `structuredClone`（保真 `bigint`），备份存储走 `serializeGameStateToJson` + `parseSaveJson` |
| [`src/game/systems/idleSimulatorSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/idleSimulatorSystem.ts#L173) | L173 | `const sim: GameState = JSON.parse(JSON.stringify(baseState));` | **是** | 改用 `structuredClone(baseState)`，否则若玩家已有宠物则模拟器崩溃 |

### 2.2 UI 组件审计

| 组件路径 | 行号 | 当前访问方式 | 是否需修改 | 改造建议 |
|---|---|---|---:|---|
| [`src/components/ProgressionViews.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/ProgressionViews.tsx#L447-L488) | L447–488 | 仅读取 `owned.level` 与 `state.pets.activePetId`，当前尚未渲染 `owned.xp` | **是（加固增强展示）** | 保持原有布局，通过 `getPetXpBigInt` + `formatPetXpCompact` 安全展示当前经验进度；导出异常时展示明确失败提示，保证 UI 零 `BigInt/Number` 混用风险 |
| [`src/App.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L3455) | L3455 | `setActivePet(d, petId)` | 否 | 不直接访问 `pet.xp` |

### 2.3 Runner 与历史测试夹具

| 文件路径 | 受影响位置 | 是否需修改 | 改造原则（严格不削弱原断言） |
|---|---|---:|---|
| [`src/game/stage18_3b1.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1.test.ts#L131,L583) | L131 夹具 `{ xp: 0 }`；L583 `parseSaveJson(JSON.stringify(saveState))` | **是** | L131 改为 `xp: 0n`；L583 改为 `parseSaveJson(serializeGameStateToJson(saveState))` |
| [`src/game/stage18_3b1_v2_runner.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_v2_runner.ts#L356,L2406) | L356 `Math.floor(p.xp)`（`hashKeyProgressionState`）；L2406 日志打印 `${p.xp}` | **是** | L356 改用 `serializePetXp(getPetXpBigInt(p))` 参与 SHA-256 哈希；L2406 用 `serializePetXp(getPetXpBigInt(...))` |
| [`src/game/stage18_3b1_v2_1.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_v2_1.test.ts#L162-L723) | 直接读写 `.xp`、`assert.ok(pet.xp >= 0 && ...)`、`st.pets.owned.pet_bamboo_hound.xp += 10` 等 | **是（仅类型访问适配）** | 改用 `getPetXpBigInt` / `addPetXp` / `comparePetXp` 与 `0n` 断言，保持 100% 原始业务校验语义不降低 |
| [`src/game/stage18_3b1_v2_1_r1.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_v2_1_r1.test.ts#L132-L212) | 夹具 `{ xp: 99 }`、读取 `.xp` 与 `=== 0` 断言 | **是（仅类型访问适配）** | 适配为 `0n` / `getPetXpBigInt` / `serializePetXp` |
| [`src/game/stage18_3b1_v2_1_r1_1.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_v2_1_r1_1.test.ts#L21-L147) | 夹具对象 `{ xp: 88 }` 与 `assert.deepEqual(..., { xp: 0 })`、`xpForPetLevel(98) - 1` | **是（仅类型访问适配）** | 对象夹具适配 `88n` / `0n` / `BigInt(xpForPetLevel(98) - 1)`，JSON 测试字符串保持旧格式以覆盖兼容迁移！ |
| [`src/game/stage18_3b1_v2_1_r1_1_1.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_v2_1_r1_1_1.test.ts#L8-L122) | 夹具对象 `{ xp: 345 }` 与 `assert.deepEqual` | **是（仅类型访问适配）** | 夹具适配 `bigint`（`345n` 等），全部 10 项测试逻辑零削弱 |

---

## 三、上游边界诚实声明（B31-06 要求）

- 当前 `grantActivePetXp(state, monsterXpPerKill, kills)` 入口接收的 `monsterXpPerKill` 仍为上游 `MonsterDefinition.xpReward: number`。
- 对 `beyond_dao_4..10`（`1.6777216e+22`）与 `special_boss_copper_coffin_lord`（`1e20`）等超出 `Number.MAX_SAFE_INTEGER`（`9.007e15`）的怪物配置，`monsterXpPerKill * 0.5` 在进入宠物经验结算之前已经在 IEEE-754 `Number` 阶段失去低位整数精度（例如 `end_xiandi_10` 在 JS 中单杀 `xpReward` 自身已超过 `2^53`）。
- **B-3-1 的职责**：确保奖励整数进入 `addPetXp` 之后在存储、累加、扣减、比较与 JSON/WDCS1 往返过程中**绝对零精度丢失**；**不声称** B-3-1 已解决上游 `Number` 怪物配置本身的低位精度限制（该上游改造与特型 Boss 调整将在后续 B-3-2 / B-3-4 处理）。
