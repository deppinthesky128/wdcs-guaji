# Stage 18.5-A｜R13 灵雾山脉（`spirit_mist_peaks`）专项复核报告

- **审计目标**：全面核实 Stage 18.4 `ISSUE-02` 的准确性质（区分 A/B/C/D 四种影响），严守只读边界不作修改。
- **核心依据**：[`maps.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts#L169-L185)、[`realms.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/realms.ts#L428)、[`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L123-L132)、[`globalBalanceAuditSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/globalBalanceAuditSystem.ts#L496)、[`questSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L154-L178)

---

## 一、元数据与定义现状核查（E1）

核查 [`MAPS.spirit_mist_peaks`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts#L169-L185)：
- `id`: `'spirit_mist_peaks'`（灵雾山脉）
- `stage`: `'immortal'`、`type`: `'adventure'`、`eraId`: `'luan_gu_wilderness'`
- `recommendedRealmIndex`: **`13`**（炼气期·一层）
- `unlockCondition`: **`{ requireImmortal: true }`** —— **明确缺失 `minRealmIndex` 字段（`undefined`）**
- `realms.ts` 对应项（[`R13 bonuses`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/realms.ts#L428)）：`unlockMaps: ['spirit_mist_peaks']`

---

## 二、真实解锁路径核查（为什么解锁没有出错？）

核查 [`syncUnlockedMaps`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L154-L178) 与 UI 解锁展示：
1. 在 `R00–R12` 凡人武道期，玩家的 `state.stage` 为 `'mortal'`；只有当突破至 **R13（`immortal_qi_1` 炼气期·一层）** 时，`attemptRealmBreakthrough` 才会将 `state.stage` 晋升为 `'immortal'`。
2. `syncUnlockedMaps` 同时校验：`realmOk = (cond.minRealmIndex ?? 0) <= state.realmIndex`（因缺失而退化为 `0 <= realmIndex`，为 `true`）与 **`immortalOk = !cond.requireImmortal || state.stage === 'immortal'`**。
3. 因此，在游戏实际运行期间：`spirit_mist_peaks` 在 **R00–R12 始终保持锁定，直到 R13 破武入道才会准确解锁**。地图进入时机与剧情边界没有任何错误解锁（`E1 / E2`）。

---

## 三、战力校准与调用链精确溯源（为什么战力校准严重出错？）

虽然地图解锁靠 `requireImmortal` 幸运兜住了，但负责 Mod 数值映射与全库诊断的逻辑均**直接读取 `minRealmIndex`**：

1. **Mod 运行时校准主入口**（[`getMapCalibrationRealmIndex`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L123-L132)）：
   ```ts
   function getMapCalibrationRealmIndex(map?: MapDefinition): number {
     if (!map) return 0;
     if (map.id === 'baiduan_mountain') return Math.max(17, map.recommendedRealmIndex ?? 17);
     if (map.id === 'kunpeng_nest') return Math.max(18, map.recommendedRealmIndex ?? 18);
     return Math.max(0, Math.min(29, map.unlockCondition?.minRealmIndex ?? 0)); // <-- 第131行：命中 undefined，返回 0！
   }
   ```
2. **全图同境难度梯度分组**（[`getIntraRealmMapGradient`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L152-L175)）：
   因上述函数返回 `0`，`spirit_mist_peaks` 被混编进 **R00 新手凡人区组** 参与同境梯度分配，而非 R13 炼气组。
3. **全局审计器索引回退**（[`auditAllMonstersInMode`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/globalBalanceAuditSystem.ts#L496)）及前端诊断页 [`DeveloperDiagnosticsView.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/DeveloperDiagnosticsView.tsx#L112) 与 [`WorldMapView.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/WorldMapView.tsx#L1143) 均执行 `minRealmIndex ?? 0`。
4. **最终调用链**：`getDisplayMonster(state, mobId)` -> `applyModGlobalMonsterCalibration` -> `getMapCalibrationRealmIndex(MAPS.spirit_mist_peaks)` 返回 `0` -> 查询 `REALM_BALANCE_BENCHMARKS[0]`（R00 淬体一重基准 `54,900 HP / 1,350 ATK`）并乘以等级倍率 `1 + level / 100`。

---

## 四、怪物数值实测对比（R12 vs R13 vs R14）

直接读取 Mod OFF 与 Mod ON 下 `getDisplayMonster` 实测返回值（`E1 / E3`）：

| 地图与所属境 | 怪物 ID（定位/等级） | 原版 Mod OFF（HP / ATK / DEF） | Mod ON 实测（HP / ATK / DEF） | 跨境比例变化与异常 |
|---|---|---|---|---|
| **R12** `crimson_mountain` | `crimson_demon_lord` (Boss Lv.55) | `220,000 / 7,800 / 4,200` | **`112,375,000 / 51,770 / 84,320`** | 前一境武道巅峰 Boss |
| **R13** `spirit_mist_peaks` | `spirit_wood_treant` (普通 Lv.65) | `76,000 / 2,500 / 1,440` | **`90,585 / 2,228 / 2,822`** | **ATK 反而比原版还低；HP 仅为 R12 小怪（4.12M）的 2.2%** |
| **R13** `spirit_mist_peaks` | `mist_jade_dragon` (Boss Lv.78) | `950,000 / 26,000 / 14,500` | **`2,438,600 / 6,871 / 8,295`** | **HP 比 R12 Boss 倒挂弱 46.08×；比原应使用的 R13 基准（`467M HP`）弱 191.5×！** |
| **R14** `great_wilderness` | `void_spirit_sovereign` (Boss Lv.95) | `2,950,000 / 108,000 / 59,000` | **`1,279,200,000 / 522,600 / 770,250`** | 后一境 Boss 是 `mist_jade_dragon` 的 **524.6× HP** |

---

## 五、全库同源隐患排查 & ISSUE-02 终审定性

1. **是否还有其他地图受缺失 `minRealmIndex` 影响？**
   经扫描全库 123 张地图，缺 `minRealmIndex` 仅 3 张：`novice_village`（安全区 0 怪）、`bamboo_forest`（正统 R00 地图）与 `spirit_mist_peaks` —— **`spirit_mist_peaks` 是全游戏唯一存在此校准 bug 的地图**。
2. **四分类正式选定**：
   - **选 `B`：`缺少元数据，导致地图战力校准错误`**。
   - **明确排除 `C`/`D`**：解锁由 `requireImmortal: true` 守住且 `R13` 同步解锁，未发生跨界早开。
3. **重分级结论与 Stage 18.5-B 处置**：
   - 原 `ISSUE-02` 实锤成立；按 Stage 18.5-A 严重度标准，虽未锁死后续进程（可秒过并进入 R14 `great_wilderness`），但令修仙界第一张标志地图的 Boss 强行缩水百余倍并低于前境，严重损坏“破武入道”首战体验，定级为 **`P1`（重要境界校准倒挂错误）**，列入 **Stage 18.5-B** 在 `maps.ts:182` 补全 `minRealmIndex: 13`。
