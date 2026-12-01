# Stage 18.3-B-1-V2.1-R1.1.1 专项测试与构建验证报告

> **阶段名称**：Stage 18.3-B-1-V2.1-R1.1.1  
> **测试文件**：`src/game/stage18_3b1_v2_1_r1_1_1.test.ts`（含全部 10 个测试套件文件）  
> **统计拆分**：历史基线 `284` 项 + R1.1.1 新增 `10` 项 = 实际执行总计 **`294` 项**

---

## 一、实际执行检查与静态代码核验汇总

| 类别 | 检查项目 | 执行命令 / 检查方法 | 实测结果 | 备注 / 规模 |
|---|---|---|---|---|
| 实际执行 | ESLint 校验 | `npm run lint` | **PASS**（退出码 `0`） | — |
| 实际执行 | TypeScript 类型检查 | `npx tsc --noEmit` | **PASS**（退出码 `0`） | — |
| 实际执行 | Vite 生产构建 | `npm run build` | **PASS** | `1766 modules`, `2.16s` |
| 实际执行 | 全量单元测试回归 + 新增专项 | `npm test` | **294 / 294 PASS** | `fail: 0`, `skipped: 0`, `cancelled: 0`, `todo: 0`, `42337.50 ms` |
| 实际执行 | Chrome + Vite Preview 宠物 UI E2E | `python3 .../scratch/e2e_v2_1.py` | **E2E_V2_1_PASS** | `0` console/page errors；`携带出战`/`取消出战` 切换正常 |
| 静态核验 | 生产代码变更范围与宠物冻结审查 | `git diff 5592a0bb25fcab51e1bc99916a861024117f779e -- src/` | **PASS** | 仅 `questSystem.ts` 的 `normalizePetsState()` 有 `+17/-5` 行修改；其余生产代码 0 diff |

---

## 二、R1.1.1 新增 10 项专项测试明细（Tests 285–294）

所有用例均直接调用真实的 [`normalizePetsState`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L171-L238) 与 [`setActivePet`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L240-L262)，无模拟替代函数：

| 测试序号 | 用例编号 | 测试场景 | 核心断言与验证内容 | 实测状态 | 耗时 |
|---|---|---|---|---|---|
| `285` | `T1` | `activePetId` 为数组（`['pet_iron_ape']`） | 即使 `owned['pet_iron_ape']` 存在，`activePetId` 仍不通过数组 `toString()` 绕过，清洗后严格 `=== null` 且 `pet_iron_ape` 完整保留 | **PASS** | `8.12 ms` |
| `286` | `T2` | `activePetId` 为数字（`123` 与 `0`） | 清洗后严格 `=== null`，`owned` 合法灵兽数据无损耗 | **PASS** | `0.97 ms` |
| `287` | `T3` | `activePetId` 为普通对象（含带欺骗性 `toString` 对象） | `{ id: 'pet_iron_ape' }` 与 `{ toString: () => 'pet_iron_ape' }` 均被清洗为 `null`，合法灵兽保留 | **PASS** | `1.19 ms` |
| `288` | `T4` | `activePetId` 为不存在字符串 / 空串 / 原型链键 | `'pet_ghost_phoenix'`、`''`、`'toString'`、`'constructor'` 均严格清洗为 `null` | **PASS** | `0.96 ms` |
| `289` | `T5` | `activePetId` 对应 `owned` 键存在但内部 `id` 不一致 | 异常条目 `owned['pet_flame_qilin']`（内部 `id: 'pet_iron_ape'`）被删除，`activePetId` 置 `null`，不自动切换至 `pet_bamboo_hound` | **PASS** | `0.86 ms` |
| `290` | `T6` | 正常合法宠物作为 `activePetId` | `pet_flame_qilin` 保持出战状态，`typeof === 'string'`，`owned` 数量及等级/XP/`stageTier` 完整无缺 | **PASS** | `0.63 ms` |
| `291` | `T7` | `setActivePet(state, null)` 撤回当前出战宠物 | 先合法出战 `pet_iron_ape` 后调用 `setActivePet(s, null)`，返回 `{ ok: true }`，`activePetId === null`，`owned` 完整保持不变 | **PASS** | `0.94 ms` |
| `292` | `T8` | 重复执行 `setActivePet(state, null)` | 连续三次调用均返回 `{ ok: true }`，`activePetId === null`，`owned` 前后完全一致（幂等） | **PASS** | `1.30 ms` |
| `293` | `T9` | 非法 `activePetId` 连续归一化两次 | 混合数组 `['pet_iron_ape']` 与内部 `id` 错配条目连续两次调用 `normalizePetsState`，两次结果结构严格深相等 | **PASS** | `1.18 ms` |
| `294` | `T10` | 正常旧存档缺少 `pets` 或 `activePetId` 字段 | 缺少 `pets` 初始化为 `{ activePetId: null, owned: {} }`；仅有 `owned` 缺 `activePetId`/`stageTier` 时，合法宠物被保留并平滑补全 `stageTier: 1`、`activePetId: null` | **PASS** | `1.34 ms` |

---

## 三、历史基线回归概况（Tests 1–284）

- 原有 `284` 项测试（涵盖 `engine.test.ts`、`globalBalance.test.ts`、`stage18Audit.test.ts`、`stage18_3a.test.ts`、`stage18_3b1.test.ts`、`stage18_3b1_v2.test.ts`、`stage18_3b1_v2_1.test.ts`、`stage18_3b1_v2_1_r1.test.ts`、`stage18_3b1_v2_1_r1_1.test.ts`）未作任何删减、跳过或断言弱化，本轮全部重跑 **284 / 284 PASS**。
- 原著终局保护、V11 系统、R17 校准、B1-1/B1-2 通关与在线/离线一致率、以及 `PET-08` `perfect_zhetian` Mod ON/OFF 隔离均在基线全量回归中保持通过。
