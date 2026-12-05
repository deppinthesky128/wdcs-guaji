# Stage XI-17-P2-F1｜纪元器物、特殊探索、跨地图探索链与典藏成就实施与完整工程验证报告

**实施对象**：《武道长生录》（`deppinthesky128/wdcs-guaji`）Stage XI-17-P2-F1（全卷 54 纪元器物、16 组地图特殊探索与可重复巡查、8 条数据驱动跨地图探索链、6 项 Mod 隔离典藏成就）  
**基线分支**：`test/volume-11-xi17-p1`（`HEAD` 与 `origin/test/volume-11-xi17-p1` 均为 `20fb0d949032c4d4f32796a71aa57530898e3fd3`；`origin/main` 隔离于 `a178d377a2097bb984e7f3641578e3f2fe5ff76b`）  
**操作边界**：严格遵循本阶段约束——仅在 `src/` 实施 P2-F1 编码与同步测试、在 `node_modules` 无侵入安装 `firebase@13.4.0`（`package.json` 零修改）、未越界提前实现 P2-F2/P2-F3（32 支线 `XI-S01..S32` / 48 隐藏事件 `XI-H01..H48` 保留占位）、未改写任何历史 `docs/`（211 项）或 Stage 18.3 CSV（45 项）、未执行 `git commit` / `git push` / 合并 `main`。

---

## 一、最终验收结论

- **最终工程验收结论**：**`PASS`**
- **核心依据**：
  1. **完整 Firebase@13.4.0 环境全面贯通**：`firebase/package.json`（v13.4.0）、`firebase/app`、`firebase/auth`、`firebase/firestore` 正常解析，`npm run lint`（`tsc --noEmit`）与 `npm run build`（`vite build`）均以退出码 `0` 一次通过。
  2. **P2-F1 四大核心模块全部落地并验真**：54 件纪元器物、16 组特殊探索与 16 节点可重复巡查、8 条跨地图探索链及防重复领取保护、6 项 Mod 隔离典藏成就（`rewardAttrPoints: 0`）均已闭环实装，`stage_xi17_p2f1_relics_chains.test.ts`（`5/5`）与 XI-17 专项回归合集（`77/77`）全部通过。
  3. **全仓工程门禁与回归全绿**：`npm run test:current-gates`（`300/300`）、`npm test`（`405/405`）、`npm run test:save-safety`（`17/17`）、`npm run test:historical-baselines`（`1/1`）均以退出码 `0`、`0 failed`、`0 skipped` 通过。
  4. **原著保护与数值封存零破坏**：`VOLUME11_MONSTERS` 保持 `15` 个基准实体（+1 无名始祖投影独立处理），`aboveHeavensSealed === true`、暴伤减免 `0.985`、承伤上限 `0.035` 与 `Stage 18.3` 属性点预算均保持不变。

---

## 二、P2-F1 核心实施清单（11 处源码/测试修改 + 1 新增专项测试）

| 文件 | 核心变更与职责 |
| --- | --- |
| [types.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L3659-L3663) | 为 `AchievementDefinition` 增加 `modId?: ModPackId`；新增 `XiRelicCategory`、`XiEraRelicRecord`、`XiCrossMapChainRecord`；在 `AboveHeavensState` 新增 `xiEraRelics`、`xiCrossMapChains`、`xiCollectionAchievements` |
| [aboveHeavensSystemsData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/aboveHeavensSystemsData.ts#L2088-L3075) | 新增 [`XI_ERA_RELICS_META`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/aboveHeavensSystemsData.ts#L2088)（54 件：`ancient` 6 + `treasure` 12 + `divine` 36）、[`XI_ERA_RELIC_BY_ITEM_ID`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/aboveHeavensSystemsData.ts#L2653)、[`XI_SPECIAL_EXPLORATIONS`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/aboveHeavensSystemsData.ts#L2669)（16 组）、[`XI_CROSS_MAP_CHAINS`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/aboveHeavensSystemsData.ts#L2869)（8 条）、[`VOLUME11_COLLECTION_ACHIEVEMENTS`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/aboveHeavensSystemsData.ts#L3009)（6 项 `rewardAttrPoints: 0`） |
| [aboveHeavensWorldData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/aboveHeavensWorldData.ts) | 补齐 21 件缺失 `relic_xi_*` 物品（`VOLUME11_ITEMS` 共 69 项、其中 54 项 `relic_xi_*` 且 `sellPrice: 0`，`DV25..36` 预留 P2-F2/F3）；新增 28 个探索节点（12 个非重复特殊/跨图节点 + 16 个可重复巡查），`VOLUME11_NODES` 达 135 个（119 非重复 + 16 可重复），全游 `EXPLORATION_NODES.length = 492`，`QUESTS.length = 96` |
| [techniques.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/techniques.ts#L17-L743) | 引入并合入 `VOLUME11_COLLECTION_ACHIEVEMENTS`（`ACHIEVEMENTS.length` 由 6 增至 12） |
| [modSaveMigration.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSaveMigration.ts#L270-L383) | 保持 `CURRENT_MOD_SCHEMA_VERSION = 9` 兼容既有存档与门禁；克隆/初始化典藏与跨图链档案；实现 [`backfillV11CollectionsFromLegacyData`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSaveMigration.ts#L270) 支持旧档自动回填 |
| [aboveHeavensSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/aboveHeavensSystem.ts#L568-L710) | 导出 [`syncV11CollectionAchievements`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/aboveHeavensSystem.ts#L568)、[`grantUniqueV11EraRelic`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/aboveHeavensSystem.ts#L590)、[`syncV11EraRelicsFromInventoryAndCodex`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/aboveHeavensSystem.ts#L634)、[`getXiEraRelicCollectionSummary`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/aboveHeavensSystem.ts#L671)；统一数据驱动跨图探索链结算 |
| [explorationSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/explorationSystem.ts#L486-L560) | 补全全部 16 张正式地图 [`XI_MAP_60_MILESTONES`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/explorationSystem.ts#L486)（含新增 `xi_m01`→`DV01`、`xi_m02`→`DV02`、`xi_m04`→`DV04`、`xi_m16`→`DV16`）并接入 `grantUniqueV11EraRelic` 唯一发放入库 |
| [ProgressionViews.tsx](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/ProgressionViews.tsx#L583) | 按 `!a.modId \|\| isModEnabled(state, a.modId)` 过滤 Mod 成就显示，并从 `state.aboveHeavens?.xiCollectionAchievements` 判定解锁状态 |
| [engine.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/engine.test.ts#L9147-L9148) / [p2d](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xi17_p2d_ch4_mainline.test.ts#L295) / [p2e](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xi17_p2e_ch5_mainline.test.ts#L411-L412) | 同步 `Stage 15 Test 193` 探索节点计数至 `492`，并将 P2-D / P2-E 中的前置历史总节点校验调整为 `>= 464`（P2-B / P2-E 既有关卡判定无退化） |
| [stage_xi17_p2f1_relics_chains.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage_xi17_p2f1_relics_chains.test.ts#L1-L435) | 新增 5 项端到端专项测试，覆盖 54 器物注册与防重复、16 组特殊探索/里程碑/巡查、8 条跨图链、Mod OFF/ON 无损切换、6 槽与 `WDCS1` 加解密存档及 `v9` 旧档回填 |

`git diff --stat -- src/` 统计：`11 files changed, 2290 insertions(+), 116 deletions(-)`，外加 1 个未追踪专项测试文件。

---

## 三、完整 Firebase 环境工程门禁与回归实测表

| 验证项 | 执行命令 | 退出码 | 耗时 | 实测结果（通过 / 失败 / 跳过） | 结论 |
| --- | --- | :---: | ---: | --- | :---: |
| 1. TypeScript 类型检查 | `npm run lint`（`tsc --noEmit`） | `0` | — | 全仓零报错（含 `firebase.ts` 与 `leaderboardService.ts`） | **PASS** |
| 2. Vite 生产构建 | `npm run build`（`vite build`） | `0` | `3.39 s` | `1794 modules` 转换成功，产出 `dist/index.html`、`dist/assets/*` | **PASS** |
| 3. P2-F1 专项独立回归 | `node --import tsx --test src/game/stage_xi17_p2f1_relics_chains.test.ts` | `0` | `1,864.14 ms` | **5 项**（`1` suite）：`5` 通过、`0` 失败、`0` 跳过 | **PASS** |
| 4. XI-17 全套专项回归 | `node --import tsx --test src/game/stage_xi17_p2f1_relics_chains.test.ts src/game/stage_xi17_p1_topology_quests.test.ts src/game/stage_xi17_p2a_ch1_mainline.test.ts src/game/stage_xi17_p2b_ch2_mainline.test.ts src/game/stage_xi17_p2c_ch3_mainline.test.ts src/game/stage_xi17_p2d_ch4_mainline.test.ts src/game/stage_xi17_p2e_ch5_mainline.test.ts src/game/stage_xi17_foundation_extensions.test.ts src/game/stage_xi17_p0_r1_*.test.ts` | `0` | `20,880.97 ms` | **77 项**（`11` suites）：`77` 通过、`0` 失败、`0` 跳过 | **PASS** |
| 5. 当前规则门禁 | `npm run test:current-gates` | `0` | `138,394.40 ms` | **300 项**：`300` 通过、`0` 失败、`0` 跳过、`0` 取消 | **PASS** |
| 6. 存档安全专测 | `npm run test:save-safety` | `0` | `4,989.39 ms` | **17 项**（`2` suites）：`17` 通过、`0` 失败、`0` 跳过 | **PASS** |
| 7. 历史基准完整性守护 | `npm run test:historical-baselines` | `0` | `260.02 ms` | **1 项**：`1` 通过、`0` 失败、`0` 跳过 | **PASS** |
| 8. 全量 26 文件回归 | `npm test` | `0` | `303,897.44 ms` | **405 项**（`2` suites）：`405` 通过、`0` 失败、`0` 跳过、`0` 取消 | **PASS** |

---

## 四、历史资产 SHA-256 与交付状态确认

- `docs/` 已追踪资产复核：`/tmp/xi17_p2e_docs211_sha256.txt` → **`211 / 211 OK`**（零修改）。
- Stage 18.3 历史基准 CSV 复核：`/tmp/xi17_p2e_csv45_before.txt`（**`45 / 45 OK`**）与 `/tmp/xi17_p2_f0_csv_before.sha256`（**`51 / 51 OK`**）。
- `package.json`：零修改；暂存区 `git diff --cached --stat` 为空；`test/volume-11-xi17-p1` 本地所有 P2-F1 变更待授权后提交推送。
