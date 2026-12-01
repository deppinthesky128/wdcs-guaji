# Stage 18.3-B-3-5｜已知问题与遗留 P2 清单（Known Issues）

- 基线分支：`test/stage18-3b1-v2-real-progression`
- 审计基线：`224c9d955b0da32b113a831cb04a385bf473fba8`

---

## 1. 阻断级别统计

- **P0（立即阻断）**：**0 项**
- **P1（影响验收阻断）**：**0 项**
- **P2（可带问题验收、需明确记录）**：**2 项**

---

## 2. P2 问题详细登记

### P2-1｜`pet.stageTier` 未设显式独立硬上限（仅可由外部篡改/测试注入）
- **位置**：[questSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L407-L410)、[statsSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts#L237-L251)
- **审计事实**：当前游戏内全宠定义（`PETS`）及唯一获取入口 `checkAndGrantPets` 固定初始化 `stageTier = 1`，**无任何玩家正常玩法可提升 `stageTier` 超过 1**。若外部篡改 JSON 注入超大数字阶位（如 `1e12`），`normalizePetsState` 会按有限整数采信，但极端值使 Model B 超越常规乘数预期；而极端 `1e308` 触发 `Infinity` 时已由 `computePetBonuses` fail-closed 护栏拦截。
- **处理原则**：遵守阶段规则“不得擅自设定未经批准的阶位上限”，暂列 P2 留档；若后续立项“灵兽升阶系统”，再由策划同步批准 `MAX_PET_STAGE_TIER` 闭区间校验。

### P2-2｜既有客观边界与离线定时 Boss 口径延续
- **内容**：
  1. 定时 Boss（`respawnSec >= 3600`）在短时离线窗口下固定结算 `kills = 1` 并受冷却等待切分，离线估算窗口 TTK 与在线单场激战 TTK 存在固有统计口径差异（已在 B-3-3/B-3-4 登记为 P2）；
  2. 上游未配置 `petXpReward` 且超过 `Number.MAX_SAFE_INTEGER` 的通用 `MonsterDefinition.xpReward` 原生数字已存在 IEEE-754 低位精度损失，系统诚实标记 `legacyPrecisionLost: true` 而不伪造虚构低位数字（R29 11 个特殊 Boss 已全量通过纯十进制 `petXpReward` 绕过此限制）。

---

## 3. 结论

以上 P2 项均**不影响真实玩家正常玩法、不影响 BigInt 经验守恒、不影响存档安全、不影响原著保护与 Mod 隔离**，满足 **PASS / CONDITIONAL PASS** 中的零 P0/P1 安全准则。
