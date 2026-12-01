# Stage 18.3-B-1-V2.1 缺陷根因与失败分析报告

> **阶段**：Stage 18.3-B-1-V2.1  
> **基准**：V2 提交 `811447e`

---

## 一、本次修复的真实功能缺陷

### 1.1 出战灵兽战斗/挂机零经验零升级（已修复）
- **根因**：`questSystem.ts` 的 `checkAndGrantPets` 初始化 `{ level: 1, xp: 0, stageTier: 1 }`，且 `statsSystem.ts` 已按 `(level - 1) * 0.15` 读取灵兽成长，但 `combatSystem.ts`（`handleMonsterDefeated`）与 `offlineSystem.ts`（`calculateAndApplyOfflineProgress`）均遗漏灵兽经验发放逻辑；且不存在正式 `setActivePet` 状态变更 API 与读档 `normalizePetsState` 清洗机制。
- **修复**：新增 `xpForPetLevel`、`grantActivePetXp`、`setActivePet`、`normalizePetsState`（上限 `MAX_PET_LEVEL = 99`），接入在线击杀、离线击杀、存档解析与 `App.tsx`。

---

## 二、V2 测试框架与证据缺口分析（已修正）

1. **V2 历史 Runner 顺序与 `stage18_3b1_v2.test.ts:93` 的冲突暴露**：
   - 在宠物升级系统修复后，V2 Runner 原先在 `P2` 一开始（第 1999 行）就将 `activePetId` 设为 `pet_flame_qilin`，随后才打 `kpc_kunpeng_echo` 与数百只 `sea_dark_creature`，导致进入 `P2` 快照前 `pet_flame_qilin` 直接满级 `Lv.99`，使历史断言 `assert.equal(p2.pets.owned.pet_flame_qilin?.level, 1)` 失败。
   - **归因与解决**：经查，V2 当时之所以在 `P2` 断言 `Lv.1` 是因为旧版没有宠物升级机制。修正方式是将 `setActivePet(state, 'pet_flame_qilin')` 调整至 `P2` 练级/鲲鹏战斗之后、`captureSnapshot('P2')` 之前执行——使得 `PRE_P0..P2` 期间由 `pet_bamboo_hound` 合法参战升级，切换 `pet_flame_qilin` 时其在 `P2` 保持新鲜出战的 `Lv.1`，并在后续 `Q1..Q10` 实战中升级至 `Lv.99`。完全无需弱化历史测试断言。
2. **P0 预持有 `pet_flame_qilin` 归因不清**：
   - 确认原因：`PRE_P0` 突破 R14 试炼时击败 `crimson_demon_lord`，触发 `checkAndGrantPets` 提前将 `pet_flame_qilin` 放入 `owned`。已在 V2.1 新增独立干净样本切片（`PET-07`）完整实证未击杀前 `owned=false -> 击杀 -> owned=true(Lv.1) -> setActivePet -> 升级`。
3. **Runner 直接状态赋值绕过与共享 RNG**：
   - 已全部替换为 `startImmortalBranchTraining`、`startCombatActivity`、`setActivePet` 及 `stopActivityIfLeavingCombatMap` + `unlockedMaps` 门禁，并将 `fightMonsterOnce` 中的在线/离线对照拆分为同一 `pairSeed` 下的两个独立 `createSeededRng` 实例。
4. **`hashState` 摘要缺失与资源静默跳过**：
   - 已扩充为覆盖 25+ 子系统及排序集合的规范 SHA-256（17/17 敏感度与顺序不变性校验通过），并新增 `acquireItemReal` fail-fast 阻塞上报及铜钱/灵石/灵兽台账自动入账。

---

## 三、刻意不在本阶段处理的外部阻碍（已登记）

- **R00 Mod 全局校准断层壁垒（`KI-01`）**：从 R00 直接开启 `perfect_zhetian` Mod 会触发经全局校准后的 `bandit_chief` 强度 wall（ATK 与 HP 远高于原版），经测试确认为既定校准体系行为（未修改任何 Mod 校准系数），继续作为已知阻塞项保留在 `STAGE18_3B1_V2_1_KNOWN_ISSUES.md`。
