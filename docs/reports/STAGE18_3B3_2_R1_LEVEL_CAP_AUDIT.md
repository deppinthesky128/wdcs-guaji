# Stage 18.3-B-3-2-R1 动态等级上限与全仓可计算等级域专项审计报告

> **审计核心结论**：
> 1. **人物系统并不存在 `1,000,000,000`（`1e9`）硬上限**。
> 2. **玩家人物等级超过 `1e9` 在当前真实终局数值下完全可达**：使用当前库内 `beyond_dao_10` 经验 (`xpReward = 1.6777216e+22`) 实测，仅需 **`200` 杀**人物即达 **`Lv.1,074,132,800`**（`> 1e9`），`1,000` 杀达 `Lv.2,019,129,250`。
> 3. **基线（`300be89`）新增的 `MAX_COMPUTABLE_PET_LEVEL = 1_000_000_000` 属于未经批准的宠物系统独有硬封顶**，且已触发**隐性等级截断与超 1e9 异常存档经验亏损**缺陷。

---

## 一、全仓人物与宠物等级限制点逐一溯源

| 位置与符号 | 当前限制规则 | 对人物 / 宠物的影响 |
|---|---|---|
| [skillSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/skillSystem.ts#L116-L238) `MAX_SAFE_COMPUTABLE_PLAYER_LEVEL` | `1e100`（IEEE-754 安全整数上限 `Number.MAX_SAFE_INTEGER = 9,007,199,254,740,991 ≈ 9.007e15` 后会失精，但数值域可达 `1e100`） | 人物自身无 `1e9` 硬上限 |
| [saveSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L450-L530) `parsePlainSaveJson` | 对 `state.level` 未加任何 `1e9` 截断 | 导入/读档支持任意有限人物等级 |
| [statsSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts#L300-L303) `computeDerivedStats` | `state.level * 2.5 / 1.2 / 14 / 5` 直接按实数参与运算 | 无 `1e9` 上限 |
| [petXpSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/petXpSystem.ts#L865) `MAX_COMPUTABLE_PET_LEVEL` | **`1_000_000_000`（`1e9`）** | **基线 `300be89` 擅自限制**：钳制 `getPetCumulativeXpBigInt`、`xpForPetLevelBigInt`、`xpBetweenPetLevelsBigInt`、`getPetLevelFromTotalXpBigInt`、`solvePetLevelUpBigInt` 与 `getPlayerPetMaxLevel` |
| [questSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L220-L224) `getPlayerPetMaxLevel` | `Math.max(1, Math.min(MAX_COMPUTABLE_PET_LEVEL, Math.floor(raw)))` | 当 `state.level > 1e9` 时强行压低宠物上限至 `1e9`，破坏 `宠物最高等级 = 人物当前等级` |
| [petXpSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/petXpSystem.ts#L10) `MAX_PET_XP_BIGINT` | `10n ** 60n` | B-3-1 批准的持久化上限；按方案 B 第三段斜率估算，累计消耗 `10^60` 对应宠物等级高达 **`L ≈ 7.79 × 10^22`**（远高于 `1e9` 与 `2^53 - 1`） |

---

## 二、真实游戏数值下 `player.level > 1e9` 可达性实测与基线漏洞复现

在测试 [stage18_3b3_2_r1_audit.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_2_r1_audit.test.ts)（`R1-02`）中直接驱动真实 `MONSTERS['beyond_dao_10']`（`xpReward = 1.6777216e+22`）调用 `computeBatchPlayerLevelUp(1, 0, xp)` 实测：

| 击杀次数 | 人物累计总经验 (`Double`) | 实测人物等级 `nextLevel` | 基线 `getPlayerPetMaxLevel(state)` | 实际行为与问题判定 |
|---:|---:|---:|---:|---|
| `1` | `1.6777e+22` | `134,490,435` | `134,490,435` | 尚低于 `1e9` |
| `100` | `1.6777e+24` | `818,477,713` | `818,477,713` | 逼近 `1e9` |
| **`200`** | `3.3554e+24` | **`1,074,132,800`** | **`1,000,000,000` (被强行锁死)** | **严重违反策划决策：宠物比人物低 74M 级** |
| **`1,000`** | `1.6777e+25` | **`2,019,129,250`** | **`1,000,000,000` (被强行锁死)** | **宠物永久冻结在 10 亿级，与旧 Lv.99 问题同构** |

### 异常存档在 `> 1e9` 下的具体漏洞复现（`R1-02` 用例）

1. **合法高等级截断漏洞**：读取 `player.level = 2,000,000,000`、`pet.level = 1,500,000,000` 的存档（其实 `pet <= player` 完全合法），基线 `normalizePetsState` 误将宠物强行降为 `1,000,000,000` 并记为 `level_cap_reconciled`。
2. **退还经验丢失漏洞**：读取 `player.level = 500,000,000`、`pet.level = 1,500,000,000, xp = '999'` 的异常超界存档时，因 `xpBetweenPetLevelsBigInt(5e8, 1.5e9)` 内部将 `1.5e9` 先静默钳位为 `1e9`，**`1e9 ~ 1.5e9` 之间的 `5 亿` 级累计经验被静默吞没**（实际仅退回 `[5e8 -> 1e9)` 的差值）。

---

## 三、技术边界分析与统一可计算等级域提案（待策划/技术共决）

由于 JS `GameState.level` 与 `PetInstance.level` 均以 IEEE-754 `number` 表示：
- 当 $L > \text{Number.MAX\_SAFE\_INTEGER} = 9{,}007{,}199{,}254{,}740{,}991 \approx 9.007 \times 10^{15}$ 时，IEEE-754 无法精确表达连续整数（`L + 1 === L` 会造成二分搜索与单级判定死循环或失效）。
- 而按方案 B 计算，在 $L = \text{Number.MAX\_SAFE\_INTEGER}$ 时：
  - 宠物累计经验 $\approx 2.34 \times 10^{42} \ll 10^{60}$（`MAX_PET_XP_BIGINT`），远未触及持久化存储上限；
  - 人物需累计经验 $\approx 1.38 \times 10^{42}$（约相当于击杀 `beyond_dao_10` **$8.2 \times 10^{19}$ 次**，现实宇宙时间无法触及）。

### 建议统一标准（等待决策批准后实施）

1. **取消未经批准的 `1,000,000,000` 硬上限**；
2. **统一技术可行最大精确整型域上限为 `Number.MAX_SAFE_INTEGER`（`9,007,199,254,740,991`）**：
   - 对 `playerLevel <= Number.MAX_SAFE_INTEGER`：`getPlayerPetMaxLevel` 百分百精准返回 `Math.floor(state.level)`，彻底支持 `beyond_dao` 带来的十亿级乃至千万亿级成长；
   - `getPetCumulativeXpBigInt`、`xpForPetLevelBigInt`、`xpBetweenPetLevelsBigInt`、`solvePetLevelUpBigInt` 统一使用同一精确整数上限校验（同时确保 `BigInt` 索引传入及运算全程不溢出 `Number.MAX_SAFE_INTEGER`）；
   - **异常超界存档（`level > Number.MAX_SAFE_INTEGER` 或 `NaN`/`Infinity`）严禁静默丢经验**：执行 **fail-closed 拒绝加载并提示损坏**，或在明确记录 `level_domain_overflow` 异常后以 BigInt 计算全额补偿（若超出 `10^60` 则按 B-3-1-R1 规则 fail-closed 拒存/记审计日志）。

---

## 四、对 `STAGE18_3B3_2_LEVEL_CATCHUP_REPORT.md` 的 R1 勘误（R1-05）

保留原报告 [`STAGE18_3B3_2_LEVEL_CATCHUP_REPORT.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_2_LEVEL_CATCHUP_REPORT.md) 历史快照不动，同步记录：原报告第 6 行所称“上限钳位至 `MAX_COMPUTABLE_PET_LEVEL = 1_000_000_000`”现正式标记为 **未经批准的限制缺陷**，将在人工批准本报告的 R1-02 提案后按 `Number.MAX_SAFE_INTEGER` 统一替换。
