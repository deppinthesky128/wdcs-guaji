# Stage 18.3-B-1-V2.1-R1 独立回归与工程验证报告

> **阶段**：Stage 18.3-B-1-V2.1-R1  
> **测试分支**：`test/stage18-3b1-v2-real-progression`  
> **工程环境**：Node `v22.23.5` + `tsx` + `tsc --noEmit` + `vite 8.3.0` + Headless Chrome Playwright

---

## 一、测试规模与保留情况统计

| 测试组别 | 文件 | 用例数 | 保留/新增状态 | 执行结果 |
|---|---|---|---|---|
| 历史基础引擎 + 平衡 + 审计 + Stage 18.3-A + B1-1/B1-2 + Supplement | `engine.test.ts`, `globalBalance.test.ts`, `stage18Audit.test.ts`, `stage18_3a.test.ts`, `stage18_3b1.test.ts` | **256 项** | 100% 保留，零删除/跳过/弱化 | **256 / 256 PASS** |
| Stage 18.3-B-1-V2 真实成长长程验证 | `src/game/stage18_3b1_v2.test.ts` | **7 项** | 100% 保留，零删除/跳过/弱化 | **7 / 7 PASS** |
| **历史合计** | — | **263 项** | **全部保留** | **263 / 263 PASS** |
| Stage 18.3-B-1-V2.1 宠物修复 + 证据闭环专项 | `src/game/stage18_3b1_v2_1.test.ts` | **10 项** | 100% 保留，零删除/跳过/弱化 | **10 / 10 PASS** |
| **Stage 18.3-B-1-V2.1-R1 本轮新增专项** | `src/game/stage18_3b1_v2_1_r1.test.ts` | **4 项** | **本轮新增** | **4 / 4 PASS** |
| **当前自动化测试总计（`npm test`）** | 8 个测试文件 | **277 项** | — | **277 / 277 PASS (`fail=0, skipped=0`)** |

---

## 二、证据属性严格分类

### 2.1 本轮实际执行的验证事项（Executed & Verified）

| 测试/验证项 | 范围与实测证据 | 结果 |
|---|---|---|
| **宠物入口健壮性** (`R1-PET-ROB-01 & 02`) | 验证 `checkAndGrantPets` 通过 `setActivePet` 触发首次/修复后自动出战；向 `pets.owned` 注入损坏 `id` 后验证 `setActivePet` 在 `normalizePetsState` 清洗之后二次核验返回 `{ ok: false }`，无悬空 `activePetId`；空串与未拥有宠物安全拦截 | **PASS** |
| **PET-03 统计口径拆分** (`R1-PET-03-SPLIT`) | `12` 次真实在线击杀 `crimson_beast`（获 `7500` 实际宠物经验、`Lv.1 -> Lv.7 (xp=234)`）与 `1` 次 `1e22` 注入压力测试（获 `5e21` 合成经验、`Lv.7 -> Lv.99 (xp=0)`）严格分开计数与导出至 `STAGE18_3B1_V2_1_R1_PET_GROWTH_RESULTS.csv` | **PASS** |
| **关键成长状态哈希审计** (`R1-HASH-01..04`) | 验证 `hashKeyProgressionState`（及别名 `hashState`）跨 `R00/R27/R28` 可区分、无序集合反转不变、且 10 个未覆盖字段（`playerName`, `achievements`, `logs`, `activity`, `gameSpeed`, `autoCastSkills`, `lastSettledAt`, `saveCount`, `pityCounters`, `bossRespawns`）变更时不误报变化 | **PASS** |
| **资源事件台账与守恒** (`R1-LEDGER-01 & 02`) | 共记录 `55` 条递增序列事件（`R1_EV_0001..R1_EV_0055`），明确区分 `TEST_FIXTURE_INIT` 与 `OFFICIAL_GAME_ACTION`；覆盖商店买/缺铜钱拒绝、VGR 门禁拦截、称号佩戴、天赋前置阻塞与 `Q10` 后成功解锁、专修训练、宗门任务+商店、鲲鹏 Stage 5 封印阻塞、宠物获取+出战、缺材料锻造阻塞、三件套采集/掉落/锻造/穿戴、`Q1..Q10` 击杀与任务领奖；13 项关注物品 + `spiritStones` + `copper` 守恒方程 100% 吻合 | **PASS** |
| **R28 Q1–Q10 非回归** (`R1-LEDGER` + `V2.1` + `stage18_3b1` Test 7) | 合法装备 B1-2 三件套与携带 `pet_flame_qilin` 后 `end_quasidi_1..10` 全胜通关；V2.1 独立同种子 `20/20` 胜负与单杀宠物经验一致；48 组合矩阵 100% 保留通过 | **PASS** |
| **原著保护与 Mod 隔离** (`stage18Audit`, `engine`, `stage18_3b1` Test 8, `PET-07/08`) | V1–V10 原版链路、`kunpeng` Stage 5 原著封印、Mod 开关隔离与原版宠物升级互不污染均在全套 277 项运行中全过 | **PASS** |
| **`npm run lint` (`tsc --noEmit`)** | 含全部生产代码、V2 Runner 与 R1 测试在内全仓 TypeScript 编译 | **PASS (0 errors)** |
| **`npm run build` (`vite build`)** | Vite 生产打包构建成功 | **PASS** |
| **Chrome Playwright E2E (`e2e_v2_1.py`)** | `vite preview` 载入加密存档，进入主界面与 `灵兽图鉴` 页签，验证已升级灵兽显示及 `携带出战` / `取消出战`（调用 `setActivePet`）切换 | **PASS (0 console/page errors)** |

### 2.2 仅通过源码检查确认的事项（Source Inspection Only）

- 全局检查 `rg -n "activePetId\s*=" src/` 确认全仓除 `questSystem.ts` 内部（`normalizePetsState` / `setActivePet`）与历史只读静态夹具测试 `stage18_3b1.test.ts:132` 外，不存在任何绕过 `setActivePet` 直接写入 `activePetId` 的生产或 Runner 路径（已在 `questSystem.ts` L149 修正 `checkAndGrantPets` 最后一处直接写入）。
- 源码核对宠物冻结清单：`MAX_PET_LEVEL`、`xpForPetLevel`、`grantActivePetXp`（0.5x）、`statsSystem.ts`（`0.15` / `0.4`）、`PETS` 基础数值与 R1 差异均保持原样。

### 2.3 本轮尚未测试或范围外事项（Not Tested in R1）

- **全量 R00–R28 重新跑通 + V2 CSV 覆盖**：遵照任务书要求，本轮复用 V2 (`811447e`) 与 V2.1 (`daa7361`) 既定长流程结论，未修改 V2 历史 `.md`/`.csv`，但全套 `npm test` 仍实际复跑了 `stage18_3b1_v2.test.ts`（7/7 通过）。
- **宠物 UI 新增功能（XP 进度条、进阶操作）**：因为宠物功能本轮冻结且未修改 `ProgressionViews.tsx`，无新 UI 组件待测。

### 2.4 历史报告引用声明

- `STAGE18_3B1_V2_*` 与 `STAGE18_3B1_V2_1_PET_GROWTH_RESULTS.csv` / `ONLINE_OFFLINE_RNG_PARITY.csv` / `STATE_HASH_AUDIT.csv` 均完好保留于仓库中作为 V2 / V2.1 历史基线；其中 V2.1 历史 `PET-03` 表内混计的 `kills=13` 已在本轮 R1 独立新表 `STAGE18_3B1_V2_1_R1_PET_GROWTH_RESULTS.csv` 中修正拆分为 `actual_combat_kills=12` 与 `synthetic_xp_injections=1`。
