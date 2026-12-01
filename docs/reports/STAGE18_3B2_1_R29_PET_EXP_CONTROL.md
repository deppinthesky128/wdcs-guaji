# Stage 18.3-B-2.1 专项二：R29 终局经验控制方案与模拟报告

> **阶段定位**：Stage 18.3-B-2.1 专项设计（仅策划建模与模拟，**零生产代码、Boss 属性、掉落与人物经验改动**）  
> **配套全量模拟数据**：[STAGE18_3B2_1_R29_EXP_SIMULATION.csv](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B2_1_R29_EXP_SIMULATION.csv)（4 种控制策略 × 8 位 R28/R29 Boss × 5 档场景 = **160 行**）

---

## 一、源码事实复核

1. **怪物经验与 R29 极值来源**（[`endgameBossData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L590-L616)）：
   - `xpReward = Math.round(1e9 * Math.pow(8, params.baseLevel / 40) * Math.min(entry.mult, 1e6))`
   - 经 `getDisplayMonster`（[`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L289-L370)）核验：**全局数值校准只缩放 `hp / atk / def / 副属性`，`xpReward` 在 Mod 开/关下完全保持原始数值**。
   - **异常跳变根源**：`BEYOND_JIDAO_TIER`（`baseLevel = 320`）中 `entry.mult` 从第 1 席 `1,000` 骤增至第 4 席 `1e6`（`4..10` 席全部封顶于 `Math.min(mult, 1e6) = 1e6`），导致：
     - `beyond_dao_1`：`xpReward = 1.6777e19`，50% 宠物经验 = **`8.3886e18`**
     - `beyond_dao_4..10`：`xpReward = 1.6777216e22`（精确值 `16,777,216,000,000,000,000,000`），50% 宠物经验 = **`8.388608e21`**（精确值 `8,388,608,000,000,000,000,000`）
     - 而万古终极特殊首领 `special_boss_copper_coffin_lord`（[`endgameBossData.ts:1177`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L1177)，CD `21,600s` = 6h）反倒只有 `xpReward = 1.00e20`（50% = **`5.00e19`**），仅为 `beyond_dao_4` 的 `1 / 167.77`！
2. **单杀取整与发放调用链**：
   - 在线（[`combatSystem.ts:939-940`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L939-L940)）：`grantPlayerXp(state, monster.xpReward)` → `grantActivePetXp(state, monster.xpReward, 1)`
   - 离线（[`offlineSystem.ts:810-811`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L810-L811)）：`grantPlayerXp(state, xpGained)` → `grantActivePetXp(state, monster.xpReward, kills)`
   - 宠物单杀经验（[`questSystem.ts:301`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L301)）：`perKillXp = Math.max(1, Math.floor(monsterXpPerKill * 0.5))`
   - **核验 B-2 基准下 `beyond_dao_4` 单杀溢出倍数**：
     - 统一方案 B 下 `Lv.1 → Lv.41,700,000` 精确累计需求 = **`1,998,428,261,105,304,065,259`**（约 **`1.9984e21`**）
     - `beyond_dao_4` 单杀宠物经验 = `8.388608e21` → 占比 = **`4.1976×`**（约 **4.20 倍**），1 杀瞬间满级并直接产生 `6.3902e21` 巨额溢出！
3. **24 小时挂机边界说明**：
   - 现行 [`combatSystem.ts:975`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L975) 与 [`offlineSystem.ts:325`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L325) 对 `respawnSec >= 60` 的终局 Boss 单次挂机结算为 `1` 杀并自动撤回等待 CD；下表同时给出 **CD 极限理论 24h 击杀数**（`3,600s` 刷新 = **24 杀**，`21,600s` 三世铜棺之主 = **4 杀**）及单杀/10 杀/24 杀/100 杀全场景数据。

---

## 二、三种处理方案设计

1. **方案 A：全局 50% 基准 + R29 `beyond_dao` 系列独立宠物经验折算系数（★ 首选推荐）**
   - 保持全游戏（含 R00–R28、`end_xiandi_*`、`end_jidao_*`、`special_boss_copper_coffin_lord`）`50%` 比例 **100% 不变**，不改变 R28 方案 B 成长手感。
   - 仅针对 XP 量级爆发 `1,000×` 的 `beyond_dao_1..10` 引入 `petXpFactor`（`monster.xpReward` 对人物完全不动）：
     - `beyond_dao_1`：`factor = 1.00`（单杀宠物 `8.3886e18`，追平需 `238.23` 杀）
     - `beyond_dao_2`：`factor = 0.25`（单杀宠物 `2.0972e19`，追平需 `95.29` 杀）
     - `beyond_dao_3`：`factor = 0.05`（单杀宠物 `4.1943e19`，追平需 `47.65` 杀）
     - **`beyond_dao_4..10`：`factor = 0.01`**（等效 0.5%，单杀宠物 **`8.3886e19`**，**严格单调高于 `beyond_dao_1..3` 与 `copper_coffin_lord (5.00e19)`**，追平需 **`23.82` 杀 ≈ 1 天 24h CD 满勤**，彻底杜绝单杀直接追平！）
2. **方案 B：维持全游戏统一 50% 比例 + 陡峭化 R29 宠物曲线（$L \ge 3.5\text{M}$ 指数由 `1.54` 提至 `2.22`）**
   - 保持 R28（`L <= 3.5M`）方案 B 不变，将 `L >= 3,500,000` 段改为连续衔接的 `p = 2.22`（$C_3' = C_2 \cdot 3500000^{-0.54}$），使 `Lv.41.7M` 累计需求提升至 `8.5008e21`（刚够压住 `beyond_dao_4` 单杀不追平，`killsToCap = 1.0134`，1 杀停在 `Lv.41,528,296 = 99.59%`）。
   - **严重副作用**：由于只调曲线无法隔离 `beyond_dao_1..4` 的 `1,000×` 经验跳水，导致 R29 其他正常 Boss 全部被大幅拖慢：`end_xiandi_1` 从 `921` 杀涨到 `1,343` 杀、`end_jidao_1` 从 `992` 杀涨到 `2,205` 杀、`beyond_dao_1` 从 `238` 杀涨到 **`1,013` 杀**、`special_boss_copper_coffin_lord`（6h CD）从 `40` 杀暴涨到 **`170` 杀（42.5 天纯 CD！）**，故**不推荐**。
3. **方案 C：人物 `xpReward` 与宠物独立 `petXpReward` 双轨字段（终局精细配置可选）**
   - 保持全游人物 `xpReward` 不动；在 `MonsterDefinition` 新增可选 `petXpReward?: number`（未配置时仍默认 `floor(xpReward * 0.5)`）。
   - 对超脱源海与三世铜棺直接指定与自身席位匹配的目标宠物经验：如 `beyond_dao_1 = 2.0e19`（100 杀）、`beyond_dao_4 = 8.0e19`（24.98 杀，24h 停在 `98.44%`）、`beyond_dao_10 = 1.25e20`（15.99 杀）、`special_boss_copper_coffin_lord = 1.25e20`（15.99 杀 = 4 天，体现万古终极 Boss 尊严）。

---

## 三、R28 / R29 八位 Boss 全场景模拟结果对比

以下摘自 [`STAGE18_3B2_1_R29_EXP_SIMULATION.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B2_1_R29_EXP_SIMULATION.csv)（人物对应上限：`end_quasidi` = `3,349,515`、`end_xiandi_1` = `8,420,124`、`end_jidao_1` = `15,990,818`、`beyond_dao` & `copper_coffin` = `41,700,000`）：

| Boss | 方案 | 单杀宠物经验 | 追平需击杀数 | 1 杀结果 (%) | 10 杀结果 (%) | 24 杀 / 24h 结果 (%) | 100 杀溢出 |
|---|---|---:|---:|---:|---:|---:|---:|
| **`end_quasidi_1`** | **A / C / 基线** | `1.0107e15` | `3,079.38` | `Lv.167,203 (4.99%)` | `Lv.394,836 (11.79%)` | `Lv.547,389 (16.34%)` | `0`（Lv.932k） |
| **`end_quasidi_10`** | **A / C / 基线** | `1.0097e17` | `30.82` | `Lv.931,985 (27.82%)` | `Lv.2,200,666 (65.70%)` | **`Lv.3,050,891 (91.08%)`** | `+6.9846e18` |
| **`end_xiandi_1`** | **A / C / 基线** | `3.7073e16` | `921.30` | `Lv.641,266 (7.62%)` | `Lv.1,514,212 (17.98%)` | `Lv.2,099,230 (24.93%)` | `0`（Lv.3.58M） |
| **`end_xiandi_1`** | B (`p=2.22`) | `3.7073e16` | `1,343.45` | `Lv.641,266 (7.62%)` | `Lv.1,514,212 (17.98%)` | `Lv.2,099,230 (24.93%)` | `0`（Lv.3.58M） |
| **`end_jidao_1`** | **A / C / 基线** | `1.7635e17` | `992.13` | `Lv.1,147,570 (7.18%)` | `Lv.2,709,710 (16.95%)` | `Lv.3,757,845 (23.50%)` | `0`（Lv.6.50M） |
| **`end_jidao_1`** | B (`p=2.22`) | `1.7635e17` | `2,204.66` | `Lv.1,147,570 (7.18%)` | `Lv.2,709,710 (16.95%)` | `Lv.3,751,942 (23.46%)` | `0`（Lv.6.06M） |
| **`beyond_dao_1`** | **A / 基线** | `8.3886e18` | `238.23` | `Lv.4,877,266 (11.70%)` | `Lv.11,978,004 (28.72%)` | `Lv.16,898,405 (40.52%)` | `0`（71.06%） |
| **`beyond_dao_1`** | C (双轨) | `2.0000e19` | `99.92` | `Lv.6,831,089 (16.38%)` | `Lv.16,854,522 (40.42%)` | `Lv.23,785,399 (57.04%)` | `+1.5717e18` |
| **`beyond_dao_4`** | 基线 (失控) | `8.3886e21` | **`0.2382`** | **`100% 满 (溢 6.39e21)`** | `100% (溢 8.19e22)` | `100% (溢 1.99e23)` | `+8.3686e23` |
| **`beyond_dao_4`** | **★ 方案 A (0.01×)** | **`8.3886e19`** | **`23.82`** | **`Lv.11,763,560 (28.21%)`** | **`Lv.29,630,138 (71.06%)`** | **`100% (溢 1.48e19)`** | `+6.3902e21` |
| **`beyond_dao_4`** | 方案 B (`p=2.22`) | `8.3886e21` | `1.01` | `Lv.41,528,296 (99.59%)` | `100% (溢 7.54e22)` | `100% (溢 1.93e23)` | `+8.3036e23` |
| **`beyond_dao_4`** | 方案 C (双轨) | `8.0000e19` | `24.98` | `Lv.11,756,912 (28.19%)` | `Lv.29,082,072 (69.74%)` | `Lv.41,047,933 (98.44%)` | `+6.0016e21` |
| **`beyond_dao_10`** | **★ 方案 A (0.01×)** | **`8.3886e19`** | **`23.82`** | **`Lv.11,763,560 (28.21%)`** | **`Lv.29,630,138 (71.06%)`** | **`100% (溢 1.48e19)`** | `+6.3902e21` |
| **`beyond_dao_10`** | 方案 C (双轨) | `1.2500e20` | `15.99` | `Lv.14,010,468 (33.60%)` | `Lv.34,667,130 (83.13%)` | `100% (溢 1.00e21)` | `+1.0502e22` |
| **`copper_coffin_lord`** | **★ A / 基线 (4杀/24h)** | `5.0000e19` | `39.97` | `Lv.9,776,361 (23.44%)` | `Lv.24,170,607 (57.96%)` | `24杀 81.81% / 24h=4杀 40.42%` | `+3.0016e21` |
| **`copper_coffin_lord`** | 方案 B (`p=2.22`) | `5.0000e19` | `170.02` | `Lv.8,430,448 (20.22%)` | `Lv.17,292,045 (41.47%)` | `24杀 54.44% / 24h=4杀 31.18%` | `0`（84.80%） |
| **`copper_coffin_lord`** | 方案 C (双轨) | `1.2500e20` | `15.99` | `Lv.14,010,468 (33.60%)` | `Lv.34,667,130 (83.13%)` | `24杀 100% / 24h=4杀 57.96%` | `+1.0502e22` |

---

## 四、策划推荐结论

1. **对 `beyond_dao` 是否允许单杀追平的明确建议**：**不允许单杀追平**。若允许单杀直达 `Lv.41.7M`，将导致全部 R29 终局新宠培养压缩到 1 次点击，并瞬间透支 `6.39e21` 溢出经验。
2. **首选推荐**：**控制方案 A（保持全局 50% + 对 `beyond_dao_1..10` 引入独立折算系数 `1.0 / 0.25 / 0.05 / 0.01`）**。
   - **R28 100% 保持 B-2 方案 B 手感**（`end_quasidi_1` `3,079` 杀、`end_quasidi_10` 24 杀达 `91.08%`）；
   - **R29 常规终局 (`end_xiandi_1` / `end_jidao_1`) 完全不受影响**（分别为 `921` / `992` 杀）；
   - **`beyond_dao_4..10` 单杀跃升至 `Lv.11.76M (28.21%)`，满勤 24 杀（24h CD）追平 `Lv.41.7M` 并温和溢出 `+1.48e19`**，兼具终局爽感与防秒毕业护栏；
   - **绝不隐藏或丢弃任何经验**，超出上限经验全部依据精确守恒机制记入溢出库。
3. **备选进阶**：若策划希望 `beyond_dao_10` 与 `special_boss_copper_coffin_lord` 在宠物经验上也严格领先于 `beyond_dao_4`（解决铜棺之主 `xpReward` 历史数值偏低问题），可叠加采用 **控制方案 C（`petXpReward` 可选字段）** 对极个别终极 Boss 覆写。
