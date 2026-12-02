# Stage 18.5-A｜百断山（`baiduan_mountain`）R16 专题复核报告

- **复核目标**：确认百断山严格满足“R15 不可解锁、R16 允许解锁、怪物继续沿用原 R17 校准基准”全部规则，且与 `worldLore`、`ExplorationView`、探索门控高度一致。
- **核心依据**：[`maps.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts#L210-L233)、[`realms.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/realms.ts#L499)、[`worldLore.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/worldLore.ts#L214)、[`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L125-L127)、[`realmSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/realmSystem.ts#L98)、[`questSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L132-L189)

---

## 一、全链路配置与门槛核查矩阵

| 检查维度 | 源码位置 | 实际配置与运行状态 | 是否合规 | 证据等级 |
|---|---|---|---|---|
| **地图解锁条件** | [`maps.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts#L223-L224) | `prereqMapIds: ['great_wilderness']`<br>`unlockCondition: { minRealmIndex: 16, requireImmortal: true, requiredExplorationMapId: 'great_wilderness' }` | **合规（R16 元婴期）** | E1 |
| **境界奖励列表** | [`realms.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/realms.ts#L499) | `R16`（元婴期）`bonuses.unlockMaps` 包含 `'baiduan_mountain'`；`R17`（化神期）已清除该项 | **合规** | E1 |
| **世界线索门槛** | [`worldLore.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/worldLore.ts#L214) | 线索 `clue_baiduan_ten_vicious` 设置 `minRealmIndex: 16` | **合规（R16）** | E1 |
| **破境前探索门控** | [`realmSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/realmSystem.ts#L98) | `MOD_REALM_EXPLORATION_GATES[17] = 'baiduan_mountain'`（要求先完成 R16 百断山全部主线探索方可突破 R17 化神期） | **合规** | E1 |
| **`recommendedRealmIndex`** | [`maps.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts#L217) | 保留 `17`（化神期）作为挑战推荐基准，同时 `minRealmIndex = 16` 允许元婴期提前踏入探索 | **合规** | E1 |
| **怪物数值校准入口** | [`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L125-L127) | `if (map.id === 'baiduan_mountain') return Math.max(17, map.recommendedRealmIndex ?? 17)` | **严格保留 R17 基准** | E1 |

---

## 二、真实地图访问路径与状态机验证（E2 / E3）

运行 [`syncUnlockedMaps`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L132) 双模式（Mod ON & Mod OFF）状态验证：
1. **前置探索要求**（Mod ON）：必须在 `great_wilderness`（洪荒灵原，R14）完成全部 5 条 `main` 探索节点（`node_gw_enter_trail`, `node_gw_hunt_camp`, `node_gw_ancient_stele`, `node_gw_baiduan_key`, `node_gw_sovereign_trial`）。
2. **R15 测试（金丹期 `realmIndex = 15`）**：即使已完成上述全部 `great_wilderness` 主线探索并已解锁大荒，执行 `syncUnlockedMaps` 后 `baiduan_mountain` 在 Mod ON 与 Mod OFF 下均 **保持锁定（`false`）**。
3. **R16 测试（元婴期 `realmIndex = 16`）**：突破至 R16 并满足前置后，`syncUnlockedMaps` **立即解锁 `baiduan_mountain`（`true`）**。
4. **UI 一致性**：[`ExplorationView.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/ExplorationView.tsx#L1223-L1225) 直接动态读取 `activeMap.unlockCondition.minRealmIndex`（显示「元婴期·初期」）及 `requiredExplorationMapId`（「洪荒灵原全部 A 类主线探索」），没有任何硬编码过期提示。

---

## 三、百断山怪物校准数值与内部区域复核

1. **三层内部区域定位**（无额外 R17 隐藏锁死）：
   - `bd_outer_gate`（断山古门）
   - `bd_seal_ruins`（五行古印废墟，多阶段解谜）
   - `bd_inner_abyss`（核心断崖深渊）
2. **Mod ON（保留 R17 校准）vs Vanilla 实测**：
   - `baiduan_silver_roc`（普通 Lv.104）：Mod OFF `1.28M HP` → Mod ON **`146.88M HP / 316,200 ATK / 326,400 DEF`**
   - `baiduan_ancient_beast`（精英 Lv.110）：Mod OFF `4.40M HP` → Mod ON **`378.00M HP / 483,000 ATK / 562,800 DEF`**
   - `baiduan_stone_ape`（首领 Lv.118）：Mod OFF `11.80M HP` → Mod ON **`3,924.00M HP / 697,600 ATK / 959,200 DEF`**
   - `kunpeng_remnant`（试炼/关联 Boss Lv.125）：Mod OFF `14.80M HP` → Mod ON **`4,050.00M HP / 720,000 ATK / 990,000 DEF`**

**复核结论**：百断山 R16 解锁提前规则与 R17 原校准基准在本版本已形成 **100% 闭环（PASS）**。仅需注意 R16 新晋玩家进图优先刷普通怪、采集与古印解谜积累资源，待成型后攻略 `baiduan_stone_ape` 与 `kunpeng_remnant`，完全契合放置游戏“渐进式突破”定位，**无需任何数值下调**。
