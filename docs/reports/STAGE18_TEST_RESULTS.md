# Stage 18：测试与回归验收报告

- **报告日期**：2026-11-30
- **执行仓库**：`deppinthesky128/wdcs-guaji`
- **总体结论**：**PASS**（全部 236 项自动化单元测试通过、TypeScript 严格类型检查零报错、Vite 生产构建成功、Chrome 无头桌面端 E2E 零运行时异常通过）

---

## 一、全量命令与构建验证结果

| 检查项 | 执行命令 | 执行结果 | 详细数据 / 说明 |
| :--- | :--- | :--- | :--- |
| 全量单元测试 & Stage 18 专项回归 | `npm test` (`node --import tsx --test src/game/engine.test.ts src/game/globalBalance.test.ts src/game/stage18Audit.test.ts`) | **PASS (236 / 236)** | `tests 236`, `pass 236`, `fail 0`, `cancelled 0`, `skipped 0`, `duration_ms 9460.25` |
| Lint / 静态类型检查 | `npm run lint` (`tsc --noEmit`) | **PASS (exit 0)** | 零类型错误、零编译告警 |
| 独立 TypeScript 检查 | `npx tsc --noEmit` | **PASS (exit 0)** | 与 Vite 构建前类型约束完全一致 |
| 生产包构建 | `npx vite build` | **PASS (exit 0)** | `✓ 1766 modules transformed`，`dist/index.html 1.55 kB`，`dist/assets/index-Dg6YV5vB.css 138.84 kB`，`dist/assets/index-CRk1f_zX.js 2,892.48 kB`，耗时 `2.19s` |
| 无头 Chrome 桌面 E2E (`1440×900`) | 静态托管 `dist/` (`127.0.0.1:4179`)，执行 `开启江湖` → 刷新页面 → `继续修行` | **PASS (0 异常)** | `titleLibVisible: true`, `hasWorldMap: true`, `bodyLen: 1267`, `errors: []` |

---

## 二、测试套件分项覆盖明细

### 1. 历史基线回归测试（未删减、未降标）
- **`src/game/engine.test.ts`（Tests 1–221）**：**221 / 221 PASS**
  - 原版武侠（凡俗阶段）培养、战斗、掉落、装备强化、丹药、任务、剧情与离线收益全量回归。
  - V4–V10 Mod 篇章地图、功法传承、天赋树、鲲鹏五阶封印、原著关键角色保护机制。
  - Stage 17 V11-R1 / V11-R2（Tests 213–221）：诡异侵蚀临界撤退、多阶段 Boss 清理与重入初始化、奇异伤害软硬上限、V11 样本矩阵（A0 / A+ / B / C+）、多阶段在线/离线一致性及 V1–V10 严格隔离。
- **`src/game/globalBalance.test.ts`（Tests 222–231）**：**10 / 10 PASS**
  - **Group A Tests 1–5（222–226）**：采集经验 `Lv.1→999` 曲线与 10× 顶材时长；精英/Boss `getEffectiveRespawnSec` 冷却；虚神界 1800s 休息冷却；左侧边栏与大地图后 8 卷阶段可见性；称号图鉴 100% 佩戴 + 1/4（25%）常驻加成。
  - **Group B Tests 6–10（227–231）**：R00–R29 只读面板审计；R00–R29 怪物 `2X : 5X : 50X` 比例及同境 40%/70%/100% 梯度；14 尊特殊 Boss 逐一核验与 V11-R2 数值保留；全非 V11 境界在线/离线 ≤ 5% 一致性；原版 / Mod / V11 隔离、原著封印锁及旧存档兼容。

### 2. Stage 18 专项新增回归测试（`src/game/stage18Audit.test.ts`，Tests 232–236）

| 编号 | 测试名称 | 验证范围与断言结论 | 状态 |
| :--- | :--- | :--- | :--- |
| Test 232 | `Stage 18 Test 1: Special Boss Registry Integrity, 20-ID Audit & Canon Protection Invariants` | 验证实际 12 尊特殊 Boss 全部注册于 `MONSTERS` 且 `status === 'applied'`；确认实施报告误写的 8 个幽灵 ID（`special_boss_mie_shilaoren`、`special_boss_anlan` 等）在 `MONSTERS` / `SPECIAL_BOSS_CALIBRATION_TABLE` / `QUESTS` 中零存在；验证 `anlan.challengeable === false`、`yutuo.challengeable === false` 及全部原著封印标志。 | **PASS** |
| Test 233 | `Stage 18 Test 2: R00-R29 Auditor Curve Eliminates R12->R13 Cross-Volume Leak & R00 Gated Talent Leak` | 验证 `auditAll30RealmPlayerPanels({ modEnabled: true, mode: 'reachable' })` 修复后 R12→R13 ATK 与 HP 跨境倍率均 < 10×（消除原 175,588× 失真跃升）；R00 可达基准不再误装 `eq_hawk_eyewear`（R02 掉落）及 `UR/EX/UEX` 高阶天赋。 | **PASS** |
| Test 234 | `Stage 18 Test 3: Title Library 1/4 Passive Bonus Across All 8 Required Scenarios & Legacy Migration` | 逐一实测 8 个场景：无称号 → 1 个未佩戴 → 2 个未佩戴 → 佩戴 1 个 → 更换佩戴 → 卸下称号 → 重复获得去重 → 缺失 `unlockedTitles` 仅含 `activeTitle` 的旧存档迁移，确认无重复扣加且公式一致。 | **PASS** |
| Test 235 | `Stage 18 Test 4: Online/Offline Elemental Parity, ArmorPen Floor & Mod-OFF Skill Isolation` | 验证停用 `perfect_zhetian` Mod 时 `computeExpectedActiveSkillMult` 不受残留 Mod 功法污染；同时验证 R19 面对 `boss_v4_fire_sovereign`（火）分别持金系克制被克武器（`eq_immortal_gold_sword` 0.88×）与水系克制武器（`eq_beihai_shark_blade` 1.22×）时，离线与在线 TTK 偏差严格处于 ±6% 以内（修正前为 13.6%）。 | **PASS** |
| Test 236 | `Stage 18 Test 5: V11-R2 Protection, 15 Weird Entities Isolation & Entry Gate Integrity` | 验证 `VOLUME11_MONSTERS` 全部 15 只诡异实体在开启 Mod 时不被 R00–R29 基准缩放覆盖，`v11_boss_source_reflection` 严格为 `1e15`（1000T）、`v11_boss_beginningless_shadow` 为 `5e15`（5000T），且上苍之上准入严格需要 `realmIndex >= 27` 且持有 `flag_v11_above_heavens_coords`。 | **PASS** |

---

## 三、交付文档与数据文件清单

- 专项审计总报告：[`docs/reports/STAGE18_GLOBAL_BALANCE_AUDIT.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_GLOBAL_BALANCE_AUDIT.md)
- 全 30 境界数值全量表：[`docs/reports/STAGE18_GLOBAL_BALANCE_DATA.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_GLOBAL_BALANCE_DATA.csv)（32 行：表头 + R00–R29 共 30 境界完整理论/真实可达对照与 TTK）
- 特殊 Boss 全量审计表：[`docs/reports/STAGE18_SPECIAL_BOSS_AUDIT.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_SPECIAL_BOSS_AUDIT.csv)（16 行：表头 + 12 尊 Mod 特殊 Boss + 2 尊 V11-R2 核心 Boss）
- 测试与回归验收报告：[`docs/reports/STAGE18_TEST_RESULTS.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_TEST_RESULTS.md)
