# Stage XII-BATCH3-3A4-4-R3-R1｜锁定档道树归一化副作用定向修复报告

## 1. 基线与交付信息

| 项目 | 值 |
| --- | --- |
| 仓库 | `deppinthesky128/wdcs-guaji` |
| 实施分支 | `test/xii-batch3-3a4-4-r3-r1` |
| 固定父提交（`test/xii-batch3-3a4-4-r3`） | `50f84a79094c5bef3661348dbb59ec250c96b87d` |
| 源码与测试提交 SHA | `b1cf157301ff21b0989e24dedf03543be097de4b` |
| `main` 基线（未改动、未合并） | `c795116671eca35e4986c8c38813f89dac7d8079` |
| R16 设计冻结基线 | `d2bdec3087c11b54e559e91be7cb7d9e3514ff00`（未修改） |
| 综合判定 | **PASS（代码与测试闭环通过；`npm run build` 因容器 Node v18.20.4 < 20.12+ 标记为未完成，不计为 PASS）** |

---

## 2. 问题根因与定向修复方案（P1-01）

### 2.1 根因定位
1. **读档归一化副作用**：`src/game/systems/saveSystem.ts` 的 `parsePlainSaveJsonDetailed` 在构建 `merged` 时先以 `fallback.daoTree`（含 `totalPoints: 1`）兜底并调用 `normalizeDaoTreeState`，进入 `v12Authority.isGlobalReadOnly` 分支后仍调用 `normalizeDaoTreeState(data.daoTree, data.realmIndex, { preservePersistedTotalPoints: true })`。当历史锁定档缺少 `daoTree`、缺少 `totalPoints`、`totalPoints` 非法（负数/字符串/`null`/`NaN`）、`spentPoints` 与节点集合不一致或 `presets` 缺失/不完整时，仍会按当前境界（R29 = 465 点）重算点数、清理节点、重算 `spentPoints` 并重建 `presets`。
2. **公开读取/查询入口写入副作用**：`src/game/systems/daoTreeSystem.ts` 中 `ensureDaoTreeState`、`ensureDaoTreePresets` 未拦截终局只读态，且 `canUnlockDaoNode`、`canRefundDaoNode`、`exportDaoTreePresetCode` 与 `DaoTreeView.tsx` 渲染链直接调用 `ensureDaoTreeState` / `normalizeDaoTreeState`，导致只读查询或 UI 渲染会直接向锁定档写入归一化道树或展示按境界虚构的 465 点；`syncDaoTreePointsForRealm` 在锁定档缺少 `daoTree` 时返回 `createInitialDaoTreeState()`（带 `totalPoints: 1`）。

### 2.2 修改文件清单

| 文件路径 | 变更类型 | 变更摘要 |
| --- | --- | --- |
| `src/game/systems/daoTreeSystem.ts` | 修改（+105 / -12） | 新增 `clonePersistedDaoTree`（深拷贝原始持久化道树，零归一化/零重算）与 `createReadOnlyDaoTreeView`（零写入、零境界点数注入的只读视图）；恢复 `normalizeDaoTreeState` 为纯正常档归一化逻辑；为 `ensureDaoTreeState`、`ensureDaoTreePresets`、`syncDaoTreePointsForRealm`、`canUnlockDaoNode`、`canRefundDaoNode` 补齐终局只读门禁与零写入语义；加固 `getDaoAvailablePoints` 与 `countUnlockedPrereqs` 对非有限/缺失字段的防御。 |
| `src/game/systems/saveSystem.ts` | 修改（+11 / -8） | `parsePlainSaveJsonDetailed` 初始构建改为原样深拷贝 `data.daoTree`；在 `v12Authority.isGlobalReadOnly` 分支彻底移除 `normalizeDaoTreeState` 调用，若原档缺失 `daoTree` 则显式 `delete merged.daoTree` 防止 `fallback.daoTree` 泄漏，若存在则原样保留持久化值；仅在正常未锁定分支执行 `normalizeDaoTreeState`、`syncDaoTreePointsForRealm` 与 `ensureDaoTreePresets`。 |
| `src/components/DaoTreeView.tsx` | 修改（+8 / -1） | 渲染时先通过 `checkGlobalStateMutationAllowed(state, '查看道树')` 判定：锁定档改用 `createReadOnlyDaoTreeView(state.daoTree)`，避免 UI 渲染期调用 `normalizeDaoTreeState` 虚构 R29 465 点。 |
| `src/game/stage_xii_batch3_3a4_4_r3_r1.test.ts` | 新增（+484） | 新增 R3-R1 专项回归套件（S01–S07），覆盖真实生产链路构造的 R29 `TERMINAL_LOCKED_WITH_STATE` 存档在五种历史道树形态 + 内存 `NaN` 边界 + 普通未锁定存档回归下的全链路验证。 |
| `docs/reports/Stage-XII-BATCH3-3A4-4-R3-R1.md` | 新增 | 本实施与回归验证报告。 |

---

## 3. 锁定档五种道树历史形态前后深度比较

所有夹具均通过真实生产链路（`createInitialGameState` → `toggleModPack` → `enterVolume12` → `settleV12CorruptionExposure` 在线侵蚀达 100 触发 `corruption_ending` 与 `online_corruption_100` 结构化权威锁证 → `trySaveGameToSlot('slot_1')`）生成真实 R29 `TERMINAL_LOCKED_WITH_STATE` 存档，仅在持久化 JSON 中设置对应 `daoTree` 历史形态后重新按 WDCS1 加密写回槽位，绝不伪造单字段 `endingLocked=true`。

| 用例与历史形态 | 持久化原始 `daoTree`（前） | 正式读档 / 查询 / 导出 / 跨槽导入重读后 `daoTree`（后） | 只读查询视图 `totalPoints` | 深度差异 |
| --- | --- | --- | --- | --- |
| **S01：缺失 `daoTree`** | 属性不存在（`undefined`） | 属性不存在（`undefined`，无 `fallback.daoTree` 泄漏，无 465 点注入） | `0`（不注入 1 或 465） | **0 差异** |
| **S02：存在 `daoTree` 但缺 `totalPoints`** | `{ unlockedNodeIds: ['dao_root', 'dao_blade_base_t1_0'], spentPoints: 1 }`（无 `totalPoints`、无 `presets`） | 与原始对象逐字段完全一致（未补发 465 点，未重建 `presets`） | `0` | **0 差异** |
| **S03：`totalPoints` 为非法值（`-99` / `'invalid_pts'` / `null`）** | `totalPoints` 分别为 `-99`、`'invalid_pts'`、`null` | 3 种子形态均原样保留 `-99` / `'invalid_pts'` / `null`（未回退重算 465 点） | `0` | **0 差异** |
| **S04：`spentPoints` 与节点集合不一致且含超额/断链/历史未知节点** | `unlockedNodeIds: ['dao_root', 'dao_blade_base_t1_0', 'dao_sword_core_t2_0', 'legacy_unknown_dao_node_v1']`, `totalPoints: 2`, `spentPoints: 123` | 节点列表、未知节点、断链节点、`totalPoints: 2`、`spentPoints: 123` 全部原样保留（未清理节点、未逆序回收、未重算 `spentPoints`） | `2` | **0 差异** |
| **S05：`presets` 缺失/不完整且 `activePresetIndex`/名称未规范化** | `totalPoints: 50`, `spentPoints: 10`, `activePresetIndex: 2`, `presets: [{ name: '  老版本超长方案名称超过七字  ', unlockedNodeIds: ['dao_blade_base_t1_0'] }]` | 单条不完整 `presets`、未截断名称、`activePresetIndex: 2` 全部原样保留（未补齐 3 槽位、未补 `dao_root`、未截断名称） | `50` | **0 差异** |
| **S06（补充边界）：内存 `NaN` 字段直调公开只读接口** | `totalPoints: NaN`, `spentPoints: NaN` | `ensureDaoTreeState` / `canUnlockDaoNode` / `canRefundDaoNode` 均零写入，`state.daoTree` 仍为 `NaN` | `0` | **0 差异** |

---

## 4. 导出、跨槽导入、重读与普通存档回归结果

- **锁定档全链路闭环（S01–S05）**：
  - 正式读档入口（`loadSaveSlot('slot_1')`、`inspectRawSavePayload`、`parseSaveJson`）均返回 `TERMINAL_LOCKED_WITH_STATE` / `TERMINAL_LOCKED` 且 `daoTree` 零变异。
  - 公开只读/查询入口（`ensureDaoTreeState`、`ensureDaoTreePresets`、`syncDaoTreePointsForRealm`、`createReadOnlyDaoTreeView`、`canUnlockDaoNode`、`canRefundDaoNode`、`exportDaoTreePresetCode`、`evaluateDaoTreeBonuses`）均不修改 `state.daoTree`，且 `canUnlockDaoNode` / `canRefundDaoNode` 稳定返回 `{ ok: false }`。
  - 即时导出（`exportEncryptedSave`）解密后的 `daoTree` 与持久化原始形态 0 差异。
  - 跨槽导入（`importEncryptedSaveIntoSlot('slot_2', exportedToken)`）并重新读档（`loadSaveSlot('slot_2')`）后仍维持 `TERMINAL_LOCKED_WITH_STATE`，且 `daoTree` 与原始形态 0 差异，无第二波级联或补发点数。
- **普通未锁定存档回归（S07）**：
  - 缺少 `daoTree` 的 R29 正常档读档后自动补齐 `totalPoints === 465`、`unlockedNodeIds: ['dao_root']`、`spentPoints: 0`、`activePresetIndex: 0`、`presets.length === 3`。
  - `canUnlockDaoNode`、`unlockDaoNode`、`canRefundDaoNode`、`refundDaoNode` 正常工作。
  - 含非法 `totalPoints: -10`、失配 `spentPoints: 999` 与未知节点的 R12 正常档读档后正常归一化为 `totalPoints === getDaoTreePointsForRealm(12)`、剔除非法节点并重算 `spentPoints: 1`、补齐 3 套预设。

---

## 5. 全量回归测试与构建结果

| 检查项 | 执行命令 | 结果 | 说明 |
| --- | --- | --- | --- |
| 新增 R3-R1 专项测试 | `npx tsx --test src/game/stage_xii_batch3_3a4_4_r3_r1.test.ts` | **PASS** | **7/7 PASS（0 fail）** |
| R3 原专项测试 | `npx tsx --test src/game/stage_xii_batch3_3a4_4_r3.test.ts` | **PASS** | **8/8 PASS（0 fail）** |
| R1 专项测试 | `npx tsx --test src/game/stage_xii_batch3_3a4_4_r1.test.ts` | **PASS** | **6/6 PASS（0 fail）** |
| 3A4 核心专项 | `npx tsx --test src/game/stage_xii_batch3_3a4.test.ts` | **PASS** | **26/26 PASS（0 fail）** |
| Stage XI.17 与 Stage XII 全量专项 | `npx tsx --test src/game/stage_xi17_*.test.ts src/game/stage_xii_*.test.ts` | **PASS** | **35 suites, 307/307 PASS（0 fail）** |
| 存档安全套件 | `npm run test:save-safety` | **PASS** | **17/17 PASS（0 fail）** |
| 历史基线守卫 | `npm run test:historical-baselines` | **PASS** | **1/1 PASS（0 fail）** |
| TypeScript 类型检查 | `npm run lint`（`tsc --noEmit`） | **PASS** | 退出码 `0`，0 个类型错误 |
| 全量测试套件 | `npm test` | **377 pass / 28 fail**（共 405 项） | 与固定父提交 `50f84a79094c5bef3661348dbb59ec250c96b87d` 完全一致，**0 项新增失败**（见第 6 节） |
| 生产打包构建 | `npm run build`（`vite build`） | **未完成（不得计为 PASS）** | 当前运行环境仅安装 `Node.js v18.20.4`，不满足 `Node 20.12+` 要求（`rolldown` 导入 `node:util` 的 `styleText` 抛出 `SyntaxError`）。需在 Node 20.12+ 环境补验。 |

---

## 6. `npm test` 历史失败基线对照

- **固定父提交 `50f84a79094c5bef3661348dbb59ec250c96b87d`**：405 项测试，**377 pass / 28 fail**。
- **本分支 `test/xii-batch3-3a4-4-r3-r1`**：405 项测试，**377 pass / 28 fail**。
- **新增失败**：**0 项**。全部 28 项失败与父提交完全一致，均为既有 Stage 18.1–18.3 历史数值/战斗回归项（`Ascension Gear Chain 4`、`Stage 18.1 Test 7`、`Stage 18.2 Tests 9–11`、`Stage 18.3-A/B` 系列、`Stage 18.3-B-1-V2`、`V2.1`、`R1-LEDGER`、`B32–B35`、`R4-GATE-06`）。

---

## 7. 缺陷统计（P0–P3）

| 严重级别 | 数量 | 说明 |
| --- | --- | --- |
| P0 | `0` | 无 |
| P1 | `0` | R3 独立复审确认的 P1-01（锁定档道树归一化与只读查询副作用）已完整修复并经 S01–S07 与全量专项回归闭环验证，无新增 P1 |
| P2 | `0` | 无 |
| P3 | `0` | 无 |
