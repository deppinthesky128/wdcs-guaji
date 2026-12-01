# Stage 18.3-B-1-V2.1-R1 补充验收报告

> **阶段名称**：Stage 18.3-B-1-V2.1-R1（真实成长路径证据闭环补强 + 宠物系统阶段性冻结与后续开发锚点）  
> **最终结论**：**PASS（有边界诚实说明，未越权改动冻结数值，待人工验收）**  
> **基准与分支**：`main` 未改（`43960a33fd0d981082d1d0d5ad960439d499cccc`）；测试分支 `test/stage18-3b1-v2-real-progression`（承接 V2.1 `daa7361cba5893340d348c04337387087eabfd13`）。

---

## 一、核心目标验收对照表

| 验收维度 | R1 要求 | 实测证据与交付物 | 结论 |
|---|---|---|---|
| **A. 宠物系统冻结与入口健壮性** | 冻结曲线/比例/上限/属性；核查 `checkAndGrantPets` 直接写 `activePetId` 与 `setActivePet` 归一化后二次校验；建立 `PET_SYSTEM_FUTURE_DEVELOPMENT_ANCHOR.md` | 1) 已修复 `questSystem.ts` L149–151（`checkAndGrantPets` 改为调用 `setActivePet`）与 L247–252（`setActivePet` 在 `normalizePetsState` 后二次确认 `owned[petId]`，防止损坏条目造成悬空 `activePetId`）；<br>2) `MAX_PET_LEVEL = 99`、`xpForPetLevel`、`0.5` 击杀比例、`stageTier` 及属性倍率零改动；<br>3) `R1-PET-ROB-01 & 02` 验证通过；<br>4) 完成 `docs/reports/PET_SYSTEM_FUTURE_DEVELOPMENT_ANCHOR.md`（A–F 全章节含冻结声明） | **PASS** |
| **B. 资源事件台账与守恒核对** | 补齐 `STAGE18_3B1_V2_1_RESOURCE_EVENT_LEDGER.csv`；区分 `TEST_FIXTURE_INIT` 与 `OFFICIAL_GAME_ACTION`；失败拦截与原因记录；期初+获取-消耗=期末守恒 | 生成 `55` 条严格递增事件（`R1_EV_0001..R1_EV_0055`），`TEST_FIXTURE_INIT` (3 条) 与 `OFFICIAL_GAME_ACTION` (52 条) 清晰分离；失败事件（铜钱不足、VGR 前置门禁、Q10 天赋前置门禁、鲲鹏 Stage 5 封印、缺材料锻造阻塞）均如实记入 `success=false` 与 `failure_reason`；13 项关注物品 + `spiritStones` + `copper` 守恒 100% 吻合（未拆行次要资源见 `R1_KNOWN_ISSUES.md` `KI-05`） | **PASS** |
| **C. 状态哈希报告与范围修正** | 正名为 `hashKeyProgressionState`，明确不是完整游戏状态哈希，覆盖字段变更必变、集合重排不变、未覆盖字段实测不误报 | `stage18_3b1_v2_runner.ts` 已正名为 `hashKeyProgressionState`（保留 `hashState` 兼容别名）；`R1-HASH-01..04` 与 `STAGE18_3B1_V2_1_STATE_HASH_COVERAGE_AUDIT.md` 实测并记录全部 14 类覆盖字段与 6 类明确未覆盖字段（10 项未覆盖字段变更时哈希零误动） | **PASS** |
| **D. PET-03 统计口径纠正** | 分离真实击杀（12）与经验注入压力测试（1），不得将注入计入击杀数，保持三处一致 | `R1-PET-03-SPLIT` 与 `STAGE18_3B1_V2_1_R1_PET_GROWTH_RESULTS.csv` 已拆分为：<br>- `PET-03_REAL_COMBAT`：`actual_combat_kills=12`, `synthetic_xp_injections=0`, `actual_pet_xp_gained=7500`, `Lv.1 -> Lv.7 (xp=234)`；<br>- `PET-03_SYNTHETIC_STRESS`：`actual_combat_kills=0`, `synthetic_xp_injections=1`, `synthetic_pet_xp_gained=5e21`, `Lv.7 -> Lv.99 (xp=0)` | **PASS** |
| **E. 独立回归与工程质量** | 保留 263 历史 + 10 V2.1；新增 R1 测试通过；lint / tsc / build / E2E / 原著与 Mod 隔离全通过 | `npm test` **277 / 277 PASS**（263 历史 + 10 V2.1 + 4 R1）；`npm run lint` (`tsc --noEmit`) PASS；`npm run build` (`vite build`) PASS；Chrome Playwright E2E `E2E_V2_1_PASS`（0 console/page errors） | **PASS** |

---

## 二、R1 关键资源守恒核对表（摘自 `R1-LEDGER-01 & 02` 实测数据）

| 资源 ID | 期初 (`opening`) | 正向获取 (`+`) | 消耗 (`-`) | 期末 (`closing`) | 核对结果 (`期初+净变==期末`) |
|---|---:|---:|---:|---:|---|
| `copper`（铜钱） | `100000` | `+72376386086`（55 行 `currency_delta` 求和） | — | `72376486086` | **守恒 (`PASS`)** |
| `spiritStones`（灵石） | `0` | `+40` | `0` | `40` | **守恒 (`PASS`)** |
| `mat_quasidi_origin_stone` | `0` | `+24964` | `-22`（三件套锻造） | `24942` | **守恒 (`PASS`)** |
| `mat_xianwang_crown_jade` | `0` | `+19879` | `-20`（三件套锻造） | `19859` | **守恒 (`PASS`)** |
| `mat_dark_origin` | `0` | `+12` | `-12`（三件套锻造） | `0` | **守恒 (`PASS`)** |
| `ore_copper` | `0` | `+2626` | `0` | `2626` | **守恒 (`PASS`)** |
| `potion_major_heal` | `0` | `+5`（NPC 购买） | `-3`（Q6/Q9/Q10 自动回血消耗） | `2` | **守恒 (`PASS`)** |
| `pill_foundation` | `0` | `+1`（宗门兑换） | `0` | `1` | **守恒 (`PASS`)** |
| `eq_quasidi_abyss_halberd` | `0` | `+1`（锻造） | `0`（已装备至 `weapon` 槽） | `1` | **守恒 (`PASS`)** |
| `eq_quasidi_astral_armor` | `0` | `+1`（锻造） | `0`（已装备至 `top` 槽） | `1` | **守恒 (`PASS`)** |
| `eq_quasidi_void_greaves` | `0` | `+1`（锻造） | `0`（已装备至 `shoes` 槽） | `1` | **守恒 (`PASS`)** |
| `eq_village_medal` | `0` | `+1`（任务领奖） | `0` | `1` | **守恒 (`PASS`)** |
| `food_roast_meat` | `6` | `+5`（任务领奖） | `0` | `11` | **守恒 (`PASS`)** |

---

## 三、本轮新增交付文件总表

1. `docs/reports/STAGE18_3B1_V2_1_R1_FINAL_ACCEPTANCE_REPORT.md`
2. `docs/reports/STAGE18_3B1_V2_1_RESOURCE_EVENT_LEDGER.csv`
3. `docs/reports/STAGE18_3B1_V2_1_STATE_HASH_COVERAGE_AUDIT.md`
4. `docs/reports/STAGE18_3B1_V2_1_REGRESSION_REPORT.md`
5. `docs/reports/PET_SYSTEM_FUTURE_DEVELOPMENT_ANCHOR.md`
6. `docs/reports/STAGE18_3B1_V2_1_R1_KNOWN_ISSUES.md`
7. `docs/reports/STAGE18_3B1_V2_1_R1_PET_GROWTH_RESULTS.csv`（R1 独立拆分后的 PET-03 口径核对表，未覆盖 V2.1 历史文件）
8. `src/game/stage18_3b1_v2_1_r1.test.ts`（4 项 R1 专项验证用例，已纳入 `package.json` `"test"` 脚本）

---

## 四、停止声明

Stage 18.3-B-1-V2.1-R1 全部补充验收、宠物系统冻结及开发锚点工作均已收口在测试分支 `test/stage18-3b1-v2-real-progression`，`main` 分支未被修改或合并，未部署或同步 Pages，**已停止并等待用户验收，未进入 B1-3。**

---

## 五、R1.1 修订记录（数值纠错，不改写其他历史结论）

- **修订日期**：2026-12-01（UTC）/ 2026-11-30（PST）
- **原值**：第二节守恒表中 `copper` 正向/净变化误记为 `+72376486086`（即误将期末值填入净增加列）。
- **修正值**：`+72376386086`（`72,376,386,086`）。
- **计算依据**：直接读取 `docs/reports/STAGE18_3B1_V2_1_RESOURCE_EVENT_LEDGER.csv`（共 55 行事件，`R1_EV_0001..R1_EV_0055`，原始 CSV 未改动），对全表 `currency_delta` 求和得 `72,376,386,086`；核对期初铜钱 `100,000` + 净变化 `72,376,386,086` = 期末铜钱 `72,376,486,086`，守恒方程严格成立（已于 `src/game/stage18_3b1_v2_1_r1_1.test.ts` 自动化断言锁定）。
