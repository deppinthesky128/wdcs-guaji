# Stage XIII-FINAL-01-R2 生产经济权威直连与最终证据收敛报告（停止上报等待 GPT 裁决）

- **项目**：《武道长生录》第十三卷·超脱诸世（`deppinthesky128/wdcs-guaji`）
- **阶段**：`Stage XIII-FINAL-01-R2`（`AuthorizedScope = FINAL_01_R2_ONLY`）
- **固定父基线**：`origin/test/xiii-final-01-r1`（Commit `dd0d8c5e4d9e5586b9c503c1294c4362f36b05a3` / Tree `bbbd85e0085f29427fc19e7f86bdb5acf8b1563f`）
- **生产 `main` 固定基线**：`cdd3e45d1823ddfdbcb846e757aca241f2489aa6`（未触碰）
- **实施分支**：`test/xiii-final-01-r2`（独立洁净工作区）
- **阶段结论**：**`BLOCKED_D161_PRODUCTION_VS_FROZEN_AUTHORITY_CONFLICT`**（按 D161 与第 10 节要求立即停止并提交权威差异，未擅自修改任何生产成本或冻结预算）
- **未决问题数**：`Open P0 = 1`，`Open P1 = 2`
- **锁定标志**：`v13RuntimeVerified = false` / `fourLayerClosedLoopPassed = false` / `FINAL02Authorized = false` / `ReleaseAuthorized = false`

## 1. WP-00 复现 R1 经济证据缺陷（A–F）与生成源码定位

原始证据：`docs/audits/volume13/final-01-r2/wp00-r1-economic-defect-reproduction.json`

| 缺陷 | 复现结论 | 源码定位 | 根因定性（审计生成缺陷 vs 生产真实权威） |
| :--- | :---: | :--- | :--- |
| **A** | 已复现 | `scripts/generate_xiii_final_01_r1_audits.ts:295-375`（第 315 行 `weight: 0.25`） | `ACT_REALM_T01_T06_BREAKTHROUGH` 的 `6670` 大道精华与 `46250` 铜钱确系主线预算 `26680`/`185000` 的精确 `25%` 拆分；真实生产 `realmConfig.ts:48-82` 的 T01–T06 突破成本为 `1740 / 138 / 90 / 120 / 50 / 0 / 0 / 0 / 29000`。 |
| **B** | 已复现 | `scripts/generate_xiii_final_01_r1_audits.ts:315` | R1 登记 `T06/Q5_CH4_CLEARED`，而生产 `realmConfig.ts:78` 规定 T06 权限为 **`Q8`**。 |
| **C** | 已复现 | `scripts/generate_xiii_final_01_r1_audits.ts:391-401` | R1 使用人工固定日产乘以 `activityFactor=1.35`（`0.45*1.35=0.61` 世界之心、`1.15*1.35=1.55` 超脱印记），在未开放世界时即每日发放小数增量。 |
| **D** | 已复现 | `scripts/generate_xiii_final_01_r1_audits.ts:468-508` | 世界槽位按硬编码 `firstWorldUnlockDay=12` 启动产出，与第 24 天才登记的 `ACT_RW01_STARTUP_AND_WS5_COMPLETION` 支付完全脱节。 |
| **E** | 已复现 | `scripts/generate_xiii_final_01_r1_audits.ts:1022-1032` | 九资源来源全部硬编码为相同 4 个泛化类别数组，未列出具体奖励 ID 与领取事务。 |
| **F** | 已复现 | `scripts/generate_xiii_final_01_r1_audits.ts:307-375` | 确认 `actual-graduation-payment-ledger.csv` 全部 **143** 行均由 `buildItemizedGraduationPayments` 按权重从四套冻结预算反推拆分生成，非生产事务产出。 |

## 2. D161 正式生产成本逐项提取与冻结预算权威冲突（核心阻塞项）

直接从 `src/game/volume13/` 全部生产注册表提取 **628** 项真实生产 ID 成本（完整明细见 `docs/audits/volume13/final-01-r2/d161-production-cost-registry.csv` 与 `d161-production-vs-frozen-authority-diff.json`），其中 **`E072` 实际支付 = `0`**（估值 `1180`）。

### 2.1 全收集累计总成本：生产注册表总和 vs 冻结四套预算

| 资源 | 生产注册表总和 (`src/game/volume13/`) | 冻结全收集预算 (`FROZEN-01 / D121-D126`) | 差值（生产 − 冻结） |
| :--- | ---: | ---: | ---: |
| 大道精华 (`dao_origin`) | **301,950** | 272,540 | **+29,410** |
| 原初道源 (`primal_source`) | **5,142** | 4,479 | **+663** |
| 岁月结晶 (`time_crystal`) | **759** | 1,068 | **-309** |
| 因果碎片 (`karma_shard`) | **578** | 1,178 | **-600** |
| 虚无精华 (`void_essence`) | **2,888** | 2,292 | **+596** |
| 真我印记 (`true_self_mark`) | **197** | 456 | **-259** |
| 世界之心 (`world_heart`) | **79** | 75 | **+4** |
| 超脱印记 (`transcend_mark`) | **154** | 159 | **-5** |
| 铜钱 (`copper`) | **400,000** | 1,840,000 | **-1,440,000** |

主线毕业项目按生产注册表逐项求和同样超出冻结主线预算 `26,680` 大道精华（生产合计 `34,560` 或按 C1+C2+C3 计 `33,060`，差值 **+6,380 ～ +7,880**）。

### 2.2 精确匹配项 vs 存在权威冲突的 7 类生产系统

- **九资源精确一致的系统**：
  - `T01–T12` 境界突破（`realmConfig.ts`：`8490 / 572 / 90 / 120 / 250 / 32 / 8 / 20 / 65000`）
  - 六界启动（`worldRegistry.ts` D122：`7600 / 300 / 80 / 120 / 250 / 40 / 7 / 8 / 95000`；开发 25 步按 D122 为 0 重复收费）
  - 六界演化 54 行（`worldRegistry.ts` D123：`62400 / 1620 / 80 / 120 / 300 / 50 / 12 / 24 / 240000`）
  - 七权归一认证 `C_AUTH_UNIFY_CERT`（`economyService.ts`：`14 transcend_mark`）
  - 72 装备（`32540 dao_origin`，`E072 = 0`）、36 功法（`40500`）、27 技能（`15750`）、九大道（`31950`）在 **`dao_origin` 单项** 上与冻结账本一致，但服务层扣费缺失冻结账本列出的副材与铜钱。
- **存在实质性数值冲突的 7 类系统（需 GPT 裁决）**：
  1. **36 基础融合（`fusionRegistry.ts`）**：生产 `36 × (120+240+400=760) = 27,360 dao_origin`，冻结 `economic-events-ledger.csv` 为 `36 × 540 = 19,440`（**+7,920**）。
  2. **七权能 A1–A4（`authorityRegistry.ts`）**：生产 `7 × (180+300+450+650=1580) = 11,060 dao_origin`，冻结 `C_AUTH_7XA4` 为 `4,900`（**+6,160**）。
  3. **七权能 A5（`authorityRegistry.ts`）**：生产 `7 × 1200 = 8,400 dao_origin`（`transcend_mark = 21` 符合 D15），冻结 `C_DEEP_A5` 为 `6,000 dao_origin`（**+2,400**）。
  4. **三超脱领域 L1–L5（`domainRegistry.ts`）**：生产 `3 × 4700 = 14,100 dao_origin / 360 void / 12 world_heart / 27 transcend_mark`，冻结 `C_HID_DOM1 + C_DEEP_DOM23` 为 `9,000 / 90 / 6 / 12`（**+5,100 dao_origin / +6 world_heart / +15 transcend_mark**）。
  5. **10 件旧装升维 H1–H4（`frozenCombatData.ts` / `legacyAscensionService.ts`）**：`dao_origin = 22,000` 一致，但生产副材 `1480 primal / 1400 void / 40 world_heart / 40 transcend_mark` 远超冻结账本 `165 / 0 / 5 / 0`。
  6. **十三碑文 L1–L4（`steleRegistry.ts`：`7,800 dao_origin`）与四锚点 L1–L5（`worldStateConfig.ts`：`6,000 dao_origin`）**：合计 `13,800 dao_origin`，未与冻结 `C_HID_BRANCH`（`5,970`）对账闭环。
  7. **服务层铜钱与副材扣费缺口**：仅 `realmService`（`65,000`）与 `worldService`（`95,000 + 240,000`）扣除宿主铜钱（合计 `400,000`），其余系统扣除 `0` 铜钱（较冻结 `1,840,000` 差 **-1,440,000**），且装备/功法/技能服务层未扣副材。

依据 **D161**（“若逐项生产成本与冻结预算不一致，立即停止并提交差异。不得擅自修改生产成本或冻结预算以实现对账”），**D162–D164 生产直连长周期模拟已停止并暂缓**，等待 GPT 对权威归属作出裁决。

## 3. D165 R1 缺陷经济资产拒收与 D166 其余四层资产复核

- **D165（`d165-r1-economic-artifact-rejection.json`）**：R2 校验器对 R1 盘面经济产物触发 **7 项严格拒收码**（含按比例拆分预算、非权威突破成本、T06 错误权限 `Q5`、未开放世界合成世界之心日产、世界产出早于 RW01 启动支付、九资源泛化类别无奖励 ID、以及 D161 权威冲突）。
- **D166（`d166-other-layers-evidence-audit.json`）**：
  - **D154 18 份双端检查点**：`18 / 18` 全部通过 `importEncryptedSave` 真实解密与 `WDCS1.` 前缀校验。
  - **D156 官方三结局**：生产注册表 `eternal_guardian / transcend_all_worlds / eternal_longevity`（万古长生奖励 `6 transcend_mark`）与 R1 对账一致，`return_to_origin` 源码命中 `0`。但独立复核发现 R1 的 **`d156_route_b_longevity_end_wdcs1.txt`** 在 `importEncryptedSave` 时触发 **`ERR_V13_FIRST_CLEAR_LEDGER_MISMATCH`**（已如实登记为 `RISK-R2-P1-02`）。
  - **D157 双端六界经营**：Desktop & Mobile 终态 `WDCS1.` 检查点均解密通过，零注入，6 本专属功法全部落入 `claimedWorldTechniqueIds`（`usedWl1FallbackForTechnique = false`）。
  - **D158 战斗与退款**：24 条 FB01 P5 轨迹与 610 行（422 非零）可信退款记录、伪造凭证拒收核验通过。
  - **D159 性能归因**：未修改性能阈值（`thresholdsModified = false`），`B33-PERF`（10/10）与 `B34-PERF`（9/10）内部实测归因有效。

## 4. 回归与洁净工作区核验

- **生产源码零改动**：未修改 `src/game/volume13/` 下任何生产逻辑或冻结配置，仅新增审计脚本 `scripts/generate_xiii_final_01_r2_audits.ts` 与测试 `src/game/stage_xiii_final_01_r2.test.ts`。
- `stage_xiii_final_01_r2.test.ts`：**4 / 4 PASS**（本工作区与第二洁净工作区均独立运行通过）。
- `npm run test:v13-gates`：**2356 / 2356 PASS，0 FAIL**（全部既有 V13 专项测试完整保留）。

## 5. 待 GPT 裁决事项

请 GPT 就 `RISK-R2-P0-01` 与 `RISK-R2-P1-01` 作出正式数值权威裁决后，再授权恢复 D162–D164：

1. **方案 A（以冻结四套预算为唯一权威）**：授权在下一定向修复阶段将 `fusionRegistry`、`authorityRegistry`、`domainRegistry`、`frozenCombatData`（旧装升维副材）、`steleRegistry`/`worldStateConfig` 及各服务铜钱/副材扣费精确对齐至 `NUMERIC-01-R2 + FROZEN-01 + D15 + D121-D126` 冻结账本，并补修 `d156_route_b_longevity_end_wdcs1.txt` 存档首通账本一致性，随后执行 D162–D164 真实生产直连三类玩家运行。
2. **方案 B（以当前生产注册表为唯一权威）**：正式修订冻结四套预算账本（承认 `301,950 dao_origin / 400,000 copper` 等生产实值及副材口径），随后以生产注册表直连执行 D162–D164。
