# Stage 18.5-C｜R26–R29 境界数值跃迁与乘区精度专项审计报告

- **审计数据源**：[`realms.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/realms.ts#L728-L843)、[`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L61-L65,L240-L300)、[`endgameBossData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L22-L476)、[`statsSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts#L401-L991)

---

## 一、A1：R26–R29 核心数据基线（Mod ON 与本体拆解）

### 1.1 境界纯基础面板 vs 人物去装备合成基线 vs Mod ON 怪物基线

采用 [`buildBenchmarkPlayerStateForRealm`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/globalBalanceAuditSystem.ts#L291-L420)（`reachable` 合法可达天赋与功法、无道树、无临时丹药、无称号）并与 [`REALM_BALANCE_BENCHMARKS`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L61-L65) 及代表地图实测对比：

| 境界 | Index | 代表地图 | 纯 `realm.bonuses` (HP / ATK / DEF) | 去装备总面板 `NoGear` (HP / ATK / DEF) | 全合法高配总面板 `HighGear` (HP / ATK / DEF) | 代表正常怪 HP / ATK / DEF (Mod ON) | 代表首领 HP / ATK / DEF (Mod ON) |
|---|---:|---|---:|---:|---:|---:|---:|
| **R26 仙尊** | 26 | `v9_dark_tide_waters` / `endgame_xianzun_domain` | `1.20e11` / `1.12e10` / `7.40e9` | `1.691e13` / `2.409e12` / `9.511e11` | `3.719e15` / `2.469e12` / `2.195e14` | `3.84e15` / `1.61e15` / `2.96e12` (`mob_v9_dt_mist_stalker`) | `1.03e16` / `4.91e14` / `8.64e11` (`end_xianzun_1`) |
| **R27 仙王** | 27 | `v10_dam_corpse_belt` / `endgame_xianwang_domain` | `1.45e12` / `1.35e11` / `9.00e10` | `2.042e14` / `3.023e13` / `1.177e13` | `4.079e15` / `3.380e17` / `2.500e14` | `1.83e19` / `3.99e16` / `3.58e17` (`mob_v10_cb_ash_wisp`) | `1.21e20` / `2.48e16` / `2.56e17` (`end_xianwang_1`) |
| **R28 准仙帝** | 28 | `endgame_quasidi_domain` | `2.20e13` / `2.05e12` / `1.38e12` | `5.476e15` / `7.663e14` / `3.182e14` | `8.632e23` / `7.567e22` / `4.001e23` | `8.40e24` / `1.35e23` / `1.21e23` (`基准 Normal`) | `1.16e26` / `1.95e23` / `1.82e23` (`end_quasidi_1`) |
| **R29 仙帝** | 29 | `endgame_xiandi_domain` → `endgame_beyond_jidao_domain` | `2.80e15` / `2.60e14` / `1.75e14` | `1.123e18` / `1.507e17` / `6.472e16` | `1.605e41` / `1.855e37` / `8.876e38` | `1.26e31` / `2.93e29` / `1.46e29` (`基准 Normal`) | `1.73e32`~`8.00e41` (`end_xiandi_1`→`beyond_dao_10`) |

> [!NOTE]
> `NoGear`（含 `Lv = 1 + 10*r`、基础属性 `5 + 20*r`、满级技能/功法、Active Pet、全部合法可达天赋神通）中，`realm.bonuses` 是唯一占主导的底座（等级和自由点在后期 `~2.5×(1+10r)` 属万级常数），再经天赋乘区（R26 `163.36×` → R29 `462.76×`）放大形成 `NoGear` 基准；`HighGear` 则额外叠加终局装备原始白字（以无强化、自带品阶计）。

---

## 二、A2：相邻境界增长倍数与相对强度比值审计

`增长倍数 = 后一境界数值 / 前一境界数值`：

| 跃迁区间 | 纯 `realm.bonuses` (HP / ATK) | 人物 `NoGear` (HP / ATK) | 人物 `HighGear` (HP / ATK) | Mod ON 基准普通怪 (HP / ATK / DEF) | Mod ON 基准首领 (HP / ATK) | 相对强弱差诊断 |
|---|---|---|---|---|---|---|
| **R26 → R27** | `12.08×` / `12.05×` | `12.07×` / `12.55×` | **`1.10×`** / **`1.37×10^5×`** | **`1.18×10^4×`** / `61.1×` / **`2.99×10^5×`** | **`1.18×10^4×`** / `50.4×` | **ATK 与 DEF 脱节**：玩家无 halberd 仅 `12.55×`，而怪 DEF 跃 **`298,611×`**；拿到 halberd 后玩家 HP 停滞 `1.10×` 而 ATK 飙 `13.7万×` |
| **R27 → R28** | `15.17×` / `15.19×` | `26.82×` / `25.35×` | **`2.12×10^8×`** / **`2.24×10^5×`** | **`9.55×10^5×`** / **`7.03×10^6×`** / **`7.03×10^5×`** | **`9.55×10^5×`** / **`7.89×10^6×`** | **结构同步（依靠锻造装）**：玩家全套 R28 可锻造装（`quasidi_*`）贡献 `+10^8×`，与怪跨度匹配 |
| **R28 → R29** | `127.27×` / `126.83×` | `205.10×` / `196.71×` | **`1.86×10^17×`** / **`2.45×10^14×`** | **`1.50×10^6×`** / **`2.17×10^6×`** / **`1.21×10^6×`** | **`1.50×10^6×`** / **`2.41×10^6×`** | **跨度可控但分化为两段**：先靠 `xiandi_*` 过渡（~`10^6×`），再由 `jidao`/`beyond` 接管上探 `10^37–10^41` |

### 2.1 R29 后顺序终局禁域（`jidao` 与 `beyond_jidao`）独立阶梯

[`calibrateBeyondR29SequentialBoss`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L283-L301) 对 R29 内部三层顺序禁域实施几何插值：
- `end_xiandi_1..10`（Mod ON）：HP `1.73e32 → 3.14e32`，ATK `4.71e29 → 8.57e29`（匹配 `eq_xiandi_dawn_halberd` 阶）。
- `end_jidao_1..10`（Mod ON）：HP `1.20e37 → 4.80e37`，ATK `4.20e32 → 7.00e32`（相对 `xiandi_10` 再跨 **`3.82×10^4× HP` / `490× ATK`**）。
- `beyond_dao_1..10`（Mod ON）：HP `2.00e41 → 8.00e41`，ATK `1.40e40 → 2.20e40`（相对 `jidao_10` 再跨 **`4.17×10^3× HP` / `2.00×10^7× ATK`**）。
- `special_boss_copper_coffin_lord`：固定基准 `3.14e39 HP / 8.57e36 ATK / 3.95e36 DEF`（实为低于 `beyond_dao_1` 的专属极低概率掉落挑战首领）。

---

## 三、A3：后期属性乘区链条与大数精度审计

依据 [`computeDerivedStats`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts#L401-L991) 逐层源码追踪（精确计算顺序）：

1. **加法基础汇总层**（第 422–620 行）：
   - `realm.bonuses` + 全部穿戴装备（`baseStats * RARITY_META.statMult * (1 + enhanceLevel*0.1)` + `affixes`）+ 战斗/仙道技能 + 装备功法被动 + 激活宠物固定值 + 等级/基础属性转换 (`10 + level*2.5 + strength*2.4`)。
   - **关键结论**：在 R27–R29，本层 **100% 由装备 `baseStats * rarityMult` 垄断**（例如 R29 仙帝 `realm.bonuses.atk = 2.60e14` 仅为 `eq_xiandi_dawn_halberd` `6.5e25` 的 `1 / 2.5e11`）。
2. **串联百分比乘法叠加层**（第 623–912 行，每步独立 `Math.round(val * (1 + pct))`）：
   - 宗门被动 (`sect`) × 战斗流派 (`styleDef.passives`) × 战前丹 (`activeBuffs`) × 鲲鹏传承 (`kpBonus`) × 上界协同 (`upperSyn` max +18%) × 九天 (`nhBonus`) × 异域 (`erBonus`) × 边荒 (`bwBonus`) × 仙域 (`idBonus`) × 界海 (`seaBonus`) × 终极古地 (`ualBonus`) × V11 (`v11Bonus`) × **天赋神通总合乘区 (`tb`: R26 `163.36×`, R27 `177.48×`, R28 `298.23×`, R29 `462.76×` ATK)** × 称号 (`titleBonuses`) × 祭道之上丹药 (`beyondDaoBonuses`) × 道树 (`daoB`, 如 Blade 额外 `2.56×`)。
   - **乘法膨胀核查**：V5–V11 各自乘区仅微幅增益（单项约 `+4%~+40%`），真正将基础装放大 2–3 个数量级的是 **天赋神通乘区（最高 `~463×`）** 与 **道树（`~2.56×`）**；**各天赋内部是加法累加进 `tb.atkPct`，并非指数连乘**，未产生失控超指数爆炸。
3. **数值精度与溢出现状核查（实测结果）**：
   - JavaScript 双精度浮点上限为 `Number.MAX_VALUE ≈ 1.797e308`，目前终局最大数值为 `8.00e41`（HP）与 `1.60e41`（玩家 HP），**距离浮点溢出极远，`Number.isFinite` 恒为 `true`，零 `NaN`/`Infinity`**。
   - **整点精度边界（`INFO` / `P3`）**：自 **R27 ATK (`2.52e18`) 起及 R28–R29 全部面板 (`10^23–10^41`)** 均已超出 JS 安全整数上限 `Number.MAX_SAFE_INTEGER = 9.007e15`。此时 `Math.round` 对末位十进制 `±1` 无影响（IEEE-754 仍保留约 `15–17` 位十进制有效数字，相对误差 `< 10^-15`），**对相对比例计算与战斗胜负无任何失真影响**，仅属大数引擎固有表现。
