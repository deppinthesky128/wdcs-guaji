# Stage 18.3-B-1-V2.1-R1.1 专项测试与构建验证报告

> **阶段名称**：Stage 18.3-B-1-V2.1-R1.1  
> **验证日期**：2026-12-01  
> **测试文件**：`src/game/stage18_3b1_v2_1_r1_1.test.ts`（含原有 8 个测试文件，共 9 个测试套件文件）

---

## 一、检查维度与实测结果总览

> 下列检查严格区分 **真实运行测试/命令输出** 与 **源码静态 Diff 审阅**，无一虚构通过。

| 类别 | 检查项 | 命令 / 手段 | 实测结果 | 耗时 / 规模 |
|---|---|---|---|---|
| 实际执行 | ESLint 代码规范 | `npm run lint` | **PASS**（退出码 0） | — |
| 实际执行 | TypeScript 严格类型检查 | `npx tsc --noEmit` | **PASS**（退出码 0） | — |
| 实际执行 | Vite 生产包构建 | `npm run build` | **PASS** | `1766 modules`, `2.13s` |
| 实际执行 | 全量单元测试（含 R1.1 新增） | `npm test` | **284 / 284 PASS**（`fail: 0`, `skipped: 0`, `cancelled: 0`, `todo: 0`） | `42366.57 ms` |
| 实际执行 | Playwright + Chrome E2E 冒烟 | `python3 .../scratch/e2e_v2_1.py` | **E2E_V2_1_PASS**（`0` console/page errors） | `vite preview` 实测 |
| 静态核验 | 生产代码变更边界审计 | `git diff 0580c7d -- src/` | **PASS**（仅修改 `questSystem.ts` 中 `normalizePetsState` 与 `setActivePet`，其余系统零改动） | — |

---

## 二、R1.1 新增 7 项专项用例明细（Tests 278–284）

原有基线共 `277` 项测试全部回归通过，R1.1 新增 `7` 项测试合计 **`284 / 284 PASS`**：

| 测试编号 | 测试名称 | 核心断言与验证内容 | 运行状态 |
|---|---|---|---|
| `278` (`Test A`) | Valid pet with matching owned key and internal id deploys cleanly without altering level/xp | 正常 `owned['pet_bamboo_hound'].id === 'pet_bamboo_hound'` 经 `normalizePetsState` 与 `setActivePet` 后可正常出战，且不改写现有 `level` / `xp` / `stageTier` | **PASS** |
| `279` (`Test B`) | Owned key mismatching internal valid pet id is purged rather than masked or activated | 当 `owned['pet_flame_qilin']` 内部错写为 `id: 'pet_bamboo_hound'` 时，`normalizePetsState` 与 `setActivePet` 均严格删去脏记录、拒绝出战且不静默篡改或激活错误灵兽 | **PASS** |
| `280` (`Test C`) | Invalid or empty internal pet id under valid owned key is rejected with zero dangling activePetId | 当合法 key 下内部 `id` 为空串或不存在的虚构 id 时，归一化清理条目、撤回关联无效 `activePetId` 并拒绝出战 | **PASS** |
| `281` (`Test D`) | Corrupted activePetId is safely cleared during normalization and when switching/attempting deployment | 当 `state.pets.activePetId` 指向脏条目或不存在灵兽时，调用 `normalizePetsState`、`setActivePet(..., null)` 或合法/非法出战调用均可即时清空悬挂 ID | **PASS** |
| `282` (`Test E`) | Legacy save missing xp/stageTier normalizes cleanly while preserving valid pets | 旧存档缺少 `xp` / `stageTier` 字段但 `owned` key 与内部 `id` 一致时，平稳补齐默认值并保留合法灵兽等级与出战能力 | **PASS** |
| `283` (`Test F`) | normalizePetsState is strictly idempotent on repeated calls over mixed valid/corrupted data | 对混合合法与错配键值的存档连续调用多次 `normalizePetsState`，状态严格幂等不变 | **PASS** |
| `284` (`Verification`) | Exact Lv.1->Lv.99 cumulative XP (8,874,257) matches grantActivePetXp and CSV currency_delta sums to 72,376,386,086 | 1) 通过正式 `xpForPetLevel` 累加 `Lv.1..98` 验证精确累计值 `8,874,257`（`Lv.1=160`、`Lv.98=235,501`、`xpForPetLevel(99)=239,453`），`grantActivePetXp(8,874,256)` 停留 `Lv.98 / xp=235,500`，再 `+1 XP` 精准升至 `Lv.99 / xp=0`；<br>2) 实时解析 `STAGE18_3B1_V2_1_RESOURCE_EVENT_LEDGER.csv`（55 行）验证 `currency_delta` 累加和 `=== 72,376,386,086` 且 `100,000 + 72,376,386,086 === 72,376,486,086` | **PASS** |

---

## 三、历史基线回归概况（Tests 1–277）

- `engine.test.ts`、`globalBalance.test.ts`、`stage18Audit.test.ts`、`stage18_3a.test.ts`、`stage18_3b1.test.ts`、`stage18_3b1_v2.test.ts`、`stage18_3b1_v2_1.test.ts`、`stage18_3b1_v2_1_r1.test.ts` 共 `277` 项全部通过，无超时、无跳过、无回归。
- Chrome E2E 冒烟继续验证加密存档导入、`继续修行`、灵兽图鉴面板等级展示及 `携带出战` / `取消出战` 切换闭环通过且零控制台/页面报错。
