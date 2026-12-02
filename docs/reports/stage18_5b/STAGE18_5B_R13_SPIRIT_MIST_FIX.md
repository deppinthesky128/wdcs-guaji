# Stage 18.5-B｜R13 灵雾山脉（`spirit_mist_peaks`）ISSUE-02 修复报告

- **目标文件**：[`src/game/data/maps.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts#L182)、[`src/game/data/globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L123-L179)

---

## 一、原始问题与调用链回顾

1. **原始问题**：[`MAPS.spirit_mist_peaks`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts#L169-L185) 仅设置了 `recommendedRealmIndex: 13` 与 `unlockCondition: { requireImmortal: true }`，缺失 `minRealmIndex: 13`。
2. **原始调用链**：
   - 解锁判定：[`syncUnlockedMaps`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L154-L156) 同时校验 `(minRealmIndex ?? 0) <= realmIndex` 与 `!requireImmortal || stage === 'immortal'`，因而能在 R13 正确解锁；
   - 数值校准：[`getDisplayMonster`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSystem.ts#L639) → [`applyModGlobalMonsterCalibration`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L312) → `getMapCalibrationRealmIndex(MAPS.spirit_mist_peaks)` 读取 `unlockCondition?.minRealmIndex ?? 0` 得到 **`0`（R00 淬体一重）**；
   - 结果：`mist_jade_dragon` 在 Mod ON 下被错误校准为 `2,438,600 HP / 6,871 ATK / 8,295 DEF`（比 R12 Boss 弱 `46.08×`），同时拉动 `spirit_mist_peaks` 混入 R00 同境梯队（使 `bamboo_forest` 被迫分摊成 `mid = 0.7`）。

---

## 二、修复方案与元数据防波及设计

1. **`maps.ts:182` 元数据补全**：
   ```ts
   unlockCondition: { minRealmIndex: 13, requireImmortal: true },
   ```
   - 保留原有 `requireImmortal: true`，使 R12（即使假设触发仙阶）及未入道状态仍严格锁定，R13 `immortal_qi_1` 正常解锁。
2. **防波及其他地图的梯度锁定**（`globalBalanceData.ts`）：
   - 修正 `spirit_mist_peaks` 后，其进入 `calR = 13`（因 `stone_village` 为 `safe` 安全区不参与，故 R13 仅此 1 图，梯度自然为 `late = 1.0`）；
   - 同时在 [`getIntraRealmMapGradient`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L140) 显式保留 `bamboo_forest` 原有 `0.7`（`mid`）梯度，杜绝 R00 青竹山林因移出错误归队的 `spirit_mist_peaks` 而触发 `+42.9%` 怪物数值连带变动。

---

## 三、修复后数值对照与验证结果（E1 / E2 / E3）

| 怪物 ID | 修复前 Mod ON（误用 R00） | 修复后 Mod ON（精确 R13） | Vanilla（Mod OFF） |
|---|---|---|---|
| `spirit_wood_treant` (普通 Lv.65) | `90,585 HP / 2,228 ATK / 2,822 DEF` | **`30,855,000 HP / 153,615 ATK / 183,150 DEF`** | `76,000 / 2,500 / 1,440`（未动） |
| `mist_jade_dragon` (Boss Lv.78) | `2,438,600 HP / 6,871 ATK / 8,295 DEF` | **`831,260,000 HP / 391,600 ATK / 537,560 DEF`** | `950,000 / 26,000 / 14,500`（未动） |

- **测试覆盖与结果**（`stage18_5b.test.ts Test 1`）：
  - `R12`（mortal 与假设 immortal）均锁定 `spirit_mist_peaks`，`R13`（Vanilla 与 Mod ON）均正常解锁；
  - `getMapCalibrationRealmIndex(MAPS.spirit_mist_peaks) === 13`，`auditAllMonstersInMode(true)` 返回两怪 `realmIndex === 13`；
  - `mist_jade_dragon`（`831.26M HP`）正确高于 R12 `crimson_demon_lord`（`112.38M HP`）并自然承接 R14 `void_spirit_sovereign`（`1,279.20M HP`）；
  - `bamboo_forest`、`wild_rabbit`、`jade_spirit_fox` 与所有 R00–R12 地图保持 0 变化。
- **体验变化说明**：此前因校准错误导致的 R13 秒杀假象已被纠偏，修复后 Mod ON R13 首图与前境 R12 形成平稳递升的炼气期首战节奏（属纠正原有错误基准的自然回归，未擅改任何全局倍率）。
