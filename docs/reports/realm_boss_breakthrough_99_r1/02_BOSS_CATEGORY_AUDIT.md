# Stage 18.7-R1｜BossCategory 分类规则与数据源审查

## 1. 分类类型、常量与中文标签核查

- **证据等级**：`[已通过源码证据确认]` + `[已通过测试确认]`
- **核心文件**：
  - [types.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L144-L155)
  - [bossCategorySystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/bossCategorySystem.ts#L6-L46)
  - [endgameBossData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L22-L28)
  - [talentsSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/talentsSystem.ts#L19)

核对结果：

1. `BossCategory` 共定义 10 个枚举值：`zhenxian`、`jinxian`、`taiyi`、`daluo`、`xianzun`、`xianwang`、`quasidi`、`xiandi`、`jidao`、`beyond_jidao`，顺序清晰完整。
2. `BOSS_CATEGORY_LABELS`（`bossCategorySystem.ts:20-31`）与 `ALL_BOSS_CATEGORIES`（`bossCategorySystem.ts:6-17`）一一对应，全部为完整中文标签，不存在空串或英文原始 ID 泄漏。
3. [endgameBossData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L22-L28) 使用 `EndgameSequentialCategory = Extract<BossCategory, 'xianzun' | 'xianwang' | 'quasidi' | 'xiandi' | 'jidao' | 'beyond_jidao'>` 收窄 `TIER_BASE` 与 `buildSequentialTierBosses`，未污染现有终局 Boss 表配置。
4. **`R1-OBS-01`（`P3` 轻度文案差异）**：[talentsSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/talentsSystem.ts#L19) 删除了旧的局部常量 `BOSS_CATEGORY_LABELS` 并改为复用共享常量后，`jidao` 与 `beyond_jidao` 的展示标签由 `'祭道始祖级首领'`、`'祭道之上首领'` 变为 `'祭道级首领'`、`'祭道之上级首领'`。该变动未引发任何类型或测试错误，且统一了全局展示口径。

---

## 2. `resolveBossCategory` 分类优先级与边界审查

源码路径：[bossCategorySystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/bossCategorySystem.ts#L113-L145)

实际优先级顺序逐项核对：

1. **首领判定拦截**：`if (!monster || monster.tier !== 'boss') return undefined;` —— `normal`、`elite`、`treasure` 及空值全部严格返回 `undefined`。
2. **显式字段优先**：`if (monster.bossCategory) return monster.bossCategory;` —— 优先级最高，优先于原版兜底表和地图推荐境界。
3. **原版兜底映射 (`VANILLA_BOSS_CATEGORY_FALLBACK`)**：
   - `exotic_supreme_projection` -> `'zhenxian'`
   - `anlan_projection` -> `'zhenxian'`
   - `forbidden_zone_shadow` -> `'jinxian'`
   - `sea_king_remnant` -> `'taiyi'`
   - `dark_quasi_emperor_echo` -> `'daluo'`
4. **Mod 首领动态境界映射 (`MOD_REALM_BOSS_CATEGORY_MAP`)**：
   - 仅当 `monster.modId` 存在时才查询 `mapsRegistry[monster.mapId]`。
   - 严格校验 `Number.isInteger(recRealm)` 且落在 `MOD_REALM_BOSS_CATEGORY_MAP`（R22 `'zhenxian'` ~ R29 `'xiandi'`）区间；超出范围（如 19、21、30）、`NaN`、浮点数（22.5）或未知地图均返回 `undefined`。
5. **非 Mod 未显式标注首领防劫持**：若 `!monster.modId` 且不在 `VANILLA_BOSS_CATEGORY_FALLBACK` 中，即使位于高阶地图也返回 `undefined`。

### 边界输入核验结果（源码与 live eval / 测试 10.1 双重确认）

| 测试情形 | 期望输出 | 实际核验输出 | 状态 |
|---|---|---|---|
| `modId + tier: 'normal'/'elite'/'treasure'` | `undefined` | `undefined` | `[已通过测试确认]` |
| `tier: 'boss'` + 无 `modId` + 无显式分类（R22+ 图，如 `xiangu_war_remnant` / `corpse_emperor_remnant` / `kunpeng_remnant`） | `undefined` | `undefined` | `[已通过测试确认]` |
| `modId` + 不存在 `mapId` / `recommendedRealmIndex = 19, 21, 30, NaN, 22.5` | `undefined` | `undefined` | `[已通过测试确认]` |
| 显式 `bossCategory: 'quasidi'` 覆盖 R22 图与 `VANILLA_BOSS_CATEGORY_FALLBACK` | `'quasidi'` | `'quasidi'` | `[已通过测试确认]` |
| V5–V10 Mod 首领（如 `boss_v5_ab_remnant_commander` ~ `boss_v10_cb_ridge_warden`） | `'zhenxian'` ~ `'xianwang'` | 一一匹配 | `[已通过测试确认]` |
| V11 首领（如 `v11_boss_ashen_ferryman` 等推荐 R27 图未显式覆盖首领） | `'xianwang'` | `'xianwang'` | `[已通过源码证据确认]` |

**结论**：未发现高估等级、普通怪污染、原版老首领被劫持或越界崩溃缺陷。
