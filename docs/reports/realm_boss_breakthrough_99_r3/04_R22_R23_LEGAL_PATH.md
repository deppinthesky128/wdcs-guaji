# Stage 18.7-R3｜R22→R23 合法突破路径补证（原版与 Mod 双模式）

> 严格约束：本报告所有验证均**禁止**修改 `bossCategoryKills` / `realmIndex` / 管理命令 / 未来境界装备与地图 / 绕过冷却 / 挑战 `challengeable: false` 对象。所有数据均出自本阶段只读 `tsx` 对真实游戏引擎与推演态 `P0` / `buildBenchmarkPlayerStateForRealm` 的实跑实测。

---

## 1. 原版模式（Mod 关闭）合法路径验证

在原版模式下，推演器合法推演至 `R22` 停留点 `P0`（`realmIndex: 22`, `level: 965`, `maxHp: 285,486,705`, `atk: 41,568,339`, `def: 14,857,681`, 佩戴 `<R23` 合法仙器/装备 `eq_immortal_gold_sword` 等，且已累积 `zhenxian: 43`），**合法解锁地图**：`imperial_pass`（天穹雄关，`minRealmIndex: 21`, `requireImmortal: true`, 前置 `three_thousand_provinces` 已解锁）。

地图内存在 **2 个合法可重复挑战的真仙级 (`zhenxian`) 首领**：

| Boss ID & 名称 | 归类规则 | `challengeable` | 真身保护隔离验证 | 基础数值 | 冷却 (`getEffectiveRespawnSec`) | 合法 R22 `P0` 在线实测 | 合法 R22 `P0` 离线实测 |
|---|---|---|---|---|---|---|---|
| `exotic_supreme_projection`（域外天尊投影） | `VANILLA_BOSS_CATEGORY_FALLBACK` -> `'zhenxian'` | `true`（`!== false`） | 异域投影（非真王本尊） | `HP 340M / ATK 8.8M / DEF 4.95M` | `1200s`（20 分钟） | **胜 (`0.35s`, 余血 `100%`)**，`zhenxian +1` | **胜 (`1 杀`, 无撤退)**，`zhenxian +1` |
| `anlan_projection`（天外古王虚影） | `VANILLA_BOSS_CATEGORY_FALLBACK` -> `'zhenxian'` | `true`（`!== false`） | 与不可挑战真身 `char_anlan` (`challengeable: false`) 严格隔离，数值与定位零修改 | `HP 26B / ATK 620M / DEF 340M` | `1200s`（20 分钟） | **胜 (`9.10s`, 余血 `100%`)**，`zhenxian +1` | 安全撤退 (`0 杀`, `retreatedSafely: true`)；需更多属性或换 `exotic_supreme_projection` 离线挂机 |

- **结论**：原版 R22 玩家无须 Mod、无须未来境界装备/地图，在线与离线均可稳定反复刷取 `exotic_supreme_projection` 并在 99 杀后合法通过 `pill_golden_immortal` + `cultivationXp` 破入 R23 金仙境；在线玩家还可轮换击杀 `anlan_projection` 使效率翻倍。

---

## 2. Mod 模式（`perfect_zhetian` 开启）合法路径验证

在 Mod 模式下，除继承上述 2 个原版投影首领外，V5–V6（地图 `recommendedRealmIndex: 22`, `minRealmIndex: 21`）额外提供 **7 个自动映射为 `'zhenxian'` 的 Mod 首领**（[bossCategorySystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/bossCategorySystem.ts#L48-L55)）。

使用官方 [`buildBenchmarkPlayerStateForRealm(22, { modEnabled: true, mode: 'reachable' })`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/globalBalanceAuditSystem.ts#L291-L420) 构建的 **R22 合法最高可达配装**（`level: 221`, 仅穿戴 V4 预备装备 `eq_v4_*` / 仙器、`HP 7.14B`, `ATK 2.51B`, `DEF 746M`）在开启全局 Mod 数值校准下实测结果：

| Boss ID & 地图 | `modId` | `recRealm` | 自动分类 | 地图解锁前提 | `effRespawnSec` | 在线实测 | 离线实测 |
|---|---|---|---|---|---|---|---|
| `exotic_supreme_projection` (`imperial_pass`) | 无（Mod 校准生效） | `21` | `'zhenxian'`（兜底映射） | `three_thousand_provinces` + 飞升 | `1200s` | **胜 (`1.75s`)** | **胜 (`1 杀`)** |
| `anlan_projection` (`imperial_pass`) | 无（Mod 校准生效） | `21` | `'zhenxian'`（兜底映射） | 同上 | `1200s` | **胜 (`1.40s`)** | **胜 (`1 杀`)** |
| `boss_v5_ab_remnant_commander` (`v5_ancient_battlefield`) | `'perfect_zhetian'` | `22` | `'zhenxian'`（动态映射） | `v5_borderland_outskirts` + `flag_v5_entered` | `1200s` | **胜 (`3.15s`)** | **胜 (`1 杀`)** |
| `boss_v5_af_seal_breaker` (`v5_ancient_frontline`) | `'perfect_zhetian'` | `22` | `'zhenxian'`（动态映射） | `v5_ancient_battlefield` + `flag_v5_entered` | `1200s` | **胜 (`3.85s`)** | **胜 (`1 杀`)** |
| `boss_v5_br_vanguard_captain` (`v5_borderland_ruins`) | `'perfect_zhetian'` | `22` | `'zhenxian'`（动态映射） | `v5_ancient_frontline` + `flag_v5_entered` | `1200s` | **胜 (`3.50s`)** | **胜 (`1 杀`)** |
| `boss_v5_dg_frontline_duelist` (`v5_imperial_pass_citadel`) | `'perfect_zhetian'` | `22` | `'zhenxian'`（动态映射） | `v5_borderland_ruins` + `flag_v5_imperial_pass_permit` | `1200s` | **胜 (`3.50s`)** | **胜 (`1 杀`)** |
| `boss_v6_sa_rift_warden` / `boss_v6_bw_outpost_commander`（V6 梯次） | `'perfect_zhetian'` | `22` | `'zhenxian'`（动态映射） | V5 帝关 + `flag_v6_*` | `1200s` | V4 初装在线超时(`6.75s`)，需 V5 装/药水 | 离线 **胜 (`1 杀`)** |

### V11 抽查核实：`v11_boss_ashen_ferryman`

- **实测数据**：位于 `v11_ashen_blood_river`，`modId: 'perfect_zhetian'`，`recommendedRealmIndex: 27`，`resolveBossCategory` 返回 **`'xianwang'`（仙王级首领，R27 对应）**，并非 `'zhenxian'`；地图 `unlockCondition.minRealmIndex: 27`，R22 玩家无法提前越界进入 V11 刷榜。

---

## 3. R22 合法性结论

无论是 **Vanilla（Mod 关闭）** 还是 **Mod（`perfect_zhetian` 开启）**，均已通过零作弊、零未来装备/地图、零篡改状态的高仿真代码实测，证明 `R22 -> R23` 的 99 次真仙级首领累计路径完全可达且可稳定结算。同时揭示了一项重要实战注意事项：**若玩家长期以 Mod OFF 推进至 R22 再中途开启 Mod，未预先解锁 V4/V5 支线装备时直面 Mod 全局校准 Boss（`7.998T–17.7T` 气血）会被击退**，此时需先在对应时代补齐 Mod 功法/天赋/装备后再挑战，或切回原版挑战原版投影——两种均属合法规则内的策略选择，无死锁风险。
