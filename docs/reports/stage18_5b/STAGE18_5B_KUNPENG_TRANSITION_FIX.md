# Stage 18.5-B｜鲲鹏巢 R17/R18 过渡校准修复实现报告

- **实际修改文件**：[`src/game/data/globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts)

---

## 一、生产代码精确修改明细

1. **导出并修正 `getMapCalibrationRealmIndex`**（[`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L123-L134)）：
   - 新增常量 `export const KUNPENG_NEST_TRANSITION_FRACTION = 0.35;`
   - 将 `kunpeng_nest` 校准境界由硬编码 `18` 修正为 `Math.max(17, map.unlockCondition?.minRealmIndex ?? 17)`（即真实入口边界 `17`）。
2. **锁定同境梯度，防止相邻境界连锁波动**（[`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L156-L163)）：
   - 在 `getIntraRealmMapGradient` 映射表生成循环中，分别将 `bamboo_forest` 显式保留为 `{ tier: 'mid', factor: 0.7 }`，将 `kunpeng_nest` 显式保留为 `{ tier: 'early', factor: 0.4 }` 且不纳入 `byRealm[17]` / `byRealm[18]` 计桶：
   - **实测结果**：R17 唯一计桶图 `baiduan_mountain` 维持 `factor = 1.0` 丝毫不降；R18 其余 9 图（`beihai_outer` → `region_cang`）在 `n = 9` 下的阶梯因子精确保持原有分配，`0` 数值偏移。
3. **新增专属过渡基准 `getKunpengNestTransitionBenchmark()` 并在 `applyModGlobalMonsterCalibration` 定向应用**（[`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L309-L363)）：
   - 仅当 `map?.id === 'kunpeng_nest'` 时选用 `getKunpengNestTransitionBenchmark()`；
   - 经 [`getDisplayMonster`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSystem.ts#L639) 统一对在线（[`combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts)）与离线（[`offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts)）战斗生效。

---

## 二、修复前后实测数据与规则保护确认

| 检查维度 | 修复前（Stage 18.5-A，误套 R18） | 修复后（Stage 18.5-B，`f = 0.35`） |
|---|---|---|
| `kunpeng_nest` 入口境界 | R17（保持未动） | **R17**（严禁改回 18 规则已守住） |
| `kunpeng_sea_serpent` (Mod ON) | `2,326,560,000 HP / 3,232,320 ATK / 6,544,560 DEF` | **`224,949,245 HP / 415,445 ATK / 542,881 DEF`** |
| `kunpeng_rune_warden` (Mod ON) | `5,973,600,000 HP / 4,678,560 ATK / 11,308,800 DEF` | **`577,572,386 HP / 621,812 ATK / 935,363 DEF`** |
| `kunpeng_trial_avatar` (Mod ON) | `61,308,000,000 HP / 7,956,000 ATK / 18,720,000 DEF`（R17 遭遇战秒杀） | **`5,927,716,599 HP / 943,887 ATK / 1,566,320 DEF`**（R17 合法构筑稳定通关） |
| Vanilla（Mod OFF）三怪 | `3,100,000 / 10,750,000 / 26,500,000 HP` | **完全未动**（`3,100,000 / 10,750,000 / 26,500,000 HP`） |
| 第二卷核心区 & 试炼圣所 | R18 / 原定梯次 | **R18 / 原定梯次 100% 未动** |
| 下界八域前四/后四域 | R18（荒火石沧）/ R19（青雷魔玄） | **门槛与数值 100% 未动** |
| 在线 vs 离线战斗表现 | 双端在 R17 被 `kunpeng_trial_avatar` 高压秒杀卡死突破 | **双端共用 `getDisplayMonster`，D17 刀修(`7.4s`)/体修(`45.9s`) 与 B17 中配均可稳定通关且离线 `retreatedSafely: false`** |
