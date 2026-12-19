# Stage XII-CONTENT-06-IMPL-A 验收报告

> **阶段名称**：Stage XII-CONTENT-06-IMPL-A 【祭道终极篇·诸世长生】地图、剧情、探索、任务、机关与统一奖励注册  
> **验收结论**：`PASS_WITH_ANCHORS`（本阶段全部范围内目标与生产接线已真实落盘并通过验证；保留明确标注的后续阶段边界锚点与 SSR 验证声明）

---

## 1. 固定 Git 基线与保护核验

| 项目 | 实际核验值 |
| --- | --- |
| 目标仓库 | `deppinthesky128/wdcs-guaji` |
| 固定父分支 | `test/xii-content-06-impl-0` |
| 固定父提交 | `746672f8a305eaf5c5a54801f754063d71938fca` |
| 固定父 Tree | `f20c12b4ca63b8b7a66a784ea3c574233f95652e` |
| 实施分支与独立 worktree | `test/xii-content-06-impl-a`（`R:/wdcs/xii-content-06-impl-a`） |
| `main` 保护基线 | `c795116671eca35e4986c8c38813f89dac7d8079`（未修改、未合并、未创建 PR、未强推） |
| 冻结与上游设计资产 diff | `git diff --name-only 746672f8a305eaf5c5a54801f754063d71938fca -- docs/design/volume12/` 为空（40 份冻结配置、121 份上游设计资产、C04/C05 冻结配置零修改） |
| 历史测试文件 | 零修改（严格遵循 WP-A21 禁止修改历史测试规则） |

---

## 2. 本阶段生产变更清单

### 修改的生产文件（11 个）
1. `src/game/types.ts`：新增 `'v12_c06_eternal_worlds'` 区域分组枚举；扩展 `Volume12C06State` 支持 IMPL-A 原始证据字段（`visitedMaps`、`discoveredHiddenNodes`、`completedExploreNodes`、`repeatNodeCooldowns`、`repeatNodeCompletionCounts`、`acceptedQuests`、`completedQuests`、`puzzleProgress`、`activeExploreRun`、`threeEraStoryEvidence`）。
2. `src/game/data/volume12Content06FrozenData.ts`：浏览器安全静态导入 `06/07/08/09/26` 冻结配置，导出 `isV12C06MapId`、`VOLUME12_C06_MAPS`（9 张）、`VOLUME12_C06_MATERIALS`（5 种）、`V12_C06_NODE_MAP`（88 个）、`V12_C06_MAIN_QUEST_MAP`（8 个）、`V12_C06_SIDE_QUEST_MAP`（12 个）、`V12_C06_PUZZLE_MAP`（8 组 / 32 关 / 128 选项）、`V12_C06_REWARD_ROW_MAP`（176 行）及运行时探索/机关适配器。
3. `src/game/data/maps.ts`：向生产 `MAPS` 注册 9 张 C06 终局地图，保持 `VOLUME12_MAPS === 28` 不变。
4. `src/game/data/items.ts`：向生产 `ITEMS` 注册 5 种 C06 终局材料（`mat_v12_c06_*`）。
5. `src/game/systems/volume12PrimordialAttributeSystem.ts`：新增 `creditV12C06UnifiedPrimordialRewardUnits`，将已核验的 C06 统一奖励以整数单位直接记入 `state.volume12.c05AttributeGrowth` 并通过 `claimedEntitlementIds` 保证幂等与账本守恒。
6. `src/game/systems/volume12Content05State.ts`：更新 `sanitizeV12C05AttributeGrowthState`，在存档归一化与 WDCS1 往返期间保留已验证的 IMPL-A `c06_once:*` / `c06_repeat:*` 交易凭证，并直接从 `V12_C06_REWARD_ROW_MAP` 重算整数单位，拒绝伪造数值与未接线未来类别。
7. `src/game/systems/volume12Content06State.ts`：
   - **修复 `C06-I0-A01`**：全部布尔字段改为严格 `=== true` 判定；`unlockedMaps`、`zoneAuthority`、`threeEraStoryEvidence` 全部改为从真实原始证据派生，拒绝伪造字符串/数字/对象 truthy 载荷。
   - **修复 `C06-I0-A02`**：移除 `copperCoffinLordPrereqUnlocked` 旁路，严格要求完整 `shatter_origin` 真结局权威证据（`endingReached === 'shatter_origin'`、`flag_v12_ending_shatter_origin`、`ancestorsTerminated === true`、`boss_v12_plateau_consciousness` 击杀记录）。
   - **模块接线开关**：仅开放 `V12_C06_MODULE_WIRING.mapAndStory = true`（`foundationAndSave = true`），其余 10 个未来模块（`purificationIdle`、`purificationBattle`、`regionBoss`、`materialExchange`、`threeEraInvestigation`、`copperCoffinChallenge`、`terminalEquipment`、`beyondPillCap`、`achievementBackfill`、`ui`）严格保持 `false`。
8. `src/game/systems/explorationSystem.ts`：接入 C06 运行时探索节点与机关定义查询。
9. `src/game/systems/volume12System.ts`：在 `canTravelVolume12Map` 接入 C06 地图移动校验，在 `sanitizeVolume12State` 透传已核验的 `claimedEntitlementIds` 与真结局初判供 `saveSystem.ts` 进一步权威归一化。
10. `src/components/Volume12View.tsx`：挂载最小可用 `Volume12C06StoryPanel`。
11. `src/App.tsx`：向 `Volume12View` 透传 C06 地图切换、探索、任务接取/提交与机关作答真实生产回调。

### 新增文件（4 个）
1. `src/game/systems/volume12Content06System.ts`：C06 地图 DAG 准入与移动、88 探索节点运行时（含单活动槽位、隐藏发现、重复 `_first` 首次通与 300s 时钟回拨安全冷却）、8 主线 + 12 支线任务状态机、8 机关 / 32 阶段 / 128 选项结算、176 行统一奖励注册表与 100,000 点预算分区、满包原子前置校验与统一账本结算。
2. `src/components/Volume12C06StoryPanel.tsx`：最小可用 C06 剧情探索与任务/机关面板（无调试按钮、无伪造解锁按钮，明确展示后续阶段待开放模块）。
3. `src/game/stage_xii_content_06_impl_a.test.ts`：10 组专项验收测试（206 处 `assert.*` 断言调用，`>= 120` 达标）。
4. `docs/reports/Stage-XII-CONTENT-06-IMPL-A.md`：本阶段正式验收报告。

---

## 3. 核心生产注册与数值守恒核验

| 核验维度 | 冻结规格 | 生产实现核验结果 |
| --- | --- | --- |
| 境界与原十二卷地图保护 | `REALMS.length === 30`，`VOLUME12_MAPS.length === 28` | 完全保持不变 |
| C06 终局地图 | 9 张（`EX-01`~`EX-08` + `EX-B01`） | 全部注册至 `MAPS`，`EX-01`/`EX-B01` 真结局后自然开放，`EX-02`~`EX-08` 严格受 IMPL-B 前置门禁拦截 |
| C06 终局材料 | 5 种（`mat_v12_c06_*`） | 全部注册至 `ITEMS`，满包（200 槽位）时原子拒绝并零扣减/零入账 |
| 探索节点 | 88 个（32 主线 / 24 支线 / 16 隐藏 / 16 重复） | 88 个全量注册；重复节点首通写入 `c06_once:${sourceId}_first`（2,000 单位），再次完成受 300s 冷却与时钟回拨保护并仅入账重复奖励（99 单位） |
| 主线与支线任务 | 8 主线（`EX-Q01`~`EX-Q08`）+ 12 支线（`EX-SQ01`~`EX-SQ12`） | 全量注册；`EX-Q01` 可自然完成并结算 1,000 点（10,000 单位）；`EX-Q02` 正确标注被未接线 IMPL-B Boss 阻断；`EX-Q08` 严格保持阻断 |
| 探索机关 | 8 组 / 32 阶段 / 128 选项 | 禁止跳关、错答不推进且零奖励、完成唯一结算 |
| 统一奖励注册表与预算 | 176 行（136 once = 100,000 点 / 1,000,000 单位；40 repeat） | IMPL-A 已接线 132 行（116 once = 50,000 点 + 16 repeat）；未来预留 44 行（20 once = 50,000 点 + 24 repeat）严格拒绝发放 |
| 存档兼容与隔离 | 旧档升级、WDCS1 往返、3 次归一化幂等、6 槽位隔离 | 全部在真实 `saveSystem` 路径下通过 |

---

## 4. 自然可达验证 vs. 测试注入验证与 SSR 诚实声明

1. **自然可达验证（真实玩家路径）**：
   - 真结局验证后自然进入 `EX-01` / `EX-B01`；
   - 自然完成 `EX-01` 主线/隐藏/重复探索节点、`EX-Q01` 主线任务、`EX-SQ01` 支线任务与 `EX-01` 机关四关，并完整通过 `WDCS1.` 导出导入与 6 槽位隔离验证。
2. **显式测试注入验证（非自然路径）**：
   - 由于 `EX-Q02` / `EX-Q03` 依赖 IMPL-B 区域 Boss 击杀，针对 `EX-Q04` / `EX-Q05` / `EX-Q06` 全部 6 种并行顺序解锁 `EX-Q07` 的单元测试采用显式测试注入前置里程碑（`EX-Q01/Q02/Q03` 目标证据与 `defeatedBosses`），并验证 `threeEraStoryEvidence` 与战斗证明 `threeEraProofs` 严格分离、`EX-Q08` 仍保持阻断。
3. **UI 验证边界（SSR 而非真实浏览器点击）**：
   - `Volume12C06StoryPanel` 通过 React `renderToStaticMarkup`（SSR）验证未解锁态与已解锁态渲染结构、`EX-01`/`EX-B01` 与预算展示及零伪造/调试按钮；本次**未**执行真实无头浏览器点击回放，已在测试名与本报告中如实标注。

---

## 5. 构建、类型检查与回归矩阵

| 验证项 | 命令 | 结果 | 与父基线 `746672f8` 对比说明 |
| --- | --- | --- | --- |
| TypeScript 类型检查 | `npm run lint`（`tsc --noEmit`） | `0` 错误（PASS） | 与父基线一致 |
| 生产构建 | `npm run build`（`vite build`） | PASS（2.58s） | 与父基线一致 |
| IMPL-A 专项验收 | `npx tsx --test src/game/stage_xii_content_06_impl_a.test.ts` | `10/10 PASS`（206 处断言） | 新增套件全绿 |
| C04 回归（4 套件） | `npx tsx --test src/game/stage_xii_content_04_*.test.ts` | `24/24 PASS` | 与父基线 `24/24` 一致，零回归 |
| C05 回归（8 套件） | `npx tsx --test src/game/stage_xii_content_05_*.test.ts` | `99/99 PASS` | 与父基线 `99/99` 一致，零回归 |
| IMPL-0 历史套件 | `npx tsx --test src/game/stage_xii_content_06_impl_0.test.ts` | `7/8 PASS`（1 处预期阶段演进差异） | 唯一差异为历史 IMPL-0 守卫断言 `V12_C06_MODULE_WIRING.mapAndStory === false`（IMPL-A 已按任务书正式开启为 `true`）；按 WP-A21 禁止修改历史测试 |

---

## 6. 遗留锚点与 IMPL-B 交接清单

1. **边界锚点（非缺陷，供后续阶段接线）**：
   - `C06-IA-A01`（历史守卫差异）：`stage_xii_content_06_impl_0.test.ts:301` 断言 `mapAndStory === false` 属阶段演进预期差异，未篡改历史测试。
   - `C06-IA-A02`（浏览器实机点击）：当前最小 C06 面板仅完成 SSR 渲染与 `App.tsx` 回调静态接线核验，后续 UI 集成阶段（IMPL-E）需补齐真实浏览器交互验收。
   - `C06-IA-A03`（未接线模块守卫）：10 个未来模块开关与 44 行未来奖励（50,000 点 once + 24 行 repeat）维持 fail-closed，严禁越界开放。
2. **IMPL-B 交接输入**：
   - 复用 `volume12Content06System.ts` 的 `settleV12C06UnifiedRewardSource`、`evaluateV12C06MapAccess` 与 `V12_C06_UNIFIED_REWARD_REGISTRY`，在开启 `purificationIdle` / `purificationBattle` / `regionBoss` 后自动解锁 `EX-02`~`EX-08` 与对应区域 Boss 首杀/重复奖励。
   - 保持 `test/xii-content-06-impl-a` 为 IMPL-B 的固定父基线，继续严禁修改 `docs/design/volume12/content06/frozen/` 全部 40 份冻结配置。
