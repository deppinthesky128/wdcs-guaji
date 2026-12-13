# Stage XII-BATCH4-D-E｜V12终端UI与玩家操作闭环 实施报告

## 1. 基线与 Git 状态摘要

| 项目 | 值 / 状态 |
|---|---|
| 目标分支 | `test/xii-batch4-d-e` |
| 独立工作区 | `/home/antigravity/wdcs-guaji-d-e`（主工作区未改动） |
| 实际父提交 SHA（FIX-07 HEAD） | `d3df2876a499405c04365ffc573fdf95db66db37` |
| FIX-07 源码提交 | `c2ab3d6873f1785b4d49d213c1ff3b3ebe8324c0` |
| FIX-06 基线提交 | `a3cb65bb3e0ab0802e48a66fbe7859dfa013c7d9` |
| 本阶段源码与测试提交 SHA | `2e3edbf53698918b48d72871e4bda3ac6649b43b` |
| 本阶段最终 HEAD SHA（含本报告） | 将在下一报告提交生成并推送至 `origin/test/xii-batch4-d-e`（详见推送记录） |
| `main` / `origin/main` 基线 | `c795116671eca35e4986c8c38813f89dac7d8079`（完全保持不变） |
| 是否创建 PR | **否** |
| 是否修改/覆盖历史报告或 CSV | **否** |

---

## 2. 变更文件及用途

| 文件 | 变更类型 | 用途说明 |
|---|---|---|
| `src/game/types.ts` | 修改 | 新增 `V12GatherLedgerState` 接口并在 `Volume12State` 增加可选字段 `v12GatherLedger` |
| `src/game/systems/volume12System.ts` | 修改 | 新增 `createDefaultV12GatherLedgerState`、`sanitizeV12GatherLedger` 并接入默认创建与 `cloneVolume12State`；新增 5 个严格复用 D-A..D-D 权威规则的只读视图构建器（`getV12DaoTraceLedgerOverview`、`getV12KeyGearOverview`、`getV12CorruptionBreakdownOverview`、`getV12GatheringLedgerOverview`、`getV12EndgameOverview`） |
| `src/game/systems/engine.ts` | 修改 | 在线正式 V12 采集 `isOfficialV12GatheringAction(action)` 正常结算后累计 `v12GatherLedger`（主产物/副产/稀有产出）；未修改 FIX-07 可信墙钟与预算防伪造逻辑 |
| `src/game/systems/offlineSystem.ts` | 修改 | 离线正式 V12 采集批量结算后同步累计 `v12GatherLedger`，保持在线/离线共享 20% 副产余数账本 |
| `src/components/RingReplaceModal.tsx` | 新增 | 戒指替换安全确认弹窗：展示 `ring2 → ring5 → ring6 → ring1 → ring3 → ring4` 优先级、已解锁戒孔属性、`受保护关键戒指` 标识、强制确认勾选框（`ring-protected-confirm-checkbox`），取消零状态修改 |
| `src/components/EquipmentInventoryView.tsx` | 修改 | 扩展 `onEquip(uid, options?)`，接入 `resolveEquipmentTargetSlot` 检查，在 6 戒孔满载且受保护戒指占槽时弹出 `RingReplaceModal` 并展示受保护角标 |
| `src/components/Volume12View.tsx` | 修改 | 整合扩展为统一 V12 终端面板（`D-E-A`~`D-E-F` 六大区块与锚点跳转），保留既定 `h1` 标题及 `Stage XII-BATCH3/4` 全部历史契约与 `data-testid` |
| `src/components/CombatView.tsx` | 修改 | 在 V12 地图驻留且已开启第十二卷时渲染 `combat-v12-corruption-strip`（侵蚀度、85% 抗蚀、环境乘区、`η_mech` 与「前往高原终端净蚀」快捷入口） |
| `src/components/WorldMapView.tsx` | 修改 | 在第十二卷高原图谱分组头部增加 `worldmap-open-v12-terminal`（「高原终端」）入口 |
| `src/components/ExplorationView.tsx` | 修改 | 在 `vol12` 探索页签头部增加 `exploration-open-v12-terminal`（「前往诡异高原终端」）入口 |
| `src/components/RightSidebar.tsx` | 修改 | 驻留 V12 地图时渲染 `right-sidebar-v12-status` 实时显示 V12 侵蚀/道痕并与「高原终端」跳转对齐 |
| `src/App.tsx` | 修改 | 对接 `handleEquip(uid, options)`、`Volume12View` 印刻/炼制/穿戴/卸下/采集/缺料指引回调、`CombatView`/`WorldMapView`/`ExplorationView` 的 V12 终端跳转，以及真结局 `shatter_origin` 不可逆确认弹窗（`v12-ending-confirm-modal`） |
| `src/game/stage_xii_batch4_d_e.test.ts` | 新增 | Stage XII-BATCH4-D-E 专项测试（6 大子测：D-E-A~D-E-F UI 渲染与真实操作闭环、受保护戒指确认/取消、在线+离线采集余数、XII-24 战斗与终局锁、旧存档兼容与加密往返） |

---

## 3. 各工作包实现情况（D-E-A 至 D-E-G）

### D-E-A：V12 终端面板
- 在现有 [Volume12View.tsx](file:///home/antigravity/wdcs-guaji-d-e/src/components/Volume12View.tsx) 顶部整合 `v12-terminal-overview` 九宫格总览（无重复平行入口），全部直读生产状态与只读构建器：
  1. 当前 R29 内部阶段与面板倍率（`M_panel` / `M_realm` / `M_gear`）。
  2. 当前十二卷地图与章节进度（28 图解锁计数、三通道合流状态）。
  3. 当前道痕及 150 上限（已实证来源数 / 72）。
  4. 溢出材料库存（`mat_v12_dao_trace_residue` 余痕精魄数量及溢出记录数）。
  5. 三槽印刻共鸣状态（已装配数量及各槽实时状态）。
  6. V12 五件关键装备穿戴与戒孔解锁概览（`M_gear <= 12.5`）。
  7. 当前抗蚀能力（85% 上限）与实时环境乘区（0.55× 下限）。
  8. 当前研究三轨、祭坛 11 项前置达标数、十祖压制数及结局状态。
  9. 关键权限阶位（P0–P10）及不可操作原因。
- 在 [WorldMapView.tsx](file:///home/antigravity/wdcs-guaji-d-e/src/components/WorldMapView.tsx)、[ExplorationView.tsx](file:///home/antigravity/wdcs-guaji-d-e/src/components/ExplorationView.tsx)、[CombatView.tsx](file:///home/antigravity/wdcs-guaji-d-e/src/components/CombatView.tsx) 与 [RightSidebar.tsx](file:///home/antigravity/wdcs-guaji-d-e/src/components/RightSidebar.tsx) 均接入快捷返回终端入口。

### D-E-B：道痕与印刻操作
- `v12-dao-sources-ledger` 完整展示 72 条正式道痕来源（支持全部/未收录/已收录/溢出记录筛选）与 150 上限溢出转换状态。
- `v12-resonance-panel` 直接复用 `getV12ResonanceOverview`、`equipV12ResonanceInscription`、`unequipV12ResonanceInscription`：
  - 展示 3 槽（`行道巡域槽` / `澄源抗蚀槽` / `破源祭道槽`）与 9 枚注册印刻；
  - 未解锁槽位/印刻精确展示缺失条件；明确标示装备/切换道痕消耗为 `0`；
  - 展示当前占用与效果摘要；禁止切换（战斗中、限时探索中、XII-24 战斗中、终局只读锁等）时在 `v12-resonance-switch-status` 明示原因并原生禁用按钮；
  - 非法/损坏印刻数据经 `sanitizeV12ResonanceState` 安全回退为 `null`，不自动装配未知印刻。

### D-E-C：装备与戒指替换交互
- `v12-key-gear-panel` 展示 D-C 注册的五件关键装备（绝无第六件披风），含：属性机制说明、与当前槽位穿戴装备的数值差异对比、正式配方与材料/炼器等级/V12 权能前置、缺料直达来源按钮、炼制进度条、穿戴/卸下操作。
- 复用 D-C `resolveEquipmentTargetSlot` 与 `V12_RING_AUTO_EQUIP_PRIORITY`（`ring2 → ring5 → ring6 → ring1 → ring3 → ring4`），绝不自动覆盖受保护戒指（`eq_v11_beginningless_ring`、`eq_mod_bone_seal_ring`、`eq_mod_bone_ruler_ring`）。
- 当无安全空槽时，在 [EquipmentInventoryView.tsx](file:///home/antigravity/wdcs-guaji-d-e/src/components/EquipmentInventoryView.tsx) 与 [Volume12View.tsx](file:///home/antigravity/wdcs-guaji-d-e/src/components/Volume12View.tsx) 均触发 [RingReplaceModal.tsx](file:///home/antigravity/wdcs-guaji-d-e/src/components/RingReplaceModal.tsx)：必须显式勾选确认风险才调用 `equipInventoryItem(state, uid, { targetSlot, allowProtectedOverride: true })`，取消则完全保持原装备不变。

### D-E-D：抗蚀与探索状态展示
- `v12-corruption-env-panel` 保留既有 `v12-resistance-breakdown` 结构（境界被动 + 功法先贤主动 → 合并总抗蚀，85% 上限），并将构成拆解为玩家可清晰理解的四层：
  1. 永久能力贡献（R29 阶段与功法/先贤/研究）；
  2. 统一环境折减乘区（基础环境 × L1 抑蚀阵 × 镇渊滤雾印 × 净世束心带 × 幽冥归流戒，封底 `0.55×` 并支持 28 图环境预览，在线离线一致）；
  3. 装备与印刻机制效果 + 探索计时加速进度（清晰标注上限 `+25% / 1.25×`）；
  4. 一次性消耗品净蚀丹药状态（仅限在线主动使用，离线绝不自动消耗）及当前环境额外高压侵蚀横幅提示。

### D-E-E：采集副产与材料账本
- `v12-gathering-ledger-panel` 以只读形式展示 V12 累计采集次数、`20%` 确定性副产余数 5 格进度条（`0..4 / 5`）、主产物/已获取副产物/稀有产物账本、`余痕精魄` 数量、主要材料用途与关联配方；并提供 7 项合法官方采集动作触发（经由生产 `startGatheringActivity` 与 FIX-07 可信墙钟路径执行）。无任何 UI 篡改计数/余数/凭证接口。

### D-E-F：战斗与终局状态面板
- `v12-endgame-panel` 展示当前首领战斗与机制阶段（含 `η_mech` 攻势/承伤倍率、阶段护盾、镇祖印 15% 削弱激活态）、安澜两阶段与护法状态、六大先贤实证印记、十祖压制/复生/彻底寂灭列表、古地府归流与高原核心状态。
- 对未满足 XII-24 或真结局前置展示具体 `unmetReasons` 缺失项。
- 坏结局锁定态（`corruption_ending` / `fall_ominous`）下全局切换为只读展示并禁用写入控件；真结局 `shatter_origin` 通过 [App.tsx](file:///home/antigravity/wdcs-guaji-d-e/src/App.tsx) `v12-ending-confirm-modal` 要求明确不可逆二次确认，且保留 `REALMS.length === 30`、不替代石昊最终战及正史终局封印。

### D-E-G：玩家操作体验整合
- 在不引入外部 UI 框架的前提下沿用既有暗金/玄墨风格与响应栅格（`grid-cols-1 md:grid-cols-2 lg:grid-cols-3/4`），覆盖桌面与小屏布局。
- 统一保留既有测试选择器与无障碍提示：权限不足时显示需要达到的 P-阶位、缺料时直接高亮数量并提供来源跳转、终局锁定时呈现 `v12-global-readonly-banner` 并原生禁用操作按钮。

---

## 4. 玩家操作流程与五大体验闭环说明

1. **道痕循环**：进入第十二卷并推进探索/节点/Boss 战斗获取 72 条官方来源道痕 → 到达 150 上限后自动溢出为 `余痕精魄` → 在终端「道痕印刻共鸣」区确认 0 道痕消耗与前置条件后装配至三槽，或遇到战斗/定时探索禁止切换提示时安全回退。
2. **装备循环**：采集或探索取得 L1/L2/主产材料 → 在「V12 五件关键神兵打造与替换」查看与当前槽位数值差、配方与权能门槛 → 满足条件后点击炼制 → 完成后点击穿戴（若 6 戒孔被受保护戒指占满，经 `RingReplaceModal` 显式勾选确认替换，取消则零改动）。
3. **抗蚀循环**：通过「独立不祥侵蚀与抗蚀拆解」查看当前地图基础压力、四层来源占比及 `0.55×` 环境乘区 → 按需装配 `镇渊滤雾印` / `清源回甘印` 或穿戴 `净世束心带` / `幽冥归流戒` → 判断是否在线主动服用 `清源稳神丹` / `净世莲心露`（离线永不自动服药）→ 在 `CombatView` 与 `RightSidebar` 实时观察侵蚀变化。
4. **采集循环**：解锁合法 V12 地图与权能后，在终端采集列表或地图常规入口发起正式采集 → 通过 FIX-07 可信在线/离线路径获得主产物 → 在「采集副产与材料账本」实时观察 `0..4 / 5` 余数格推进 → 满 5 次稳定获得合法副产用于后续炼制。
5. **终局准备循环**：在终端总览与「十祖与 XII-24 终极破源控制」追踪三轨研究、六大先贤印记、古地府归流与十祖压制状态 → 逐项补齐 C01–C11 具体缺失前置 → 满足条件后主动前往 `XII-24 原初终极祭坛` 开启决战，击破源节点并在 35s/20s 窗口完成最后一击 → 经不可逆二次确认弹窗结算真结局「永久破源（重创本源）」。

---

## 5. 验证与测试结果

| 验证项 | 命令 | 结果 | 说明 |
|---|---|---|---|
| TypeScript 编译检查 | `npm run lint` | **通过（exit 0）** | 0 errors |
| 生产构建 | `npm run build` | **通过（exit 0）** | `vite v8.4.2` 构建 1802 modules 成功（3.44s） |
| D-E 专项测试 | `node --import tsx --test src/game/stage_xii_batch4_d_e.test.ts` | **6 / 6 通过（exit 0）** | 覆盖 D-E-A~D-E-F、受保护戒确认/取消、在线+离线 20% 余数、XII-24 决战与不可逆/坏结局只读锁、旧档/WDCS1 往返 |
| 十二卷 + XI.17 + 装备数值回归 | `node --import tsx --test src/game/stage_xii_*.test.ts src/game/stage_xi17_*.test.ts src/game/equipmentNumericalFix.test.ts` | **437 / 437 通过（0 fail，exit 0）** | 含 Batch4-A/B/C/D/FIX-07 全部回归及 `stage_xii_map_01` UI 契约验证 |
| 存档安全专项 | `npm run test:save-safety` | **17 / 17 通过（exit 0）** | 含单档与六槽隔离安全验证 |
| 历史 CSV 基线只读验证 | `npm run test:historical-baselines` | **1 / 1 通过（exit 0）** | Stage 18.3 45 份 CSV 完整无修改 |
| 全量测试与基线对照 | `npm test` | **405 项：378 通过、27 既有历史失败** | 对照 `XII-B4-D-D-FIX07-PERF-BASELINE`（405 项：375 通过、30 失败 = 27 历史 + 3 性能波动）：本阶段零新增回归，且 3 项 Stage 18.3 性能波动测试本次全部通过 |

### 全量测试 27 项既有历史失败清单（与 FIX-07 基线既有失败一致）
- `Ascension Gear Chain 4`（1 项）
- `Stage 18.1 Test 7`、`Stage 18.2 Tests 9–11`、`Stage 18.3-A P1 Test 4`、`Stage 18.3-B-1` / `V2`（11 项：`B1-1 Test 3`、`B1-2 Tests 4–6`、`Supplement Test 7`、`Tasks C/D/F&G/H&I` 等）
- `V2.1 Independent Same-Seed RNG Matrix`、`R1-LEDGER-01 & R1-LEDGER-02`、`B32-PARITY-01`、`B33-T8`、`B34-T4`、`B34-T5 & T6`、`B35-PHASE5/6`、`B35-R1.1-01`、`B35-R1-03`、`B35-R2-04`、`R4-GATE-06`（15 项）
- 上述 27 项均属 R23–R29 / Stage 18.x 既有历史失败，与 D-E UI/闭环变更无关，本阶段按既定验收策略保留并登记，未越界修改核心平衡或删除历史测试。

---

## 6. 工程问题锚点登记表

### 历史保留锚点：`XII-B4-D-D-FIX07-PERF-BASELINE`
- **内容**：D-D FIX-07 全量 405 项测试报告为 375 通过、30 失败（其中 27 项为既有历史失败，另 3 项为 Stage 18.3 纯墙钟性能阈值失败且已在 FIX-06 父提交同一宿主机单独复现）；FIX-07 核心源码未发现新 P1 在线采集权限漏洞；本阶段严格未修改 FIX-07 源码墙钟与预算逻辑。

### 本阶段新增 P2/P3 维护锚点
| 锚点编号 | 首次发现阶段 | 相关提交 SHA | 文件与位置 | 触发条件 | 风险等级 | 是否影响正常玩家推进 | 后续复查建议 |
|---|---|---|---|---|---|---|---|
| `XII-B4-D-E-VITE-CHUNK-SIZE` | Batch4-D-E | `2e3edbf53698918b48d72871e4bda3ac6649b43b` | `vite.config.ts` / 构建打包产物 `dist/assets/index-*.js`（5,051.53 kB） | 执行 `npm run build` 时 Vite 报 single chunk > 500 kB 警告 | **P3** | **否** | Batch4 收官后可按需评估路由/卷模块懒加载拆包（如 `React.lazy` 拆分 `Volume12View` 等大型视图），不影响当前功能与验收 |
| `XII-B4-D-E-TEST-SCRIPT-SCOPE` | Batch4-D-E | `2e3edbf53698918b48d72871e4bda3ac6649b43b` | `package.json` `scripts.test` | `npm test` 显式列出 Stage 1~18.8 + V12 部分测试（405 项），新增 `stage_xii_batch4_*.test.ts` 需通过通配或专项命令触发 | **P3** | **否** | 保持 `npm test` 基线 405 项不被破坏的同时，在 Batch4 最终整合阶段可评估增加独立 `test:v12-batch4` 脚本 |

---

## 7. 设计红线与不可修改约束核验

- `REALMS.length === 30`（仅 R00–R29，未新增 R30/R31）：**已核验**
- 正史字段与封印（`aboveHeavensSealed`、`ultimateCoreDeepSealed`、`playerReplacesShiHaoFinalBattle: false`、`canonUltimateTrueBodiesUntouched: true`）：**已核验**
- 十二卷终局约束（XII-24 主动触发、离线不代打、真结局为「重创本源」、坏结局全局只读锁不可绕过、不可逆结局不可回退）：**已核验**
- 道痕 72 正式来源、150 上限、溢出转 `mat_v12_dao_trace_residue`：**已核验**
- 印刻 3 槽 9 枚、最多装备 3 枚、0 道痕消耗、切换锁完整生效：**已核验**
- V12 五件关键装备、无第六件披风、`M_gear <= 12.5`、戒指槽优先级与受保护戒确认机制：**已核验**
- 抗蚀 0.85 上限、环境乘区 0.55 下限、离线不自动服药、探索加速 +25% 上限：**已核验**
- 采集 20% 余数计数器在 `engine.ts` / `offlineSystem.ts` 严格触发，UI 无作弊入口：**已核验**
