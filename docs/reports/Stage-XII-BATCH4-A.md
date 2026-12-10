# Stage XII-BATCH4-A｜Batch4-0 决策定版与 V12 配方解锁・采集权能对称・抗蚀功法落地验收报告

## 一、基本信息与 Git 基线

- **仓库**：`https://github.com/deppinthesky128/wdcs-guaji`
- **实施分支**：`test/xii-batch4-a`
- **固定父提交（Batch4-DESIGN-01 基线）**：`132f9dd122241d4eb49240c9f940148239a8f18f`（基于 `test/xii-batch3-polish-01` `@ 2ca8cef3ce334fa35e4986c8c38813f89dac7d8079`）
- **`origin/main`（未修改）**：`c795116671eca35e4986c8c38813f89dac7d8079`
- **主工作区状态**：`/home/antigravity/deppinthesky128/wdcs-guaji` 停留在 `main` 且工作区完全干净；本批次全部实施与测试均在隔离 worktree `/home/antigravity/wdcs-batch4-a` 执行。
- **执行环境**：Linux / Node.js `v22.23.5` / npm `12.2.2`（`npm install --no-package-lock --legacy-peer-deps` 安装依赖）

---

## 二、Batch4-0 待决策事项定版记录（用户授权按推荐方案冻结）

在用户确认「可以，都按你的建议来处理」后，正式将 `Stage-XII-BATCH4-DESIGN-01` 第 10.2 节 `D-B4-01 ~ D-B4-05` 按推荐方案锁定如下：

| 决策编号 | 冻结结论 | 实施归口 |
|---|---|---|
| **D-B4-01** | **方案 1**：保留 `skillSystem.ts` `MAX_SKILL_LEVEL = 99` 不变（零冲击 Stage 18.x）；将 `VOLUME12_RECIPES` 调整至 `Lv.90–99` 并引入 `requiredV12Authority`（`P0/P1/P2/P3/P5`）门禁 | **本批次（Batch4-A）已完成** |
| **D-B4-02** | **方案 1+2**：将 `getV12ActiveCorruptionResistance` 引用的 `tech_immortal_sutra`、`tech_eternal_immortality`、`tech_tahua_free_method` 正式落地为 `VOLUME12_TECHNIQUES` 并接入 V12 主线任务奖励 | **本批次（Batch4-A）已完成** |
| **D-B4-03** | **方案 1**：后续落地可切换「道痕印刻共鸣槽」与满额 `150` 溢出材料补偿（`verifiedDaoTraceInsight` 永不扣除） | 预留至 **Batch4-D** |
| **D-B4-04** | **方案 1**：后续按 T1–T3 补齐关键 V12 缺失装备槽位并配平单件权重，严守 `M_gear <= 12.5` | 预留至 **Batch4-D** |
| **D-B4-05** | **方案 1+2**：后续在 `XII-24` 战局中按 `dt` 真实递减 `sourceBreakWindowSec` 并支持破节点续窗与先贤共鸣重开 | 预留至 **Batch4-B** |

> 严格守住第十二卷冻结红线：`REALMS.length === 30`、R29 内部 13 阶、`M_panel <= 6075x`、`v11Bonus` 单次绝对值、抗蚀上限 `0.85`、在线 `100` 坏结局 / 离线 `60` 封顶、R16 全局只读锁定、`D04 OfflineReport` 延期、`P3-03` `v12BossCategoryKills` 及全部 45 份 Stage 18.3 CSV 均未改动。

---

## 三、Batch4-A 修改范围与内容说明

### 3.1 `D-B4-01` / `R-B4-01`：解封 V12 炼丹/炼器配方并接通权能门禁

1. [`src/game/types.ts`](file:///home/antigravity/wdcs-batch4-a/src/game/types.ts#L484-L488)：为 [`CraftingRecipe`](file:///home/antigravity/wdcs-batch4-a/src/game/types.ts#L473-L488) 新增可选字段 `requiredV12Authority?: Volume12AuthorityLevel;`。
2. [`src/game/data/volume12WorldData.ts`](file:///home/antigravity/wdcs-batch4-a/src/game/data/volume12WorldData.ts#L2147-L2256)：保持 `MAX_SKILL_LEVEL = 99` 不动，将 `VOLUME12_RECIPES` 6 张配方全部收敛至 `Lv.90–99` 并绑定权能门禁：
   - `craft_v12_clear_origin_elixir`（清源稳神丹）：`reqLevel: 90`，`requiredV12Authority: 'P0'`
   - `craft_v12_t1_soul_river_blade`（V12-T1·镇魂渡渊剑）：`reqLevel: 95`，`requiredV12Authority: 'P1'`
   - `craft_v12_pure_lotus_dew`（净世莲心露）：`reqLevel: 95`（原 `100`），`requiredV12Authority: 'P2'`
   - `craft_v12_t2_ten_fiends_halberd`（V12-T2·十凶破劫戟）：`reqLevel: 97`（原 `105`），`requiredV12Authority: 'P3'`
   - `craft_v12_t3_jidao_origin_sword`（V12-T3·断源祭道剑）：`reqLevel: 99`（原 `115`），`requiredV12Authority: 'P5'`
   - `craft_v12_t3_void_step_greaves`（V12-T3·踏雾断界靴）：`reqLevel: 99`（原 `115`），`requiredV12Authority: 'P5'`
3. [`src/game/systems/volume12System.ts`](file:///home/antigravity/wdcs-batch4-a/src/game/systems/volume12System.ts#L4303-L4345)：新增纯只读鉴权函数 [`checkV12RecipeAuthority`](file:///home/antigravity/wdcs-batch4-a/src/game/systems/volume12System.ts#L4303-L4345)，复用 `extractV12AuthorityEvidenceFromState` / `computeVerifiedV12MaxAuthorityLevel` fail-closed 校验真实世界证据，防内存伪造 `authorityLevel`。
4. 在线 [`startCraftingActivity`](file:///home/antigravity/wdcs-batch4-a/src/game/systems/engine.ts#L160-L163) & crafting tick（[`engine.ts`](file:///home/antigravity/wdcs-batch4-a/src/game/systems/engine.ts#L553-L556)）、离线结算 [`calculateAndApplyOfflineProgress`](file:///home/antigravity/wdcs-batch4-a/src/game/systems/offlineSystem.ts#L342-L348) 及 [`SkillsCraftingView.tsx`](file:///home/antigravity/wdcs-batch4-a/src/components/SkillsCraftingView.tsx#L425-L545) 全部接入统一配方权能门禁与 R16 终局锁定只读按钮态。

### 3.2 `R-B4-02`：修复 V12 采集在线/离线权能不对称

1. [`src/game/systems/volume12System.ts`](file:///home/antigravity/wdcs-batch4-a/src/game/systems/volume12System.ts#L4351-L4402)：新增纯只读 [`checkV12GatheringAccess`](file:///home/antigravity/wdcs-batch4-a/src/game/systems/volume12System.ts#L4351-L4402)，同步校验 Mod 启用、R29 入卷、`map_travel` 对应权能等级及 `state.unlockedMaps.includes(action.reqMapId)`。
2. 统一接入在线 [`startGatheringActivity`](file:///home/antigravity/wdcs-batch4-a/src/game/systems/engine.ts#L118-L121) & gathering tick（[`engine.ts`](file:///home/antigravity/wdcs-batch4-a/src/game/systems/engine.ts#L486-L489)）、离线 [`calculateAndApplyOfflineProgress`](file:///home/antigravity/wdcs-batch4-a/src/game/systems/offlineSystem.ts#L251-L256) 与 [`SkillsCraftingView.tsx`](file:///home/antigravity/wdcs-batch4-a/src/components/SkillsCraftingView.tsx#L160-L242)，消除 P0 阶段高技能等级绕过权能/未解锁区域开启高级采集的漏洞。

### 3.3 `D-B4-02` / `R-B4-03`：落地三部 V12 抗蚀功法并修复审计跨卷泄露

1. [`src/game/data/volume12WorldData.ts`](file:///home/antigravity/wdcs-batch4-a/src/game/data/volume12WorldData.ts#L5209-L5300) 与 [`src/game/data/techniques.ts`](file:///home/antigravity/wdcs-batch4-a/src/game/data/techniques.ts#L329)：正式定义并注册 [`VOLUME12_TECHNIQUES`](file:///home/antigravity/wdcs-batch4-a/src/game/data/volume12WorldData.ts#L5209-L5300)：
   - `tech_immortal_sutra`（天帝经·渡厄古篇，`maxLevel: 100`，`modId: 'perfect_zhetian'`，主动抗蚀 `+0.25`）→ 绑定至 Ch1 终局任务 `q_v12_ch1_03_counterflow_abyss` 奖励。
   - `tech_eternal_immortality`（不灭经·残缺秘卷，`maxLevel: 100`，`modId: 'perfect_zhetian'`，主动抗蚀 `+0.25`）→ 绑定至 Ch4 任务 `q_v12_ch4_03_samsara_sea` 奖励。
   - `tech_tahua_free_method`（他化自在大法·高原真意，`maxLevel: 100`，`modId: 'perfect_zhetian'`，主动抗蚀 `+0.20`）→ 绑定至 Ch4 终局任务 `q_v12_ch4_04_huang_projection` 奖励。
2. **全量测试捕获的跨卷审计边界修复**：全量 `npm test` 首跑捕获 `Stage 18 Test 2/4/8` 与 `Stage 18.5-B Test 2` 报错（`Reachable R13/R12 ATK ratio (418260.80x)`），根因为 [`globalBalanceAuditSystem.ts`](file:///home/antigravity/wdcs-batch4-a/src/game/systems/globalBalanceAuditSystem.ts#L47-L76) 的 `getTechniqueEffectiveMinRealm` 对未登记功法默认返回 `13`（R13），导致 Stage 18 R13–R17 审计模型自动装备了三部 V12 R29 功法。已在 [`TECHNIQUE_REAL_MIN_REALM`](file:///home/antigravity/wdcs-batch4-a/src/game/systems/globalBalanceAuditSystem.ts#L62-L64) 与 `tech_v12_` 分支将该三门功法精准映射为 `29`（R29），全量测试随即回到 `378 pass / 27 fail` 零新增失败基线。

---

## 四、文件变更清单与差异规模

| 文件 | 变更类型 | 差异规模 |
|---|---|---:|
| `src/game/types.ts` | 修改 | `+1` |
| `src/game/data/volume12WorldData.ts` | 修改 | `+103 / -6` |
| `src/game/data/techniques.ts` | 修改 | `+2 / -1` |
| `src/game/systems/volume12System.ts` | 修改 | `+107` |
| `src/game/systems/engine.ts` | 修改 | `+12 / -2` |
| `src/game/systems/offlineSystem.ts` | 修改 | `+14 / -4` |
| `src/game/systems/globalBalanceAuditSystem.ts` | 修改 | `+4` |
| `src/components/SkillsCraftingView.tsx` | 修改 | `+65 / -16` |
| `src/game/stage_xii_batch4_a.test.ts` | 新增 | `+428`（4 项测试） |
| `docs/reports/Stage-XII-BATCH4-A.md` | 新增 | 本文档 |

---

## 五、全量验证命令、实测结果与历史基线对照

以下全部命令均在最终定稿后于 `/home/antigravity/wdcs-batch4-a`（Node `v22.23.5`，npm `12.2.2`）真实重新执行：

| 验证项目 | 实际执行命令 | 退出码 | 结果 |
|---|---|---:|---|
| TypeScript 类型检查 | `npm run lint` | `0` | **PASS**（0 错误） |
| 生产构建（Node 22 + Vite 8.4.2） | `npm run build` | `0` | **PASS**（1800 modules；`dist/index.html` 1.55 kB、`dist/assets/index-BXMcL-uz.css` 154.18 kB、`dist/assets/index-UQGt03jc.js` 4,877.77 kB） |
| Batch4-A 专项测试 | `node --import tsx --test src/game/stage_xii_batch4_a.test.ts` | `0` | **4 pass / 0 fail** |
| 第十二卷全套专项（18 个文件） | `node --import tsx --test src/game/stage_xii_*.test.ts` | `0` | **21 suites / 204 pass / 0 fail** |
| 第十一卷 XI.17 全套专项 | `node --import tsx --test src/game/stage_xi17_*.test.ts` | `0` | **16 suites / 111 pass / 0 fail** |
| 存档安全与六槽专项 | `npm run test:save-safety` | `0` | **2 suites / 17 pass / 0 fail** |
| 历史基线完整性检查 | `npm run test:historical-baselines` | `0` | **1 pass / 0 fail**（45 份 Stage 18.3 CSV 只读完整） |
| 全量测试脚本 | `npm test` | `1` | **405 tests：378 pass / 27 fail**（与 `2ca8cef` 固定基线 27 项失败名称逐项完全一致，**零新增失败**） |

### 5.1 全量 `npm test` 27 项既有历史基线失败逐项对照

本次 `npm test` 失败序号与 `Stage-XII-BATCH3-POLISH-01` 记录的 27 项 Stage 18.x / `R4-GATE-06` 历史基线完全重合（#243, #262, #264–266, #271, #275–279, #293–294, #296–297, #306, #311, #339, #353, #358–359, #365–366, #369, #374, #378, #388），无任何新增、替换或漂移失败。

---

## 六、问题统计与后续规划

- **本批次关闭**：`R-B4-01 / D-B4-01`（CLOSED）、`R-B4-02`（CLOSED）、`R-B4-03 / D-B4-02`（CLOSED）
- **新增 P0 / P1 / P2 / P3**：`0`
- **既有按批次边界延后事项**（不在 Batch4-A 范围）：
  - `Batch4-B`：十祖 & 高原意识多阶段、`sourceBreakWindowSec` 实计时（`D-B4-05`）。
  - `Batch4-C`：高原探索多阶段/区域事件联动与半步九重玩法分化。
  - `Batch4-D`：道痕印刻共鸣（`D-B4-03`）与 V12 装备空位补全（`D-B4-04`）。
  - `Batch4-E`：任务前置显式链、V12 称号/成就补齐与 UI 导引打磨。

---

## 七、最终裁定

**PASS**

`Batch4-0` 五项决策已定版落地；`Stage XII-BATCH4-A` 三项阻断与集成修复（V12 `Lv.90–99` + 权能配方解锁、采集在线/离线/UI 权能门禁对称、三门 V12 抗蚀功法实装与任务授予）及 Stage 18 R29 跨卷审计隔离均已完成；`npm run lint`、`npm run build`、第十二卷全套（204/204）、XI.17 全套（111/111）、`test:save-safety`（17/17）与 `test:historical-baselines`（1/1）全部通过，`npm test` 严格维持 `378 pass / 27 fail` 零新增失败。可安全进入 **`Stage XII-BATCH4-B`**。
