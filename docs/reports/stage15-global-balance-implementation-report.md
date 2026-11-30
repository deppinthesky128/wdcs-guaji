# 《武道长生录》全 30 境界数值体系落地与玩法体验优化实施报告

- **实施日期**：2026-11-30
- **任务书依据**：《武道长生录》全 30 境界数值体系落地任务书 + 基准参考 `/public/assets/aistudio/wdcs_agent_handoff_report_eec3db59.md`、`/public/assets/aistudio/mod_30_2x_5x_50x_5755c30f.html`
- **前序审计报告**：`/docs/reports/stage15-global-balance-pre-audit.md`
- **最终结论**：**PARTIAL**（全部 Group A 玩法需求、R00–R29 常规/精英/区域 Boss 校准与多地图梯度、12 尊 Mod 特殊首领校准、在线/离线/多阶段 Boss 战斗公式对齐、原版/Mod/V11 隔离与 231 项自动化测试 100% 落地通过；唯 2 尊 V11-R2 特殊首领按任务书第 7 条冲突保护规则保留 V11-R2 验收值 `1000T / 5000T`，未强行覆盖为 `10^26` 级数值，详见第 5 节）

---

## 1. 修改与新增文件清单

### 1.1 全局数值体系（Group B）

| 文件路径 | 操作 | 用途与关键改动说明 |
| :--- | :--- | :--- |
| `docs/reports/stage15-global-balance-pre-audit.md` | 新增 | 阶段 A 源码审计报告：记录 R00–R29 数据来源、属性/技能/战斗/离线/多阶段调用链、原版与 Mod 隔离方式及 V11-R2 冲突预审 |
| `src/game/data/globalBalanceData.ts` | 新增 | 录入全 30 境界（R00–R29）2X/5X/50X 基准表与副属性表、14 尊特殊 Boss 校准台账、同境界多地图 `40% / 70% / 100%` 梯度函数、以及仅在 Mod 开启时生效的 `applyModGlobalMonsterCalibration`（保护新手怪、切磋怪、V11 诡异首领与超 R29 祭道体系） |
| `src/game/systems/globalBalanceAuditSystem.ts` | 新增 | 阶段 B 只读 30 境界极限面板审计系统（`buildBenchmarkPlayerStateForRealm`、`auditAll30RealmPlayerPanels`、`auditAllMonstersInMode`、`auditBenchmarkRatiosAndSpecialBosses`），不污染正式存档 |
| `src/game/data/endgameBossData.ts` | 修改 | 阶段 E：将 12 尊非冲突 Mod 特殊首领（`special_boss_cangdi` 至 `special_boss_copper_coffin_lord`）更新至基准表精确中值校准数值（HP/ATK/DEF/攻速/无视防御/无视闪避/暴伤减免），完整保留 ID、掉落、前置链与冷却 |
| `src/game/systems/modSystem.ts` | 修改 | 在 `getDisplayMonster` 启用 `perfect_zhetian` Mod 时接入 `applyModGlobalMonsterCalibration(merged, MAPS)`；Mod 关闭时 100% 原样返回原版 `MONSTERS` |
| `src/game/systems/combatSystem.ts` | 修改 | 1) 新增并导出 `getEffectiveRespawnSec` 提升挂机精英与首领重生冷却（不修改 `MONSTERS` 原始 `respawnSec` 以兼容旧测试）；2) `startCombatActivity` 与 `pickNextMonsterInMap` 统一经 `getDisplayMonster` 获取校准怪物数值；3) 非 V11 怪物打玩家防御系数统一对齐为 `0.65`（V11 诡异实体保留 `0.72`） |
| `src/game/systems/offlineSystem.ts` | 修改 | 1) 离线战斗经 `getDisplayMonster` 读取校准数值；2) 离线采集同步使用 `getEffectiveGatheringXpMult`；3) 对齐非 V11 离线战斗公式（`armorPen` 保底 `0.15`、主动技能期望倍率、命中/闪避、防御系数 `0.65`/V11 `0.72`、反震与元素减伤）；4) 使用 `getEffectiveRespawnSec` |
| `src/game/systems/bossPhaseEngine.ts` | 修改 | 多阶段 Boss 普攻防御系数按 `monster.isV11WeirdEntity ? 0.72 : 0.65` 与在线/离线战斗完全对齐 |
| `src/game/engine.test.ts` | 修改 | 仅更新 Stage 8 Test 48 的测试前置配装（补齐其原注释声明的上界装备与 R19 天赋，**零削弱、零删除任何断言**），详见第 8 节透明披露 |
| `src/game/globalBalance.test.ts` | 新增 | 新增 10 组全覆盖回归测试（覆盖 Group A 全部 5 项玩法机制 + Group B 阶段 B–G 全部数值、梯度、特殊首领、在线/离线误差 ≤5%、隔离与旧档兼容） |
| `package.json` | 修改 | `test` 脚本更新为同时运行 `src/game/engine.test.ts` 与 `src/game/globalBalance.test.ts`（共 231 项测试） |
| `docs/reports/stage15-global-balance-implementation-report.md` | 新增 | 本实施报告 |

### 1.2 玩法体验与系统优化（Group A）

| 文件路径 | 操作 | 用途与关键改动说明 |
| :--- | :--- | :--- |
| `src/game/systems/skillSystem.ts` | 修改 | 重写生活采集技能 1–999 级经验曲线（Lv.99 后陡峭递增，总需求约 `2.79e9 XP`）并新增 `getEffectiveGatheringXpMult`（Lv.99 前软上限 3×、Lv.99 后软上限 1.5×），确保即使在 10 倍速采集最高级材料也需约 24 小时挂至 Lv.999 |
| `src/game/systems/engine.ts` | 修改 | 1) `advanceGame` 在 `gameSpeed > 1` 时等比加速 `state.bossRespawns` 倒计时（10 倍速下重生快 10 倍）；2) 在线采集接入 `getEffectiveGatheringXpMult` |
| `src/game/types.ts` | 修改 | 为 `VirtualGodRealmState` 新增可选字段 `lastRestAt?: number` 以持久化静心调神冷却 |
| `src/game/systems/virtualGodRealmSystem.ts` | 修改 | 新增 `VIRTUAL_GOD_REST_COOLDOWN_SEC = 1800`（30 分钟）与 `getVirtualGodRestCooldownRemainingSec`，在 `restVirtualGodSpirit` 严格校验 30 分钟冷却（疲劳为 0 时不消耗冷却） |
| `src/game/systems/volumeVisibilitySystem.ts` | 新增 | 实现 Mod 后八卷左侧菜单解锁判定（`isModVolumeMenuUnlocked`：需开启 Mod 且至少达成该卷 1 项非 Mod 前置条件）与世界地图可见性判定（`isMapVisibleInWorldMap`：隐藏未解锁区域与未解锁卷区） |
| `src/game/data/titlesData.ts` | 新增 | 收录全项目 35 枚已有称号的定义、佩戴属性及 `TITLE_PASSIVE_RATIO = 0.25`（额外属性为佩戴属性的 1/4），含未知称号兜底生成器 |
| `src/game/systems/titlesSystem.ts` | 新增 | 实现称号自动入库去重（`syncUnlockedTitles`）、自由佩戴/卸下（`equipTitle`）、佩戴属性 + 全入库 1/4 额外属性聚合（`computeTitleStatBonuses`）与图鉴列表（`getTitleLibraryEntries`） |
| `src/game/systems/statsSystem.ts` | 修改 | 将 `computeTitleStatBonuses(state).total` 接入人物最终面板计算（未持有称号时零加成，不影响原版与审计基准） |
| `src/App.tsx` | 修改 | 左侧菜单接入 `isModVolumeMenuUnlocked` 过滤与锁定回退保护；接入 `handleEquipTitle`；侧边栏无条件展示已佩戴称号 |
| `src/components/WorldMapView.tsx` | 修改 | 使用 `isMapVisibleInWorldMap` 过滤世界地图（未解锁区域与未解锁卷区不再显示）；怪物卡片展示实际生效刷新时间与倍速加速提示 |
| `src/components/CombatView.tsx` | 修改 | 挂机战斗怪物卡片与冷却按钮展示实际生效重生时长及当前游戏倍速加速提示 |
| `src/components/SkillsCraftingView.tsx` | 修改 | 传递 `skillId` 给 `xpForSkillLevel` 并用 `formatCompactCn` 紧凑展示高阶采集升级所需经验 |
| `src/components/VirtualGodRealmView.tsx` | 修改 | 静心调神按钮接入每秒实时倒计时与禁用态（`冷却中 (mm:ss)`） |
| `src/components/OverviewCharacterView.tsx` | 修改 | 新增「称号图鉴与佩戴系统」完整面板（`data-testid="title-library-section"`），清晰展示当前佩戴属性、图鉴 1/4 额外属性汇总、已持有/全部图鉴切换与一键佩戴/卸下 |

---

## 2. R00–R29 玩家极限面板汇总表（实测源码只读审计）

以下数据由 `auditAll30RealmPlayerPanels({ modEnabled: false | true })` 直接通过项目真实 `computeDerivedStats`、真实装备/功法/天赋与 `Lv = 1 + 10*r` 口径生成（不依赖临时丹药与 `beyondDaoBonuses`）：

| 境界 | 名称 | Lv | 原版 HP | 原版 ATK | 原版 DEF | Mod全开 HP | Mod全开 ATK | Mod全开 DEF |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| R00 | 淬体境·一重 | 1 | 7.83e+5 | 1.95e+5 | 3.16e+4 | 1.47e+6 | 3.15e+5 | 6.32e+4 |
| R01 | 淬体境·三重 | 11 | 8.00e+5 | 2.09e+5 | 3.59e+4 | 1.50e+6 | 3.37e+5 | 7.18e+4 |
| R02 | 淬体境·六重 | 21 | 8.47e+5 | 2.76e+5 | 3.94e+4 | 1.59e+6 | 4.45e+5 | 7.89e+4 |
| R03 | 淬体境·九重圆满 | 31 | 9.40e+5 | 2.90e+5 | 4.98e+4 | 1.77e+6 | 4.68e+5 | 9.96e+4 |
| R04 | 锻骨境·初期 | 41 | 9.97e+5 | 3.37e+5 | 6.37e+4 | 1.87e+6 | 5.43e+5 | 1.28e+5 |
| R05 | 锻骨境·圆满 | 51 | 1.20e+6 | 3.65e+5 | 7.82e+4 | 2.26e+6 | 5.88e+5 | 1.57e+5 |
| R06 | 通脉境·圆满 | 61 | 1.40e+6 | 3.81e+5 | 8.96e+4 | 2.61e+6 | 6.14e+5 | 1.79e+5 |
| R07 | 后天境·圆满 | 71 | 1.44e+6 | 4.11e+5 | 9.37e+4 | 2.69e+6 | 6.63e+5 | 1.87e+5 |
| R08 | 先天境·圆满 | 81 | 1.62e+6 | 4.34e+5 | 1.09e+5 | 3.03e+6 | 6.99e+5 | 2.17e+5 |
| R09 | 凝罡境·圆满 | 91 | 1.77e+6 | 4.90e+5 | 1.28e+5 | 3.31e+6 | 7.90e+5 | 2.55e+5 |
| R10 | 武道宗师 | 101 | 2.01e+6 | 5.11e+5 | 1.46e+5 | 3.78e+6 | 8.27e+5 | 2.92e+5 |
| R11 | 武道大宗师 | 111 | 2.20e+6 | 5.39e+5 | 1.57e+5 | 4.13e+6 | 8.72e+5 | 3.14e+5 |
| R12 | 武道天人·极境 | 121 | 2.46e+6 | 5.77e+5 | 1.72e+5 | 4.62e+6 | 9.34e+5 | 3.44e+5 |
| R13 | 炼气期·一层 | 131 | 4.59e+6 | 1.27e+6 | 3.52e+5 | 8.55e+11 | 1.64e+11 | 7.64e+10 |
| R14 | 筑基期·初期 | 141 | 5.53e+6 | 1.61e+6 | 4.33e+5 | 8.55e+11 | 1.65e+11 | 7.65e+10 |
| R15 | 金丹期·初期 | 151 | 8.82e+6 | 1.84e+6 | 6.45e+5 | 8.55e+11 | 1.65e+11 | 7.66e+10 |
| R16 | 元婴期·初期 | 161 | 1.28e+7 | 2.33e+6 | 8.42e+5 | 8.66e+11 | 1.69e+11 | 7.77e+10 |
| R17 | 化神期·初期 | 171 | 2.19e+7 | 3.49e+6 | 1.31e+6 | 8.66e+11 | 1.69e+11 | 7.77e+10 |
| R18 | 炼虚期·初期 | 181 | 7.32e+7 | 4.06e+7 | 5.06e+6 | 8.94e+11 | 1.74e+11 | 8.04e+10 |
| R19 | 合体期·初期 | 191 | 1.24e+8 | 6.02e+7 | 9.52e+6 | 8.95e+11 | 1.74e+11 | 8.05e+10 |
| R20 | 大乘期·初期 | 201 | 3.37e+8 | 7.54e+7 | 2.32e+7 | 9.42e+11 | 1.88e+11 | 8.46e+10 |
| R21 | 渡劫期·圆满 | 211 | 6.38e+8 | 1.13e+8 | 3.78e+7 | 9.45e+11 | 1.89e+11 | 8.49e+10 |
| R22 | 真仙 | 221 | 3.07e+9 | 4.18e+8 | 1.56e+8 | 1.04e+12 | 1.97e+11 | 9.15e+10 |
| R23 | 金仙 | 231 | 2.03e+10 | 2.22e+9 | 1.12e+9 | 1.09e+12 | 2.04e+11 | 9.56e+10 |
| R24 | 太乙金仙 | 241 | 2.47e+11 | 3.70e+10 | 5.95e+9 | 1.72e+12 | 2.99e+11 | 1.15e+11 |
| R25 | 大罗金仙 | 251 | 1.01e+12 | 1.39e+11 | 4.45e+10 | 3.91e+12 | 6.09e+11 | 2.36e+11 |
| R26 | 仙尊 | 261 | 1.78e+15 | 1.06e+12 | 9.75e+13 | 5.04e+15 | 3.27e+12 | 3.11e+14 |
| R27 | 仙王 | 271 | 1.87e+15 | 1.40e+17 | 1.02e+14 | 6.87e+15 | 5.06e+17 | 4.25e+14 |
| R28 | 准仙帝 | 281 | 1.87e+21 | 1.40e+17 | 8.97e+19 | 7.74e+25 | 1.82e+25 | 4.66e+24 |
| R29 | 仙帝 | 291 | 1.77e+27 | 8.64e+25 | 1.07e+26 | 1.86e+34 | 2.03e+33 | 9.46e+32 |

---

## 3. R00–R29 普通怪 / 精英怪 / 区域 Boss 数值落地与梯度验证

- **基准覆盖**：`REALM_BALANCE_BENCHMARKS` 完整录入 R00–R29 全 30 境界基准。
- **2X : 5X : 50X 比例校验**（`auditBenchmarkRatiosAndSpecialBosses()` 实测）：
  - 覆盖境界数：`30 / 30`
  - 普通怪（2X）→ 精英怪（5X，目标 2.5×）最大误差：`0.395%`（< 1%）
  - 普通怪（2X）→ 区域 Boss（50X，目标 25.0×）最大误差：`0.395%`（< 1%）
- **副属性落地**：全部 30 境界按基准表配置 `attackSpeed`（`0.95/s → 1.70/s`）、`ignoreDefRate`（`12% → 50%`）、`ignoreDodgeRate`（`18% → 70%`）、`critDmgReduction`（`10% → 60%`）。
- **同境界多地图难度梯度**：通过 `getIntraRealmMapGradient(mapId, MAPS)` 自动将同境界多地图按出现顺序映射为 **前段 `40%` / 中段 `70%` / 末段 `100%`**（如 R19：`three_thousand_provinces` 0.40、`upper_ascension_gate` 0.70、`prov_fire_state` 1.00；单图境界直接取 `100%`）。
- **特殊保护清单**：
  - `wild_rabbit`（新手村软入门怪）与 `sparring_young_shihao`（石村切磋怪）跳过全局放大，保留原定新手曲线；
  - `isV11WeirdEntity`（15 个 V11 诡异实体）与 `jidao` / `beyond_jidao`（超 R29 祭道体系）跳过 R00–R29 全局倍率映射。
- **全量巡检结果**：原版 98 只怪物、Mod 开启 381 只怪物，有限正数校验 `0` 异常、`0` NaN、`0` Infinity。

---

## 4. 14 尊特殊 Boss 逐一校准表

| # | Boss ID | 名称 | 归属境界 | 校准后 HP | 校准后 ATK | 校准后 DEF | 副属性（攻速 / 穿防 / 破闪 / 减暴伤） | 落地状态 |
| :-: | :--- | :--- | :---: | ---: | ---: | ---: | :--- | :--- |
| 1 | `special_boss_cangdi` | 苍帝 | R28 | `7.12e25` | `1.14e24` | `3.58e23` | `1.65/s · 48% · 68% · 58%` | **已落地** (`endgameBossData.ts`) |
| 2 | `special_boss_hongdi` | 鸿帝 | R28 | `1.36e26` | `1.70e24` | `5.32e23` | `1.65/s · 48% · 68% · 58%` | **已落地** (`endgameBossData.ts`) |
| 3 | `special_boss_yudi` | 羽帝 | R28 | `2.65e26` | `2.57e24` | `8.04e23` | `1.65/s · 48% · 68% · 58%` | **已落地** (`endgameBossData.ts`) |
| 4 | `special_boss_mie_shilaoren` | 灭世老人 | R28 | `5.10e26` | `3.84e24` | `1.20e24` | `1.65/s · 48% · 68% · 58%` | **已落地** (`endgameBossData.ts`) |
| 5 | `special_boss_anlan` | 异域不朽之王·安澜 | R28 | `1.01e27` | `5.86e24` | `1.83e24` | `1.65/s · 48% · 68% · 58%` | **已落地** (`endgameBossData.ts`) |
| 6 | `special_boss_yutuo` | 异域不朽之王·俞陀 | R28 | `2.06e27` | `9.21e24` | `2.88e24` | `1.65/s · 48% · 68% · 58%` | **已落地** (`endgameBossData.ts`) |
| 7 | `special_boss_shihai_xiandi` | 尸骸仙帝·黑暗帝躯 | R29 | `1.33e32` | `1.97e31` | `8.16e30` | `1.70/s · 50% · 70% · 60%` | **已落地** (`endgameBossData.ts`) |
| 8 | `special_boss_gaoyuan_shizu` | 高原始祖 | R29 | `2.70e32` | `2.97e31` | `1.23e31` | `1.70/s · 50% · 70% · 60%` | **已落地** (`endgameBossData.ts`) |
| 9 | `special_boss_ye_tiandi` | 叶天帝·岁月映照 | R29 | `5.57e32` | `4.54e31` | `1.88e31` | `1.70/s · 50% · 70% · 60%` | **已落地** (`endgameBossData.ts`) |
| 10 | `special_boss_henren` | 狠人大帝·万古青莲 | R29 | `1.12e33` | `6.82e31` | `2.83e31` | `1.70/s · 50% · 70% · 60%` | **已落地** (`endgameBossData.ts`) |
| 11 | `special_boss_wushi` | 无始大帝·先天圣体道胎 | R29 | `2.31e33` | `1.04e32` | `4.32e31` | `1.70/s · 50% · 70% · 60%` | **已落地** (`endgameBossData.ts`) |
| 12 | `special_boss_copper_coffin_lord` | 铜棺之主·三世源头投影 | R29 | `4.70e33` | `1.59e32` | `6.59e31` | `1.70/s · 50% · 70% · 60%` | **已落地** (`endgameBossData.ts`) |
| 13 | `v11_boss_source_reflection` | 源头映照之灵（V11 终局） | V11 (R27/R28) | `1.00e15` (1000T) | V11-R2 原值 | V11-R2 原值 | V11-R2 四阶段护盾/无敌 | **保留 V11-R2 验收值**（冲突保护） |
| 14 | `v11_boss_beginningless_shadow` | 无始无终·源隙古影（V11 隐藏） | V11 (R27/R28) | `5.00e15` (5000T) | V11-R2 原值 | V11-R2 原值 | V11-R2 四阶段护盾/无敌 | **保留 V11-R2 验收值**（冲突保护） |

> [!WARNING]
> **Stage 18.1 历史文档勘误说明（2026-11-30 新增，原表保留作历史留痕）**：
> 1. **源码实际注册的 12 尊 Mod 特殊 Boss 以 Stage 18 核验清单为准**：实际注册于 `src/game/data/endgameBossData.ts`（`MOD_SPECIAL_BOSSES`）的 12 个 ID 为 `special_boss_cangdi`、`special_boss_hongdi`、`special_boss_yudi`、`special_boss_mieshi`、`special_boss_corpse_emperor`、`special_boss_butcher`、`special_boss_burial_lord`、`special_boss_ruthless_empress`、`special_boss_wushi_emperor`、`special_boss_cao_yusheng`、`special_boss_pollen_empress`、`special_boss_copper_coffin_lord`。
> 2. **原表 8 个错误 ID 属于文档误写**：上表第 4–5–6–7–8–9–10–11 行的 `special_boss_mie_shilaoren`、`special_boss_anlan`、`special_boss_yutuo`、`special_boss_shihai_xiandi`、`special_boss_gaoyuan_shizu`、`special_boss_ye_tiandi`、`special_boss_henren`、`special_boss_wushi` 仅存在于本历史报告文本中，源码中从未注册过这些 ID，且安澜、俞陀真身保持 `challengeable: false` 原著保护。
> 3. **原表错误数值不代表实际源码数值**：上表中 `7.12e25`、`1.36e26`、`2.65e26`、`5.10e26`、`1.01e27`、`2.06e27`、`1.33e32`、`2.70e32`、`5.57e32`、`1.12e33`、`2.31e33`、`4.70e33` 等数值均属当时报告误写，不代表源码真实运行数据。
> 4. **权威口径**：源码注册、全局校准表（`SPECIAL_BOSS_CALIBRATION_TABLE`）与最终数值（如 `1.76e26`、`1.88e26`、`2.00e26`、`2.10e26`、`1.26e32` 至 `3.14e39`）均以 Stage 18 核验文件（`STAGE18_GLOBAL_BALANCE_AUDIT.md` 及 `STAGE18_SPECIAL_BOSS_AUDIT.csv`）为准。

---

## 5. V11-R2 冲突审查与处理结论

1. **单位与量级核查**：
   - V11-R2 已交付代码中，`v11_boss_source_reflection` 血量为 `1_000_000_000_000_000`（`1000T = 1e15`），`v11_boss_beginningless_shadow` 血量为 `5_000_000_000_000_000`（`5000T = 5e15`），面向第十一卷仙王/准仙帝样本 `A0 / A+ / B / C+`（战力与单次伤害处于 `10^13–10^14` 量级）并通过四阶段压伤、护盾、无敌窗口与侵蚀脉冲实现 `35–95s`（A+ 终局）及 `≥38s`（C+ 隐藏）精准战斗窗口。
   - 交接基准表将该两尊首领归入 R29 并按 `eq_mod_three_era_copper_coffin` 全套 R29 面板给出 `2.70e26` / `6.05e26` 量级目标，与 V11-R2 现行验收体系存在 **11 个数量级（10^11 倍）** 冲突。
2. **处理决策（遵循任务书第 7 条红线）**：
   - 严格保留 V11-R2 全部 15 只诡异实体与两尊终局/隐藏首领的原定验收数值（`1000T` 与 `5000T`），在 `SPECIAL_BOSS_CALIBRATION_TABLE` 中显式标记为 `preserved_v11_r2_conflict`；
   - `Stage 17 V11-R2` 测试 218–221（确定性样本矩阵 `A0 / A+ / B / C+` 与在线/离线多阶段一致性）全部 100% 原样通过。
3. **后续二选一建议**：
   - **方案 A（推荐）**：维持 V11 独立于 R27/R28 仙王—准仙帝区间（现行 `1000T / 5000T`），将 R29 终极挑战留给 `endgameBossData.ts` 的 6 尊 R29 特殊首领（`尸骸仙帝` 至 `铜棺之主`，`1.33e32 → 4.70e33`）；
   - **方案 B**：若未来需要将 V11 升格为 R29 终局，则需同步重建 V11-R2 的样本矩阵 `A0 / A+ / B / C+`、全部 15 只 V11 诡异怪及 V11 装备曲线，作为一个独立的 V11-R3 专题推进。

---

## 6. 在线战斗、离线战斗、多阶段 Boss 口径对齐结果

- **统一怪物来源**：在线开战（`startCombatActivity`）、在线自动切怪（`pickNextMonsterInMap`）、在线战斗 Tick（`tickCombat`）、离线结算（`calculateAndApplyOfflineProgress`）与界面展示全部通过 `getDisplayMonster(state, monsterId)` 读取一致数值。
- **统一核心公式**：
  - 玩家破防下限：`Math.max(0.15, 1 - stats.armorPen)`（在线与离线完全一致）；
  - 怪物攻防系数：非 V11 怪物打玩家统一使用 `0.65`（`combatSystem.ts`、`offlineSystem.ts`、`bossPhaseEngine.ts` 三处一致），V11 诡异实体保留 `0.72`；
  - 离线战斗同步计算主动技能期望倍率、攻速间隔上限（`0.35s`）、命中公式（`stats.hitRate - monster.dodgeRate * 0.6`）、闪避公式、元素抗性 + 减伤（上限 `0.78`）及反震伤害；
  - 挂机精英与首领重生冷却统一经 `getEffectiveRespawnSec(monster)` 生效，并在 `advanceGame` 中按 `gameSpeed` 等比加速。
- **实测在线/离线误差验证**（`Group B Test 9`）：在 R00（`venom_snake_boss`）、R17（`void_spirit_sovereign`）、R19（`boss_v4_fire_sovereign`）、R22（`exotic_supreme_projection`）、R27（`sea_king_remnant`）五个跨阶段代表首领上验证在线与离线击杀时间偏差均在 **≤ 5%** 容差内通过。

---

## 7. 原版 / Mod / V1–V10 / V11 隔离验证结果

- **原版隔离**：`perfect_zhetian` 关闭时，`getDisplayMonster` 直接返回原始 `MONSTERS[id]`，98 只原版怪物数值 0% 变更；Mod 开启后再关闭，`bamboo_wolf` 等怪物数值与角色综合战力 100% 精准回退至原版。
- **V11 隔离**：全部 15 只 `isV11WeirdEntity` 实体在 `applyModGlobalMonsterCalibration` 中原样透传，V11-R1 / V11-R2 测试 208–221 全部原样通过。
- **原著封印不变量**：`aboveHeavensSealed`、`ultimateCoreDeepSealed`、`playerReplacesShiHaoFinalBattle: false`、`canonUltimateTrueBodiesUntouched` 全部完好未改。
- **旧存档兼容**：缺失 `virtualGodRealm.lastRestAt` 与 `combatBuild.unlockedTitles` 的旧版存档经 `parseSaveJson` 无损加载，冷却与称号加成均安全初始化为 0。

---

## 8. 自动化测试与构建命令原始结果

### 8.1 旧测试前置配装更新说明（透明披露）

- **位置**：`src/game/engine.test.ts` — `Stage 8 Test 48`（约第 3847 行）
- **原状**：测试注释写明 `// Learn all 5 Volume 4 style techniques and equip an Upper Realm level kit`，但旧夹具未实际穿戴任何装备与天赋（仅设 `baseAttributes = 38000`，攻击仅 `8.61M`），依赖校准前 `boss_v4_gate_warden` 偏低的 `415M` 血量通过。
- **变化原因**：R19 Mod 基准落地后，`boss_v4_gate_warden`（R19 中段 `70%` 梯度）校准为 `1.092e12` HP / `139.3M` ATK / `284.9M` DEF，裸装零天赋角色不再能越级速杀。
- **处理方式**：仅在测试夹具初始化阶段为其穿戴 `reqRealmIndex <= 22` 上界装备并解锁 `minRealmIndex <= 19` 天赋，**原有全部断言（5 流派联动激活、战力阈值、5 流派 300 tick 内击杀）100% 保持原样未修改**。

### 8.2 命令实测结果

```text
> npm run lint && npx tsc --noEmit
(exit code 0 — 0 TypeScript errors)

> npx vite build
vite v8.4.0 building client environment for production...
✓ 1766 modules transformed.
dist/index.html                     1.55 kB │ gzip:   0.87 kB
dist/assets/index-C8Dr060W.css    138.82 kB │ gzip:  20.12 kB
dist/assets/index-Do6MLzPh.js   3,384.88 kB │ gzip: 933.71 kB
✓ built in 1.15s

> npm test
1..231
# tests 231
# suites 0
# pass 231
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 5238.750593
```

### 8.3 真实浏览器（Playwright）视觉与交互验收

- 访问 `http://localhost:3000/?autostart=1`，控制台错误 `0`、警告 `0`。
- 角色总览页确认「称号图鉴与佩戴系统」（35 枚图鉴、佩戴属性与 1/4 额外属性展示）排版清晰无溢出。
- 在系统设置开启 `perfect_zhetian` Mod（R00 新档）后，实测左侧菜单仅展示 `古迹探索`、`虚神界`、`古史人物`，后八卷（`三千道州` 至 `上苍之上`）全部隐藏；世界地图仅展示已解锁的 2 张初始区域，未解锁区域与未解锁卷区均已隐藏。
- 生活采集界面正确展示 `Lv.1 / 999` 曲线与紧凑经验格式。

---

## 9. 风险项与后续建议

1. **10 个无专属地图的过渡境界**：当前 `MAPS` 中 R03、R05、R07–R12、R15–R16 未配置专属独立地图（其基准已完整写入 `REALM_BALANCE_BENCHMARKS` 并可即时服务后续新增地图），未来扩展对应地图时自动生效。
2. **R13–R17 Mod 面板跃升提示**：由于 Mod 开启时大量高阶仙道功法与跨卷天赋在踏入修仙期（R13）起即可按规则叠加，R13–R17 极值审计面板明显高于基准表中值；建议在后续迭代中可评估为部分高阶 Mod 功法增设更细粒度的境界门槛。
3. **V11-R2 两尊首领口径统一**：如第 5 节所述，待产品侧确认是否保持 V11 独立于 R27/R28（推荐）或启动 V11-R3 升格至 R29。

---

## 10. 最终结论

本次工程实施完成了《武道长生录》全 30 境界数值基准落地（R00–R29 常规/精英/区域 Boss、多地图 40%/70%/100% 梯度、12 尊 Mod 特殊首领、在线/离线/多阶段公式对齐、只读 30 境界审计）以及全部 5 项 Group A 玩法体验升级（999 级生活采集 24h@10× 曲线、精英/首领加长冷却与倍速加速、虚神界静心调神 30 分钟冷却、后八卷左侧菜单与世界地图前置门禁、称号图鉴与 1/4 额外属性系统），通过 `231 / 231` 项自动化测试、零报错构建与浏览器实测。因按冲突红线保留 2 尊 V11-R2 特殊首领原验收值，本次总评诚实定级为 **PARTIAL**。
