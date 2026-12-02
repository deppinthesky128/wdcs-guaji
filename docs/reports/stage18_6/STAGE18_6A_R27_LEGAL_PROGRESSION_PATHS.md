# Stage 18.6-A｜R27 合法成长路径与六样本实测验证报告（Legal Progression Paths）

- **审计基线 SHA**：`49fb9201f3ebbdb4ba87d5659b3810e000e8901c`（`deppinthesky128/wdcs-guaji` @ `main`）
- **实际调查范围**：严格依照游戏真实引擎构造 R27 合法入场样本（排除 R27 本境 `end_xianwang_*` 掉落装、`noPity` 稀有装与未来境界 `R28+` 装备，排除测试注入属性与非法道具），覆盖 **样本 A–F** 及 **V11 武器对照组 / `eq_xianwang_void_halberd` 对照组 / Vanilla (Mod OFF) 组** 在在线（20 种子 × 60s `tickCombat`）与离线（3600s `calculateAndApplyOfflineProgress`）下的真实推进表现。
- **核心源码文件路径**：
  - [`src/game/systems/globalBalanceAuditSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/globalBalanceAuditSystem.ts#L291-L420)
  - [`src/game/systems/daoTreeSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/daoTreeSystem.ts)
  - [`src/game/data/daoTreeData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/daoTreeData.ts)
  - [`src/game/data/combatStylesData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/combatStylesData.ts)
  - [`src/game/systems/combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts)
  - [`src/game/systems/offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts)
  - [`src/game/systems/ultimateAncientLandSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/ultimateAncientLandSystem.ts#L692-L1065)
- **关键函数与数据结构**：`buildBenchmarkPlayerStateForRealm`、`getTalentEffectiveMinRealm`、`syncDaoTreePointsForRealm`、`unlockDaoNode`、`startCombatActivity`、`tickCombat`、`calculateAndApplyOfflineProgress`、`observeAboveHeavensChannel`。
- **历史 CSV 基线核验**：本报告生成前已确认 23 份受保护历史 CSV `checked=23, mismatched=0`（未执行任何写 CSV 测试）。

---

## 一、合法入场样本约束与真伪路径甄别

所有受测样本严格遵循以下合法性前置（与 [`globalBalanceAuditSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/globalBalanceAuditSystem.ts#L291-L420) 对齐并进一步剔除任何 `end_xianwang_*` / `R28+` 掉落）：
1. **境界与等级**：`realmIndex = 27`（仙王）、`level = 271`、所有技能 `Lv.99`、已觉醒天灵根、已配备 R27 前最高合法功法与 `excludeCurrentRealmBosses: true` 下全部已解锁天赋神通（100% 领悟）、神兽 `pet_kunpeng_chick` Lv.120（4 阶）。
2. **合法道树点数**：`syncDaoTreePointsForRealm` 实得 **`406` 点**，足以点亮任意主干路线至双 T7 Keystone（严格区别 `刀修一刀斩` 与 `刀修开天` 两条 Keystone 路径）。
3. **合法装备集合（无 `eq_xianwang_void_halberd`）**：
   - 主武器：`eq_emperor_dao_blade`（R24，可由 R24 材料炼器，5.2x）或 `eq_v10_dam_warden_sword`（样本 B）/ `eq_v11_seal_origin_sword`（对照组 G）。
   - 防具/饰品：`eq_xianwang_crown_armor`（R26 `end_xianzun_1..10` 掉）、`eq_sky_tread_immortal_pants`（R27 Lv.40 锻造）、`eq_immortal_king_gauntlets`（R26 锻造）、`eq_hunyuan_emperor_belt`（R26 锻造）、`eq_eternal_mirror_eyewear`（R25 锻造）、`eq_venerable_dao_earring`（R24 锻造）、`eq_golden_immortal_crown`（R23 锻造），一律 `enhanceLevel = 0`。
4. **“理论可配方”与“真实合法可达”严格区分**：
   - `eq_quasidi_abyss_halberd` 虽可在 R27 时集齐材料并完成工坊制作，但受 `reqRealmIndex: 28` 拦截**实际不可穿戴**，不计入 R27 合法战力；
   - `eq_v11_seal_origin_sword` 需在第十卷满足 `ultimateLandLayer >= 5 && corpseEmperorRevealStage >= 5` 后触发 [`observeAboveHeavensChannel`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/ultimateAncientLandSystem.ts#L992-L1065) 拿到 `flag_v11_above_heavens_coords`，再打通 V11 前 7 张净化图与 `v11_boss_source_reflection`（实测样本 A/C 可在 ~18–19s 击败），**属于极深支线可达，但其数值仅 `5.2e9` 依然不足以突破 R27 主线禁域**。

---

## 二、Mod ON 六类合法样本 + 对照组全量仿真结果

> 说明：以下全部数据由基于当前 `main`（`49fb920`）源码的只读仿真脚本实跑获得（在线 20 随机种子 × 60 秒上限；离线 3,600 秒结算）。

| 样本代号 | 构筑配置（流派 / 道树 / 武器） | 面板属性（ATK / DEF / MaxHP / Spd） | `end_xianzun_1`（R26） | `dark_quasi_emperor_echo`（R28试炼） | `v10_dam_corpse_belt` 小怪 `mob_v10_cb_ash_wisp` | **`end_xianwang_1`（R27 首个禁域 Boss）** |
|---|---|---|---|---|---|---|
| **样本 A**（初入无R27专武） | `sword` / 无道树 / `eq_emperor_dao_blade` | `2.832e13` / `2.347e14` / `4.017e15` / `3.2` | **100%**（`0.43s`） | **100%**（`0.40s`） | **0%**（20死）\| 离线 `0杀/撤退` | **0%**（20死）\| 离线 `0杀/撤退` |
| **样本 B**（常规 V10 锻造） | `sword` / 剑道树 / `eq_v10_dam_warden_sword` | `4.015e13` / `1.878e14` / `3.494e15` / `3.2` | **100%**（`0.43s`） | **100%**（`0.40s`） | **0%**（20死）\| 离线 `0杀/撤退` | **0%**（20死）\| 离线 `0杀/撤退` |
| **样本 C**（剑修完全体） | `sword` / 剑道树 / `eq_emperor_dao_blade` | `4.022e13` / `1.878e14` / `3.494e15` / `3.2` | **100%**（`0.43s`） | **100%**（`0.40s`） | **0%**（20死）\| 离线 `0杀/撤退` | **0%**（20死）\| 离线 `0杀/撤退` |
| **样本 D1**（刀修·一刀斩） | `blade` / 刀树 `一刀斩+三叠浪` / `eq_emperor_dao_blade` | `1.324e14` / `2.488e14` / `4.017e15` / `0.5` | **100%**（已验证高胜率） | **100%** | **0%**（`5.05s`亡）\| 离线 `0杀/撤退` | **0%**（`0.85s`亡）\| 离线 `0杀/撤退` |
| **样本 D2**（刀修·开天） | `blade` / 刀树 `开天`（无视防御×3）/ `eq_emperor_dao_blade` | `1.268e14` / `2.488e14` / `4.017e15` / `1.0` | **100%**（`1.10s`） | **100%**（`1.10s`） | **35%（7/20，`7.53s`胜 / `2.73s`亡）** \| 离线 `0杀/撤退` | **0%**（`0.88s`亡）\| 离线 `0杀/撤退` |
| **样本 E**（体修·不动明王+万劫） | `body` / 体道树 `不动明王+万劫不磨+不灭金身` / `eq_emperor_dao_blade` | `2.532e13` / `7.213e14` / `1.549e16` / `3.2` | **100%**（`2.06s`） | **100%**（`0.40s`） | **0%**（15死/5超时）\| 离线 `0杀/撤退` | **0%**（20死）\| 离线 `0杀/撤退` |
| **样本 F**（五行+身法道树混修） | `five_elements` / 身法道树 / `eq_emperor_dao_blade` | `2.600e13` / `2.282e14` / `3.655e15` / `3.5` | **100%**（`0.43s`） | **100%**（`0.40s`） | **0%**（20死）\| 离线 `0杀/撤退` | **0%**（20死）\| 离线 `0杀/撤退` |
| **对照 G**（穿 V11 武器） | `sword` / 剑道树 / `eq_v11_seal_origin_sword` | `4.813e13` / `1.891e14` / `3.515e15` / `3.2` | **100%**（`0.43s`） | **100%**（`0.40s`） | **0%**（20死）\| 离线 `0杀/撤退` | **0%**（20死）\| 离线 `0杀/撤退` |
| **对照 H**（持 R27 掉落戟） | `sword` / 剑道树 / **`eq_xianwang_void_halberd`** | **`4.487e17`** / `1.878e14` / `3.494e15` / `3.2` | **100%**（`0.40s`） | **100%**（`0.40s`） | **100%**（`0.43s`）\| 离线 `3,131杀` | **100%**（`0.43s`）\| 离线 `1杀` |

> **附 V11 试炼实测**：样本 A–G 在 Mod ON 下挑战 V11 第十图 Boss `v11_boss_source_reflection`（`hp=1.00e15, atk=1.70e12, def=1.75e12`）全部 **100% 胜率（17.7s–30.3s）**，可见 V11 与 V10 战斗带之间存在明显的数值脱节（详见报告三）。

---

## 三、Vanilla（Mod OFF）合法样本仿真结果

在原版模式下，玩家不享有 Mod 扩展天赋值与 V8–V11 系统加权，全部 R27 入场样本使用 `eq_emperor_dao_blade`（`4.5e7` baseATK）与 R26 `eq_xianwang_crown_armor`：

| Vanilla 样本 | 构筑配置 | 面板 ATK / DEF / MaxHP / Spd | `end_xianzun_1` (`def=4.10e13`) | `dark_quasi_emperor_echo` (`def=2.80e12`) | **`end_xianwang_1` (`hp=6.75e17, atk=6.25e16, def=4.10e16`)** |
|---|---|---|---|---|---|
| **V_A**（剑·无道树） | `sword` / none / `eq_emperor_dao_blade` | `5.526e12` / `4.115e13` / `1.090e15` / `3.2` | **100%**（`0.43s`） | **100%**（`0.43s`） | **0%（20死）** \| 离线 `0杀/撤退` |
| **V_C**（剑道树） | `sword` / 剑道树 / `eq_emperor_dao_blade` | `7.847e12` / `3.292e13` / `9.479e14` / `3.2` | **100%**（`0.43s`） | **100%**（`0.43s`） | **0%（20死）** \| 离线 `0杀/撤退` |
| **V_D1**（刀·一刀斩） | `blade` / 刀一刀斩 / `eq_emperor_dao_blade` | `1.628e13` / `4.362e13` / `1.090e15` / `0.5` | **100%** | **100%** | **0%（`2.27s`亡）** \| 离线 `0杀/撤退` |
| **V_D2**（刀·开天） | `blade` / 刀开天 / `eq_emperor_dao_blade` | `1.559e13` / `4.362e13` / `1.090e15` / `1.0` | **100%**（`1.10s`） | **100%**（`1.15s`） | **0%（`2.04s`亡）** \| 离线 `0杀/撤退` |
| **V_E**（体道树） | `body` / 体道树 / `eq_emperor_dao_blade` | `5.117e12` / `1.072e14` / `3.445e15` / `3.2` | **100%**（`1.27s`） | **100%**（`1.57s`） | **0%（20死）** \| 离线 `0杀/撤退` |
| **V_H（对照）** | `sword` / 剑道树 / **`eq_xianwang_void_halberd`** | **`8.817e16`** / `3.292e13` / `9.478e14` / `3.2` | **100%**（`0.40s`） | **100%**（`0.40s`） | **100%（`0.40s`）** \| 离线 `1杀` |

---

## 四、关于替代路径与越境兜底路径的验证结果

1. **非武器成长系统（体修反伤/不动明王、刀修开天无视防御）能否在 R27 本境替代武器？**
   - **体修 `E_Body`**：虽然 `万劫不磨` 将单次受击压至最大气血 `10%`，使存活从 `0.85s` 延长到约 `6.0s`（10 刀），但 `不动明王` 附加伤害仅 `def * 1.0 + maxHp * 0.02 ≈ 1.03e15`，而 `end_xianwang_1` 血量高达 `1.21e20`，需 `11.7 万` 次命中且回血丹 `pill_endgame_xianzun_elixir` 每次仅回复 `5e12`（占血条 `0.03%`），**6 秒内必定耗尽气血阵亡，不构成有效替代路径**。
   - **刀修 `D2_BladeKaitian`**：仅在 `v10_dam_corpse_belt` 普通怪 `mob_v10_cb_ash_wisp` 上因完全无视 `3.58e17 DEF` + `3×` 伤害而出现 **`35%` 在线偶然胜率**（离线仍为 `0杀/撤退`），但 `v10_dam_corpse_belt` 不产出 `eq_xianwang_void_halberd`；面对 `end_xianwang_1`（HP 是 V10 小怪 `6.6×` 且自带高攻高闪 `ignoreDef/Dodge`），胜率仍为 **`0%`**。
   - **单独记录刀修机制影响（按任务书第 3.4 节要求隔离）**：`blade_charge_8x_crit`（一刀斩）锁攻速 `0.5/s`（2.0s/刀）在 `D1` 中表现为更快的先手暴毙（`0.85s` 未及出刀即死亡），进一步压低 `v10_dam_corpse_belt` 表现（从开天 `35%` 降至 `0%`）；**但哪怕改用攻速 `1.0` 且无视防御的 `开天`，依然 `0%` 击败 `end_xianwang_1`**，证明卡点根因是“R27 缺少可用武器”，而非刀修流派独有缺陷。
2. **R28 跳境后回刷路径验证（`R24 dark_quasi_emperor_echo -> R28 -> 锻造 eq_quasidi_abyss_halberd -> 回刷 R27`）**：
   - 上表中全样本 A–G 与 V_A–V_E 在 `dark_quasi_emperor_echo` 均为 **100% 胜率（0.40s–1.57s）**，只要修为攒够 `8.1648e15` 并炼出 `pill_quasi_emperor`，即可无视 R27 `endgame_xianwang_domain` 直接晋升 R28；
   - 晋升 R28 后凭全地图/前序材料锻造 `eq_quasidi_abyss_halberd` + `astral_armor` + `void_greaves`（Mod ON 达 `4.503e22 ATK`；Vanilla 达 `9.384e21 ATK`），回打 `end_xianwang_1` 均为 **`0.4s` 100% 秒杀**。

---

## 五、结论与未确认事项

- **结论**：样本 A–F 与对照组 G/H（覆盖 Mod ON 与 Vanilla OFF）严密证明：在**不跳境突破 R28**的前提下，没有任何合法常规构筑能依靠 R27 入场前的武器与其他系统正面击败 `end_xianwang_1` 并获得第一把 `eq_xianwang_void_halberd`；唯一可获得该武器的方式是先借 R24 弱 Boss 突破至 R28 后反手回刷。
- **未确认事项**：若玩家额外通过海量离线时间将境界无上限属性点或 `pet_kunpeng_chick` 升至极端高等级（由于 `Model_B_SoftCap` 宠物 ATK 渐近上限为 `15.85 + 220 = 235.85×`，对 `pet_kunpeng_chick` `baseAtk=52` 上限仍不足 `2e4`，相对 `realm.bonuses.atk=1.35e11` 可忽略），唯一可能微调数值的仅剩极高主角 `level`（`attrs.strength` 上限 `1e8`，贡献攻击亦不超过 `10^10`），经数学边界确认均无法跨越 `4` 个数量级的武器差距。
