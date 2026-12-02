# 首领分类体系扩展与统一解析映射（BossCategory Mapping）

## 1. BossCategory 10 分类与中文文案映射

在 `src/game/types.ts` 中扩展为完整 10 分类，并通过 `src/game/systems/bossCategorySystem.ts` 向 `realmSystem.ts`、`talentsSystem.ts`、`CultivationView.tsx` 统一输出 `BOSS_CATEGORY_LABELS`：

| 分类标识 | 中文名称 | 新增/既有 | 对应主要阶段 |
|---|---|---|---|
| `zhenxian` | 真仙级首领 | 新增 | R22 真仙 → R23 金仙 |
| `jinxian` | 金仙级首领 | 新增 | R23 金仙 → R24 太乙金仙 |
| `taiyi` | 太乙金仙级首领 | 新增 | R24 太乙金仙 → R25 大罗金仙 |
| `daluo` | 大罗金仙级首领 | 新增 | R25 大罗金仙 → R26 仙尊 |
| `xianzun` | 仙尊级首领 | 既有保留 | R26 仙尊 → R27 仙王（及 R29 999） |
| `xianwang` | 仙王级首领 | 既有保留 | R27 仙王 → R28 准仙帝（及 R29 999） |
| `quasidi` | 准仙帝级首领 | 既有保留 | R29 仙帝 999（及准仙帝阶） |
| `xiandi` | 仙帝级首领 | 既有保留 | 仙帝阶 |
| `jidao` | 祭道级首领 | 既有保留 | 祭道阶 |
| `beyond_jidao` | 祭道之上级首领 | 既有保留 | 祭道之上阶 |

---

## 2. 统一解析函数 `resolveBossCategory` 四级优先级

实现于 `src/game/systems/bossCategorySystem.ts`：

1. **第一优先级（非 Boss 过滤）**：`if (!monster || monster.tier !== 'boss') return undefined;`（普通、精英、珍宝奇兽及非怪物对象一律不计入）。
2. **第二优先级（显式标注优先）**：若 `isBossCategory(monster.bossCategory)` 成立，直接返回该显式分类（含 `endgameBossData.ts` 60 席位序列首领、12 席 `special_boss_*`、`aboveHeavensWorldData.ts` 5 名 V11 首领）。不被所在地图 `recommendedRealmIndex` 覆盖。
3. **第三优先级（原版五尊投影/残影兜底映射）**：
   - `exotic_supreme_projection`（域外天尊投影）→ `zhenxian`
   - `anlan_projection`（天外古王虚影）→ `zhenxian`
   - `forbidden_zone_shadow`（绝域至尊投影）→ `jinxian`
   - `sea_king_remnant`（仙海巨头·暗渊仙王）→ `taiyi`
   - `dark_quasi_emperor_echo`（终极古域·黑暗准仙帝投影）→ `daluo`
4. **第四优先级（未显式标注的 Mod 首领按地图推荐境界自动归类）**：
   - 经全仓扫描验证，全部 Mod 新增怪物均带有显式 `monster.modId`（`'perfect_zhetian'`），且全仓不存在缺失 `modId` 的 Mod 首领或误带 `modId` 的原版首领；且不修改原始 `monster.bossCategory` 字段以保持 `globalBalanceData.ts` 中 `!monster.bossCategory` 区域梯次数值校准不变量。
   - 仅当 `Boolean(monster.modId)` 成立且 `MAPS[monster.mapId]?.recommendedRealmIndex` 为整数 `22..29` 时，自动映射为 `zhenxian`（22）、`jinxian`（23）、`taiyi`（24）、`daluo`（25）、`xianzun`（26）、`xianwang`（27）、`quasidi`（28）、`xiandi`（29）。
   - 未显式标注的原版 Boss（如 `xiangu_war_remnant`、`corpse_emperor_remnant`、`kunpeng_remnant`）、未知地图或非法境界索引均严格返回 `undefined`。
   - 原著真身保护契约（`EXOTIC_MANIFESTATION_LAYERS` 高层 `challengeableInVol6: false`、`IMMORTAL_KING_TRUE_PROFILES` `challengeable: false` 与鲲鹏五阶边界）完全保留未动。
