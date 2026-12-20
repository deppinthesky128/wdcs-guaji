# 《武道长生录》第十三卷《超脱诸世》独立数值审计纠偏与复验报告（Stage XIII-NUMERIC-01-R2）

- **正式裁决**：`PASS_WITH_ANCHORS`（独立复验 `28/28` 项硬门槛全部通过；保留 `6` 项显式工程/数值锚点 `ENG-ANCHOR-01..06`）
- **四层闭环状态**：`fourLayerClosedLoopPassed = false`（第十三卷尚未进入生产代码实现，严禁宣称四层闭环通过）
- **V13 运行时状态**：`v13RuntimeVerified = false`（V12 入口夹具为真实运行复现 `RUNTIME_VERIFIED`；V13 机制与数值均为独立前向理论求解 `THEORETICAL_FORWARD_SOLVER_UNVERIFIED_RUNTIME`）
- **负向对照与历史错判拦截**：`11/11` 全部按预期拦截（含 1 项正控 + 6 组 WP-01 强制负控细分 9 项 + R1 历史 4 项错判回归，均非零退出且返回精确错误码）
- **双空目录确定性**：`22/22` 个生成文件 SHA-256 100% 一致（`allIdentical = true`）

---

## 一、固定 Git 基线与边界合规

| 基线项 | 固定核验值 |
|---|---|
| 仓库 | `deppinthesky128/wdcs-guaji` |
| 数值父分支 / 提交 / Tree | `audit/xiii-numeric-01-r1` / `a8caf5c0735d52e71184d785208f8d88e2f5af2f` / `6caa9e5efde4fec1fc2cf893c0ddf7208666712c` |
| 初版数值提交 | `c2b0edd6b53699a360f160659258c34ba6215872` |
| 固定生产基线 / 发布标签 | `origin/main = cdd3e45d1823ddfdbcb846e757aca241f2489aa6` / `v12.0.0`（annotated tag `e340f8e2097d898470e8844b4094389ae9986c31` 指向该提交） |
| R2 独立分支 / 工作区 | `audit/xiii-numeric-01-r2` / `R:/wdcs/xiii-numeric-01-r2` |
| 变更范围约束 | 仅新增 `docs/reports/XIII-NUMERIC-01-R2-REPORT.md` 与 `docs/audits/volume13/numeric-01-r2/`；零修改 `src/`、`main`、历史测试/存档/旧报告/`numeric-01/`/`numeric-01-r1/` |

### 证据分层声明（严格区分四类来源）

| 证据层级 | 适用范围 | 本轮状态 |
|---|---|---|
| **L1 生产运行时实测（`RUNTIME_VERIFIED`）** | V12 `buildDPanelState('D3'/'D5')` 夹具采样、C06 `r1_wp02_natural_routes.ts` 临时副本双路线全流程重放（10,879 事件）、`REALMS.length === 30`、19 槽位、`0.35s` 攻速上限、`86400s` 离线上限、10 件 V12 升华白名单真实品名 | 已在 R2 独立重跑验证（均标注 `TEST_FIXTURE_NOT_PLAYER_SAVE`） |
| **L2 生产静态源码核验** | `src/game/types.ts:18`、`combatSystem.ts:1391`、`offlineSystem.ts:132`、`volume12WorldData.ts`、`volume12Content06FrozenData.ts` | 只读核验完成 |
| **L3 V13 理论前向求解（`THEORETICAL_FORWARD_SOLVER_UNVERIFIED_RUNTIME`）** | T00–T12 成长、唯一事件账本、61 Boss / 2,562 矩阵、FB01 5 阶段共用求解器、P4→P5 S01–S10、72 装备与 6 戒上限、6 世界回本与 72h 结算 | 独立生成器产出 + 独立校验器从原始表全量重算通过 |
| **L4 未执行（`UNEXECUTED`）** | V13 生产代码实装、V13 真实游戏引擎战斗/存档闭环测试、UI 验收 | 禁止在本阶段执行，留待 GPT 裁决后进入实现阶段 |

---

## 二、WP-01｜生成与校验分离、负向对照与 R1 历史四错判复现

R2 彻底拆分三个独立脚本：
1. `docs/audits/volume13/numeric-01-r2/scripts/generate_r2_audit.ts`（纯生成，支持 `--out-dir`，不预填 `verdict` 或硬编码风险清零）
2. `docs/audits/volume13/numeric-01-r2/scripts/validate_r2_audit.ts`（独立校验，从原始 JSON/CSV 重算全部 28 项不变量，任一硬错误即 `exit(1)` 并输出精确错误码）
3. `docs/audits/volume13/numeric-01-r2/scripts/run_negative_controls_r2.ts`（纯净临时目录双跑确定性哈希 + 正向对照 + 10 项负向对照）

| 对照编号 | 类型 / R1 错判映射 | 注入篡改 | 退出码 | 预期错误码 | 实际拦截 |
|---|---|---|---|---|---|
| `PC-01` | POSITIVE_CONTROL | 纯净基线(detA)独立复验应返回0且PASS_WITH_ANCHORS | `0` | `NONE` | 通过（`NONE`） |
| `NC-01_T05_SUPPLY_65_TO_45` | NEGATIVE_CONTROL | WP-01负控1：T05虚无精粹供给65改为45，正常支付变负余额 | `1` | `ERR_T05_NORMAL_INSUFFICIENT_VOID` | 通过（`ERR_T05_NORMAL_INSUFFICIENT_VOID`） |
| `NC-02A_DAO_FRUIT_PRE_5_TO_4` | NEGATIVE_CONTROL / R1-BUG-01 | WP-01负控2a / R1历史错判#1：DF_S12_PRE道果供给5改为4导致T12前仅284<285 | `1` | `ERR_DAO_FRUIT_PRE_T12_SHORTFALL` | 通过（`ERR_DAO_FRUIT_PRE_T12_SHORTFALL, ERR_DAO_FRUIT_TOTAL_OR_SUM_MISMATCH`） |
| `NC-02B_DAO_FRUIT_FAKE_299` | NEGATIVE_CONTROL / R1-BUG-01 | WP-01负控2b：篡改DF_S12_POST累计道果为299制造伪总计 | `1` | `ERR_DAO_FRUIT_TOTAL_OR_SUM_MISMATCH` | 通过（`ERR_DAO_FRUIT_TOTAL_OR_SUM_MISMATCH`） |
| `NC-03A_P5_S01_DROP_7TH_WINDOW` | NEGATIVE_CONTROL | WP-01负控3a：P5 S01丢弃第7个破除窗口(仅6窗) | `1` | `ERR_P5_WINDOW_COUNT_BELOW_7` | 通过（`ERR_P5_WINDOW_COUNT_BELOW_7, ERR_P5_DUPLICATE_AUTHORITY`） |
| `NC-03B_P5_S01_DUP_AUTHORITY_7_WINDOWS` | NEGATIVE_CONTROL | WP-01负控3b：P5 S01第7窗改为重复AUTH-01(总窗7但去重权能仅6) | `1` | `ERR_P5_DUPLICATE_AUTHORITY` | 通过（`ERR_P5_DUPLICATE_AUTHORITY`） |
| `NC-04_RING_FAKE_3RD_SPECIAL_AFFIX` | NEGATIVE_CONTROL | WP-01负控4：6戒位篡改为生效3条特殊词条(突破<=2上限) | `1` | `ERR_RING_SPECIAL_AFFIX_CAP_EXCEEDED` | 通过（`ERR_RING_SPECIAL_AFFIX_CAP_EXCEEDED`） |
| `NC-05_G5_UNAUTHORIZED_FB01_ENTRY` | NEGATIVE_CONTROL / R1-BUG-02 | WP-01负控5 / R1历史错判#2：越权G5进入FB01并产生非零战斗结算 | `1` | `ERR_UNAUTHORIZED_BOSS_ENTRY_OR_SETTLEMENT` | 通过（`ERR_UNAUTHORIZED_BOSS_ENTRY_OR_SETTLEMENT, ERR_FB01_SOLVER_SPLIT_MISMATCH`） |
| `NC-06A_FULL_COLLECTION_PLUS_1` | NEGATIVE_CONTROL / R1-BUG-04 | WP-01负控6a / R1历史错判#4：全收藏实付总计+1制造跨表不一致 | `1` | `ERR_FULL_COLLECTION_MISMATCH` | 通过（`ERR_FULL_COLLECTION_MISMATCH`） |
| `NC-06B_DUPLICATE_COST_TX_ID` | NEGATIVE_CONTROL / R1-BUG-04 | WP-01负控6b：主支出表注入重复tx_id(C_BT_T01) | `1` | `ERR_DUPLICATE_COST_TX_ID` | 通过（`ERR_DUPLICATE_COST_TX_ID, ERR_GRADUATION_LEDGER_MISMATCH, ERR_FULL_COLLECTION_MISMATCH, ERR_PREFIX_LEDGER_MISMATCH`） |
| `NC-07_R1_BUG3_FB01_SOLVER_SPLIT` | NEGATIVE_CONTROL / R1-BUG-03 | R1历史错判#3复现：篡改FB01专表P5耗时导致专表与矩阵求解器分裂 | `1` | `ERR_FB01_SOLVER_SPLIT_MISMATCH` | 通过（`ERR_FB01_SOLVER_SPLIT_MISMATCH`） |

---

## 三、WP-02｜V12 实测入口夹具、倍乘拆解与追击/CDR 对比

### 3.1 V12 实测夹具（`TEST_FIXTURE_NOT_PLAYER_SAVE`）
- **D3（`shatter_origin + P10`）**：起点 `atk = 5.6556e+28`、`attackSpeed = 3.2`（初始含古地府 `ring2 +12`）；C06 路线 A 重放 `5,426` 事件（`negStock = false`），终点 `atk = 1.8241e+30`、`endAttackSpeed = 2.61`。
- **D5（`no_crown_no_netherworld + P10`）**：起点 `atk = 5.5431e+28`、`attackSpeed = 3.2`（初始无 `ring2 +12` 仅 `ring1 +0`，精确解释起点攻击低 `-2.03%`）；C06 路线 B 重放 `5,453` 事件（`negStock = false`），终点 `atk = 1.8024e+30`、`endAttackSpeed = 3.03`。

### 3.2 T00–T12 倍乘拆解（消除 200x 与 500x 口径冲突）
- **面板总倍率**：`G6 / G1 = 8993.1072x`（境界主轴 `T12 = 500x` × 非境界常驻 `17.986214x` = `8993.107x`；非境界常驻由大道 `2.2x` × 19 槽装备 `3.85x` × 功法 `1.92x` × 权能底座 `1.106x` 构成）。
- **局内乘区单列不混入面板**：技能追击/CDR `1.88x`、融合与破则增伤 `1.36x`、暴击期望 `2.054x`。

### 3.3 追击 / CDR 开关对比（无 `/1.10` 失真，覆盖 2.61 / 3.03 / 3.2）

| 面板攻速 | 生产实际间隔（下限 0.35s） | 触顶 0.35s | OFF DPS | ON DPS | 实测 DPS 增益 | 追击递归 / 单击越界 |
|---|---|---|---|---|---|---|
| 2.61 | 0.383142s | false | 2.9421e+29 | 3.3668e+29 | +14.434% | 0 / 0 |
| 3.03 | 0.35s | true | 3.1578e+29 | 3.6163e+29 | +14.52% | 0 / 0 |
| 3.2 | 0.35s | true | 3.1578e+29 | 3.6163e+29 | +14.52% | 0 / 0 |

---

## 四、WP-03｜唯一支出事件表、R1 账本冲突闭环与 T05/T12 路径

### 4.1 四档毕业/全收藏同源实付汇总（100% 由 `economic-events-ledger-r2.csv` 聚合）

| 档位 | 道源 | 原初道源 | 岁月结晶 | 因果碎片 | 虚无精粹 | 真我印记 | 诸世之心 | 超脱印记 | 铜钱费用 | E072 口径 |
|---|---|---|---|---|---|---|---|---|---|---|
| `normal_graduation` | 26680 | 738 | 208 | 238 | 420 | 63 | 12 | 34 | 185000 | 不含E072 |
| `hidden_ending` | 38450 | 866 | 268 | 298 | 510 | 87 | 16 | 42 | 285000 | 不含E072 |
| `deep_graduation` | 76780 | 1486 | 398 | 428 | 890 | 166 | 39 | 90 | 637000 | 不含E072 |
| `full_collection_actual_paid` | 272540 | 4479 | 1068 | 1178 | 2292 | 456 | 75 | 152 | 1840000 | E072首胜实付0(估值+1180) |

### 4.2 R1 跨表冲突逐项销号（`cost-reconciliation-diff-r2.csv`）

| 冲突项 | R1 冲突值 | R2 唯一权威值 | R1 根因 | R2 处置 |
|---|---|---|---|---|
| 普通毕业-原初道源 | 成长门槛630 / 汇总690 / 前缀728 | **738** | R1三张表各自手填常量未同源聚合 | R2统一由economic-events-ledger-r2.csv聚合=738(突破572+构筑166) |
| 普通毕业-岁月结晶 | 汇总140 / 前缀205 | **208** | R1汇总遗漏功法技能与装备同期消耗 | R2同源聚合=208(突破90+构筑118) |
| 普通毕业-因果碎片 | 汇总180 / 前缀272 | **238** | R1汇总与前缀使用两套手工分布 | R2同源聚合=238(突破120+构筑118) |
| 普通毕业-虚无精粹 | 汇总310 / 前缀415 | **420** | R1前缀按阶段多算了同期消耗 | R2同源聚合=420(突破250+构筑170) |
| 普通毕业-真我印记 | 汇总52 / 前缀57 | **63** | R1两表手工值相差5 | R2同源聚合=63(突破32+构筑31) |
| 普通毕业-超脱印记 | 汇总24 / 前缀26 / A1-A4占14 | **34** | R1漏算七权A1-A4的14份超脱印记与突破20份合计34份的关系 | R2按20突破+14权能A1-A4=34精确聚合，并标明纯确定性25份缺9份、需XIII-25~30重复任务补>=5次(每次2份) |
| 全收藏-原初道源 | 毕业汇总4280 / 明细4515(差235) | **4479** | R1两表未同源求和导致相差235 | R2由唯一事件表聚合=4479 |
| 全收藏-5600配平差额 | R1强行补5600凑184950 | **0** | R1为了硬凑184950填入无具体项目的5600校准项 | R2全部退回，按真实去重项目实付聚合=272540(E072实付0/估值1180) |

### 4.3 T05 六路径、T12 诸世之心/超脱印记与道果台账
- **T05 虚无精粹 6 路径**：正常路径 `65 - 50 - 10 = +5`；提前花 10 需补 1 次重复清理（`+5` 刚好 `0`）或 2 次恢复 `+5`；清零欠 50 需 10 次、欠 60 需 12 次；未解锁重复来源且库存 45 明确阻断（`end = -15, blocked = true`）；重复触发 CB04 首胜幂等拦截（`delta = 0`）。
- **道果严格顺序台账**：T12 突破前（`post_t12 = false`，`Q1..Q10`）累计精确 `285`（满足 `min_req = 285`）；`DF_S12_POST`（`+15`，`Q11` 突破后授予）后总计精确 `300`，彻底杜绝将 `Q11` 提前计入 T12 门槛。
- **T12 诸世之心与超脱印记**：诸世之心 T12 前确定性 `16` 枚（`8` 突破 + `4` 件 E4 + `4` 余量）；**超脱印记关键发现（`ENG-ANCHOR-02`）**：T12 突破 `20` + 七权 A1–A4 `14` = `34` 份，纯确定性仅 `25` 份（缺口 `-9` 份），需通过 `XIII-25~30` 重复任务补 `>= 5` 次（每次 2 份；补 6 次达 `37` 份，余 `+3`）。
- **四原型推进（含 720h 经验门与 T12 前无免费世界产出）**：高效原型第 `26` 天合法达 T12、第 `110` 天全收藏；标准原型第 `40` 天达 T12、第 `160` 天全收藏；休闲原型第 `65` 天达 T12。

---

## 五、WP-04｜61 Boss 权限与 2,562 矩阵、FB01 共用求解器、P4→P5 时钟与生死大道边界

- **61 Boss 权限与 2,562 唯一键**：`61 × 7 × 6 = 2,562` 唯一 `(boss_id, player_tier, build_id)` 键全覆盖；修复 `CB01/CB02/CB04/CB06/CB07` 越权泄露，`RB24` 严格要求 `T12 + Q12`，`FB01` 严格要求 `T12 + Q11`；越权 `G5` 对 `FB01` 全部返回 `legal_access = false`、`PERMISSION_BLOCKED` 且 `0` 耗时/`0` 消耗/`0` 掉落。
- **非循环前向求解与扰动验证**：全部 61 个 Boss 施加 `+15% HP` 扰动后 TTK 均严格递增（`61/61` 正增量），排除代数反推循环自洽。
- **FB01 专表与矩阵 100% 共用同一求解器**：彻底移除 R1 专表 `0.42` 临时系数（解释 R1 报告 `332.9s` / 专表 `401.2s` / 矩阵 `231.95s` 三方分裂）。R2 共用求解器下：
  - **G6（6 流派）**：`534.5s / 547.5s / 550s / 566.5s / 585s / 615.5s`，中位 **`558.25s`**（全部 `THEORETICAL_PASS`）。
  - **G7（6 流派）**：`202s / 205s / 205s / 208s / 211.5s / 217.5s`，中位 **`206.5s`**（低于 `240s` 下限，如实记为 `ENG-ANCHOR-03` / `LEGAL_THEORETICAL_PASS_FAST_DEVIATION`，绝不粉饰为完美达标）。
- **P4→P5 共享时钟 S01–S10**：`S01..S09` 全部在 `145s` 内破除 7 个不同权能（`distinct = 7, failed = 0`）；`S05` 以 `AUTH-06 寂灭` 起手（最低势 `35`）；`S07` 真实暂停 `8` tick 对比；`S08` 序列化→反序列化→读档重置锁拦截（`reloadBlocked = true`）；`S10` 关闭进 P5 保底补势后仅破 `4` 权能、失败 `3` 窗，证明保底机制承重必要。
- **死之大道 `<= 0.25` 边界与生之大道**：`25.01%` 不触发（`1.00x`）、`25.00%` 触发（`1.25x`）、`24.99%` 触发（`1.25x`），全段稳定 `30%` 减疗且不叠额外规则易伤；生之大道按级 `ceil(x/5)` 真我印记可达性 `D1..D10` 全核验。

---

## 六、WP-05｜72 件装备、六戒上限、10 件真实升华品名与世界重构

- **72 件新装备目录（`E001..E072`）**：修复 R1 戒指编号冲突，锁定 6 枚 V13 戒指为 `E011 / E028 / E029 / E046 / E047 / E061 / E062 / E069`；10 件 V12 历史升华白名单全部替换为生产源码真实品名（`V12-T2·净世束心带`、`V12-T2·幽冥归流戒`、`V12-T3·震源裂岳腕`、`V12-T3·源初共鸣珏`、`V12-T3·踏雾断界靴`、`过去道冠`、`现在道衣`、`未来道靴`、`万道归源戒`、`三世同源坠`）。
- **六戒 `<= 2` 条特殊词条上限与权益防双享**：合法混合配装与合成极限压力测试（`6xE5`，显式标注 `isSyntheticStress = true`）均严格限制 `activeSpecialAffixes <= 2`；旧件升华迁移 `legacyMigrationReplayGuard.duplicateRejected = true`。
- **6 世界回本三口径与 72h 独立结算**：

| 世界 | 首建等效道源 | 总投入等效道源 | WL1/WL10 日产 | 毛回本(WL1/WL10) | 相对固定150净回本 | 相对挤占槽位净回本 | 定位备注 |
|---|---|---|---|---|---|---|---|
| `RW01` 末法残界 | 1200 | 19700 | 180 / 360 | 6.7d / 54.7d | 40 | 60 | 基础本源稳态产区 |
| `RW02` 永夜诸天 | 2200 | 20700 | 150 / 300 | 14.7d / 69d | NO_NET_GAIN_VS_150 | SPECIALTY_DEMAND_SWITCH | 虚无精粹专项按需切换位 |
| `RW03` 百世轮回界 | 3000 | 21500 | 160 / 320 | 18.8d / 67.2d | 300 | SPECIALTY_DEMAND_SWITCH | 岁月/因果专项；相对150净增+10，但相对被挤占的RW01(180)净差-20，属按需切换位 |
| `RW04` 万灵寂灭界 | 3850 | 22350 | 220 / 440 | 17.5d / 50.8d | 55 | 96.3 | 真我印记+本源双产区 |
| `RW05` 无道遗世 | 4550 | 23050 | 240 / 480 | 19d / 48d | 50.6 | 75.8 | 原初道源核心产区 |
| `RW06` 原初新界 | 9600 | 28100 | 450 / 900 | 21.3d / 31.2d | 32 | 35.6 | 诸世之心+超脱印记终局核心 |

- **离线时间轴与精度边界**：`0/24/48/72/96h` 独立结算在 `96h` 严格截断至 `72h`（主挂机同步截断 `24h`），重复领取与时钟回拨 `-12h` 均被阻断；精度与越界测试 `8/8` 全通过（拦截 `NaN`/`Infinity`/负数/小数/`>MAX_SAFE_INTEGER`，放行合法 `>1M` 整数与 `1e34` 有限战斗值，禁用位运算截断）。

---

## 七、保留风险与工程锚点（`ENG-ANCHOR-01..06`）

| 锚点编号 | 严重度 | 类别 | 说明 | 当前状态 |
|---|---|---|---|---|
| `ENG-ANCHOR-01` | `P1_ENGINEERING_ANCHOR` | 运行时未实装 | 第十三卷全部系统、数值、Boss、装备、世界重构目前处于理论前向审计态，尚未进入生产源码实现与四层闭环验证。 | `OPEN_FOR_IMPL` |
| `ENG-ANCHOR-02` | `P1_NUMERIC_DESIGN` | T12前超脱印记缺口 | T12前超脱印记确定性供给25份，而突破(20)+七权A1-A4(14)共需34份，存在-9份确定性缺口，需通过XIII-25~30重复任务补>=5次(每次2份)方可无阻通关。 | `OPEN_FOR_GPT_CONFIRM` |
| `ENG-ANCHOR-03` | `P2_BALANCE_DEVIATION` | FB01 G7偏快偏差 | 共用前向求解器下FB01在G6中位558.25s(534.5~615.5s)，在G7中位206.5s(202.0~217.5s，低于240s设计下限)，已如实标注LEGAL_THEORETICAL_PASS_FAST_DEVIATION。 | `OPEN_FOR_TUNING` |
| `ENG-ANCHOR-04` | `P1_ENGINEERING_ANCHOR` | P4->P5共享时钟与读档防绕过 | P5七权能破除依赖进P5保底补势与读档重置锁(S10关闭保底即失败3窗)，实装时必须将共享时钟、补势与读档锁纳入生产状态机与单元测试。 | `OPEN_FOR_IMPL` |
| `ENG-ANCHOR-05` | `P1_ENGINEERING_ANCHOR` | 六戒2条特殊词条上限与旧件升华迁移 | 6戒位特殊词条生效上限<=2条及10件V12历史升华白名单(限5件生效、权益令牌防双享)需在生产装备计算层强制约束。 | `OPEN_FOR_IMPL` |
| `ENG-ANCHOR-06` | `P2_ECONOMY_DESIGN` | RW02/RW03按需切换定位与72h离线结算 | RW02(150/日)相对固定150基准无净增、RW03(160/日)相对被挤占RW01(180/日)净差-20，仅作专项材料按需切换位；世界独立72h上限不得与主挂机24h上限混淆。 | `OPEN_FOR_IMPL` |

---

## 八、复现命令与产物清单

```powershell
# 1. 重新生成全部 R2 原始审计资产
npx tsx docs/audits/volume13/numeric-01-r2/scripts/generate_r2_audit.ts

# 2. 运行独立校验器（从原始表全量重算并产出裁决与风险台账）
npx tsx docs/audits/volume13/numeric-01-r2/scripts/validate_r2_audit.ts

# 3. 运行双空目录确定性校验 + 正控 + 10 项负控（含 R1 历史四错判复现）
npx tsx docs/audits/volume13/numeric-01-r2/scripts/run_negative_controls_r2.ts
```

- 产物目录：`docs/audits/volume13/numeric-01-r2/`（含 3 个脚本 + 22 个生成资产 + `validation-verdict-r2.json` + `numeric-risk-register-r2.json` + `negative-controls-results-r2.json` + `determinism-proof-r2.json` + `v12-entry-snapshots-live.json`）
- **下一步停驻**：本阶段在 `audit/xiii-numeric-01-r2` 推送后立即停止，等待 GPT 总策划对 `PASS_WITH_ANCHORS` 及 `ENG-ANCHOR-01..06` 的最终裁决，绝不擅自启动生产源码实现或修改 `main`。
