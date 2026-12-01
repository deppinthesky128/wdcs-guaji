# Stage 18.3-B-1-V2.1-R1.1 最终验收补充报告

> **阶段名称**：Stage 18.3-B-1-V2.1-R1.1（报告数值纠错 + 宠物异常 ID 健壮性测试）  
> **测试分支**：`test/stage18-3b1-v2-real-progression`  
> **R1 基线提交**：`0580c7d73fbfa4bcbc05ffc992f65477082b733b`  
> **main 基线提交**：`43960a33fd0d981082d1d0d5ad960439d499cccc`（严格保持未改动、未合并）  
> **验收结论**：**PASS（R1.1 全部三项修订与冻结边界核验均已完成，等待人工验收后决定后续合并路径）**

---

## 一、R1.1 修订目标与完成摘要

本轮仅针对 R1 验收后核查出的三项精确问题实施最小闭环修订，不重构宠物系统、不改动冻结中的任何数值与成长公式，也不提前进入 B1-3：

1. **资源台账铜钱净增加数值纠错**：修正 [STAGE18_3B1_V2_1_R1_FINAL_ACCEPTANCE_REPORT.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B1_V2_1_R1_FINAL_ACCEPTANCE_REPORT.md) 中把期末余额误写为净增量的笔误，由 `+72376486086` 修正为 `+72376386086`，保持 `期初 100,000 + 净变动 72,376,386,086 = 期末 72,376,486,086` 与 `STAGE18_3B1_V2_1_RESOURCE_EVENT_LEDGER.csv`（55 行）逐行一致，并在该报告末尾追加「五、R1.1 修订记录」而不改动 CSV 与其余历史结论。
2. **宠物 Lv.1→Lv.99 累计经验数值纠错**：修正 [PET_SYSTEM_FUTURE_DEVELOPMENT_ANCHOR.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/PET_SYSTEM_FUTURE_DEVELOPMENT_ANCHOR.md) C 节中的估算值 `约 7.63e6 XP`，替换为逐级代码实算并经实际 `grantActivePetXp` 验收通过的精确总和 `8,874,257 XP`，并明确区分单级函数 `xpForPetLevel`（`Lv.1→2 = 160`、`Lv.98→99 = 235,501`、`xpForPetLevel(99) = 239,453` 在满级封顶时不再消耗）与累计经验 `sum_{1..98} = 8,874,257` 及 `Lv.99` 后 `xp = 0` 封顶规则。
3. **宠物 `owned` 键与内部 `id` 不一致异常数据保护与专项测试**：仅在 [questSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts) 的 `normalizePetsState()` 与 `setActivePet()` 两个入口内完成最小健壮性加固，并新增 [stage18_3b1_v2_1_r1_1.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_v2_1_r1_1.test.ts) 覆盖 Test A–F 及 R1.1 双数值校验。

---

## 二、三项核心核验证据

### 2.1 铜钱净增量与资源台账守恒核验

| 校验维度 | 数值 | 校验说明 |
|---|---:|---|
| 台账行数 | `55` 行 | `STAGE18_3B1_V2_1_RESOURCE_EVENT_LEDGER.csv` |
| 期初铜钱余额 | `100,000` | R28 入口基线 |
| `currency_delta` 逐行累加净变动 | `+72,376,386,086` | `100,000 + 72,376,386,086 === 72,376,486,086` |
| 期末铜钱余额 | `72,376,486,086` | 原 R1 报告误将期末余额当作净变动 |
| 自动化守恒断言 | **PASS** | `R1.1 Verification`（`ok 284`）实时汇总 CSV 校验相等 |

### 2.2 宠物 Lv.1 → Lv.99 累计经验核验

| 校验维度 | 代码实算结果 | 校验说明 |
|---|---:|---|
| `Lv.1 → Lv.2` 单级经验 `xpForPetLevel(1)` | `160` | 源码公式 `Math.floor(120 * Math.pow(lv, 1.65) + lv * 40)` |
| `Lv.98 → Lv.99` 单级经验 `xpForPetLevel(98)` | `235,501` | 升至满级前最后一档单级门槛 |
| `xpForPetLevel(99)` 单级函数返回值 | `239,453` | 满级 `MAX_PET_LEVEL = 99` 时触发封顶 `xp = 0`，不再使用 |
| `Lv.1 → Lv.99` 累计经验总和 `sum_{L=1}^{98} xpForPetLevel(L)` | **`8,874,257`** | 替换原估算值 `约 7.63e6 XP` |
| 临界点验证（授予 `8,874,256` XP） | `level = 98, xp = 235,500` | 距满级恰好差 `1 XP` |
| 满级验证（再授予 `1` XP） | `level = 99, xp = 0` | 通过 `grantActivePetXp` 精确到顶并清零溢出 |

### 2.3 宠物 `owned` 键与内部 `id` 不一致异常保护

审计发现原 `normalizePetsState()` 未校验 `rawPet.id === key`，且 `setActivePet()` 在 `petId === null` 之前未执行归一化，导致诸如 `owned['pet_flame_qilin'] = { id: 'pet_bamboo_hound', ... }` 或 `id: ''` 的异常存档记录可能绕过校验并使错误 `activePetId` 残留。

本次最小修复严格限定于 [questSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts) 的以下两处函数：

1. **`normalizePetsState(state)`**（L179–L220）：明确要求 `typeof rawPet.id === 'string' && rawPet.id === key && PETS[key]`，一旦键名与内部 `id` 不一致或内部 `id` 非法/空串，直接删除该异常条目（不静默篡改保留异常记录），同步清理失效的 `activePetId`。
2. **`setActivePet(state, petId)`**（L228–L250）：函数入口最前端即调用 `normalizePetsState(state)`（早于 `petId === null` 分支与 `owned[petId]` 查找），并附加 `pet.id !== petId` 防御校验，确保无论切宠、出战还是撤回都清除残余坏 `activePetId`。

---

## 三、冻结红线与修改边界核验

经 `git diff` 核查，本轮对生产代码的修改**仅限于** `src/game/systems/questSystem.ts` 的 `normalizePetsState()` 与 `setActivePet()` 两处函数；以下冻结规则与全游戏数值保持 **零修改**：

- `MAX_PET_LEVEL = 99`、`xpForPetLevel`、击杀经验 `0.5` 比例、满级 `xp = 0` 封顶规则、`stageTier` 规则、`PETS` 基础属性与品质倍率、`computeDerivedStats` 加成公式、`grantActivePetXp`、`checkAndGrantPets`、在线/离线宠物经验入口；
- 玩家经验公式、Boss 属性与阶段、B1-1/B1-2 装备、全局战斗与离线公式、境界突破与掉落保底、V11 系统与原著保护标记；
- R1/V2/V2.1 历史 `.csv` 数据文件未被破坏性覆盖。

---

## 四、全量检查结论

| 检查项 | 执行命令 | 实测结果 |
|---|---|---|
| Lint | `npm run lint` | PASS（退出码 `0`） |
| TypeScript 类型检查 | `npx tsc --noEmit` | PASS（退出码 `0`） |
| 生产构建 | `npm run build` | PASS（`1766 modules transformed`，`dist/` 产物 `2.13s` 构建完成） |
| 自动化测试全集 | `npm test` | **284 / 284 PASS**（基线 `277` + R1.1 新增 `7`，`fail: 0`，`skipped: 0`，`duration_ms: 42366.57`） |
| 真实浏览器 E2E 冒烟 | `e2e_v2_1.py` | **E2E_V2_1_PASS**（UI 渲染、灵兽等级展示、`携带出战`/`取消出战` 切换、`0` 控制台与页面报错） |

**总结**：Stage 18.3-B-1-V2.1-R1.1 所有目标均已完成并实测通过，独立提交已推送至 `test/stage18-3b1-v2-real-progression`，`main` 保持完全未动，等待用户最终验收。
