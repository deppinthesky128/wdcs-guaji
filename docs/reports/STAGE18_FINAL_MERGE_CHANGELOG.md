# Stage 18.3-FINAL｜全阶段合并变更日志（21 个已验收提交全集）

本次通过 GitHub Pull Request [#1](https://github.com/deppinthesky128/wdcs-guaji/pull/1) 以标准 Merge Commit 方式，将 `test/stage18-3b1-v2-real-progression` 自 `main` 基线（`43960a33fd0d981082d1d0d5ad960439d499cccc`）以来的全部 **21 个已验收提交** 完整合入 `main`，未做 squash 压缩，完整保留阶段溯源链。

---

## 1. 按时间顺序的 21 个提交清单

| 序号 | Commit SHA | 阶段归属 | 提交摘要 |
|---:|---|---|---|
| 1 | `811447e` | Stage 18.3-B-1-V2 | `test: add Stage 18.3-B-1-V2 real progression verification suite, CSV exports, and audit reports` |
| 2 | `daa7361` | Stage 18.3-B-1-V2.1 | `fix(pets): Stage 18.3-B-1-V2.1 active pet XP/leveling fix, V2 runner evidence closure, and 9 V2.1 audit deliverables` |
| 3 | `0580c7d` | Stage 18.3-B-1-V2.1-R1 | `docs(r1): Stage 18.3-B-1-V2.1-R1 supplementary verification, pet entry robustness & freeze anchor, ledger conservation, and hash audit` |
| 4 | `5592a0b` | Stage 18.3-B-1-V2.1-R1.1 | `chore(stage18.3-b-1-v2.1-r1.1): fix report numerical accuracy and harden pet key/id validation` |
| 5 | `f27e551` | Stage 18.3-B-1-V2.1-R1.1.1 | `fix(stage18.3-b1-v2.1-r1.1.1): validate activePetId type and cover pet withdrawal` |
| 6 | `024b8d1` | Stage 18.3-B-1 Mod Lock | `feat(mod): add realm lock config preventing Mod disable above 真仙 (realmIndex > 22)` |
| 7 | `4800d9a` | Stage 18.3-B-1 Mod Freeze | `feat(mod): implement Scheme B permanent Mod state freeze upon breaking through past 真仙` |
| 8 | `2bf311a` | Stage 18.3-B-2 | `docs(stage18.3-b2): add pet growth numerical redesign audit, simulation data, and final proposal` |
| 9 | `670d808` | Stage 18.3-B-2.1 | `docs(stage18.3-b2.1): add petScale convergence, R29 XP control, BigInt model, and Scheme B parameter finalization` |
| 10 | `8025d69` | Stage 18.3-B-3-1 | `feat(stage18.3-b3.1): implement BigInt pet XP infrastructure and legacy save migration` |
| 11 | `791fb25` | Stage 18.3-B-3-1-R1 | `fix(stage18.3-b3.1-r1): fix scientific parsing, precision provenance, and overflow persistence guard` |
| 12 | `300be89` | Stage 18.3-B-3-2 | `feat(stage18.3-b3-2): implement Scheme B BigInt pet XP curve, dynamic player-level cap & batch catch-up` |
| 13 | `0d621e4` | Stage 18.3-B-3-2-R1 (Audit) | `docs(stage18.3-b3-2-r1): add independent math/level-cap audit, feasibility benchmarks & errata` |
| 14 | `6c29938` | Stage 18.3-B-3-2-R1 (Fix) | `fix(stage18.3-b3-2-r1): implement Scheme B Option A exact floor + unified MAX_SAFE_INTEGER level domain` |
| 15 | `d631fa4` | Stage 18.3-B-3-2-R1.1 | `Stage 18.3-B-3-2-R1.1: independent level parity audit & bounded solver repair safety` |
| 16 | `612ca2c` | Stage 18.3-B-3-3 | `Stage 18.3-B-3-3: implement Model B petScale convergence & full regression suite` |
| 17 | `224c9d9` | Stage 18.3-B-3-4 | `feat(stage18.3-b3-4): configure R29 special boss pet XP rewards and unify online/offline settlement` |
| 18 | `5245583` | Stage 18.3-B-3-5 | `test(stage18.3-b3-5): complete full regression, numerical audit, R23-R29 progression & final acceptance` |
| 19 | `3c342c1` | Stage 18.3-B-3-5-R1 | `Stage 18.3-B-3-5-R1: add chronological real progression evidence, reclassify 72 benchmarks, and update acceptance report` |
| 20 | `930c6bb` | Stage 18.3-B-3-5-R1.1 | `Stage 18.3-B-3-5-R1.1: complete read-only evidence audit, reclassification matrix, and fixture disclosure` |
| 21 | `8e99177` | Stage 18.3-B-3-5-R2 | `Stage 18.3-B-3-5-R2: update R29 boss category thresholds to 999 and verify genuine R28->R29 progression` |

---

## 2. 功能演进模块汇总

1. **宠物 BigInt 经验架构与旧档迁移（B-3-1 / R1）**：消除高阶 `Number.MAX_SAFE_INTEGER` 经验截断；十进制字符串序列化；科学计数法精确整数解析与精度来源标注；超上限（`> 10^60 - 1`）拒绝静默覆盖（fail-closed）。
2. **方案 B 宠物经验曲线、动态等级上限与批量追赶（B-3-2 / R1 / R1.1）**：宠物上限动态对齐 `state.level`（有效等级域至 `Number.MAX_SAFE_INTEGER`）；溢出经验无损保留；人物升级时全宠 `O(log N)` 二分反解追平（小跨度 `<=500` 精确累计，大跨度 EM + 16 步有界修正）。
3. **宠物属性成长模型 B（B-3-3）**：Lv.1–100 保持原线性斜率，Lv.100 以上采用有理幂次渐近软上限（`computePetBonuses`），消除超高等级战斗面板崩坏，同时保留可感知的修炼倍率收益。
4. **R29 特殊宠物经验与在线/离线统一结算（B-3-4）**：为 `beyond_dao_1..10` 与 `special_boss_copper_coffin_lord` 配置精确十进制宠物经验奖励，在线 `tickCombat` 与离线 `calculateAndApplyOfflineProgress` 共用唯一入口 `grantActivePetXpFromKill`。
5. **Mod 境界冻结方案 B（B-1 Mod Freeze）**：`realmIndex <= 22`（真仙及以下）自由切换；突破入 `realmIndex = 23`（金仙）时永久冻结当前开启或关闭状态，兼容历史存档并同步 UI 禁用反馈。
6. **R29 突破首领击杀门槛修订（B-3-5-R2）**：将 `REALMS[29]` 仙尊/仙王/准仙帝击杀要求从各 `99,999` 修订为各 `999`（独立 AND 关系），打通零注入 `Lv.1 → R28 → R29 → 三世铜棺之主` 真实合法成长链路。
