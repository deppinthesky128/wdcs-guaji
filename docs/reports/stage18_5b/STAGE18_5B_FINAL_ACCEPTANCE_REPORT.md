# Stage 18.5-B｜最终验收与交付确认报告

- **项目**：《武道长生录》（`deppinthesky128/wdcs-guaji` @ `main`）
- **基线提交 SHA**：`8e3fea429de8bb6566b57e1b87ad4168dd4dc119`（与远程 `origin/main` 完全一致，未产生任何新提交或重置）
- **最终验收结论**：**PASS（全部授权修复项、测试门槛、历史文件及 23 CSV 保护边界 100% 达标）**

---

## 一、历史基线与 23 个 `STAGE18_3*.csv` 保护确认

- `docs/reports/stage18_4/`（10 份）与 `docs/reports/stage18_5a/`（8 份）全部保持原状，`0` 修改 / `0` 覆盖 / `0` 删除。
- `docs/reports/STAGE18_3*.csv`（全部 **23 个** `tracked, M` 历史遥测文件）经逐文件字节数与 SHA-256 校验：
  - **核验结果**：`checked = 23, mismatched = 0`（100% 与 `STAGE18_5A_FINAL_ACCEPTANCE_REPORT.md` 记录一致）。
- Git 边界严守：**`commit = 0`、`push = 0`、`merge = 0`、`deploy = 0`、`reset = 0`、`checkout = 0`、`clean = 0`、`stash = 0`**；全部修复留在工作区等待用户验收。

---

## 二、修改文件与 `git diff --stat` 汇总

- **生产代码修改（仅 2 个文件，`+51 / -4`）**：
  1. [`src/game/data/maps.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts#L182)（`2 lines changed: +1 / -1`）：为 `spirit_mist_peaks` 补全 `minRealmIndex: 13`，严格保留 `requireImmortal: true`。
  2. [`src/game/data/globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L123-L190,L309-L364)（`53 lines changed: +50 / -3`）：
     - 新增常量 `KUNPENG_NEST_TRANSITION_FRACTION = 0.35` 并导出 `getMapCalibrationRealmIndex`；
     - 在 `getIntraRealmMapGradient` 显式保留 `bamboo_forest` (`0.7`) 与 `kunpeng_nest` (`0.4`) 原梯次，确保其余 **121 张地图** `0` 连锁偏移；
     - 新增 `getKunpengNestTransitionBenchmark()` 并在 `applyModGlobalMonsterCalibration` 仅为 `kunpeng_nest` 应用平滑过渡校准。
- **测试代码修改（新增 1 个独立文件）**：
  1. [`src/game/stage18_5b.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_5b.test.ts)（新增，含 3 项端到端专项校验测试）。

---

## 三、验证摘要与质量放行证据

1. **`npm run lint`（`tsc --noEmit`）**：`PASS`（Exit `0`）。
2. **`npm run build`（`vite build`）**：`PASS`（Exit `0`）。
3. **CSV 安全回归测试合并运行**：`290 / 290` **全部通过**（`0` 失败 / `0` 跳过，耗时 `18.47s`），覆盖 `stage18_5b.test.ts` + 7 个既有零 CSV 写入核心测试套件；其余 14 个 `package.json` 既有脚本因会写覆盖 `docs/reports/STAGE18_3*.csv` 而按保护条例主动跳过。
4. **修复指标前后对比确认**：
   - **ISSUE-02 (`spirit_mist_peaks`)**：Mod ON `spirit_wood_treant` (`30,855,000 HP`) 与 `mist_jade_dragon` (`831,260,000 HP`) 精准落于 R13 基准，高于 R12 (`112,375,000 HP`)；Vanilla OFF（`76,000` / `950,000 HP`）与 `bamboo_forest`（`0.7`）毫厘未动。
   - **ISSUE-03 (`kunpeng_nest`)**：入口维持 `R17` 不回退（规避 R18 探索死锁）；Mod ON 过渡值（`224,949,245` / `577,572,386` / `5,927,716,599 HP`）相对 `baiduan_mountain` 保持 `1.46×–1.53×` 顺滑增压且后接 `beihai_outer` (`63,404,000,000 HP`) 保持 `10.70×` 炼虚突破跨度；D17 刀修/体修道树及 B17 中配于在线和离线模式均稳定清怪通关并顺畅突破至 R18；R29 `999×3`、天赋 100% 被动、Mod `<=22` / `>=23` 冻结、原著红线与 V11 `1000T`/`5000T` 均通过校验。

---

## 四、后续待办与边界声明

- Stage 18.5-B 严守任务书边界，未涉及 `R00–R12` 前期曲线、`P2/P3` 优化项（如跨版本前期真实放置挂机节奏 `E5` 补充验证或后期材料/图鉴细节），该类事项留待用户审阅验收后决定是否开启后续阶段；当前严格停止于本阶段验收点，未进入 Stage 18.5-C。

---

## 五、Stage 18.5-B 全套交付报告索引（报告 1–7 字节数与 SHA-256 核验清单）

| 序号 | 报告文件名 | 字节数 | SHA-256 |
|---|---|---:|---|
| 1 | [`STAGE18_5B_EXECUTIVE_SUMMARY.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/stage18_5b/STAGE18_5B_EXECUTIVE_SUMMARY.md) | `3000` | `3b22723132e974adcd169665a58c90a4f02975adcfeef1accd87d5bdb47d12af` |
| 2 | [`STAGE18_5B_BASELINE_AND_CHANGE_AUDIT.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/stage18_5b/STAGE18_5B_BASELINE_AND_CHANGE_AUDIT.md) | `2861` | `9feccf5a8b3150c60296185b05933fa2da7ff83d7a631efcaf0b9bc26ec32251` |
| 3 | [`STAGE18_5B_R13_SPIRIT_MIST_FIX.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/stage18_5b/STAGE18_5B_R13_SPIRIT_MIST_FIX.md) | `3863` | `27f94d2622775c22b52b8e8d28c8be8ce9766696d334af0d01e7ec625aa37c19` |
| 4 | [`STAGE18_5B_KUNPENG_TRANSITION_DESIGN.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/stage18_5b/STAGE18_5B_KUNPENG_TRANSITION_DESIGN.md) | `7378` | `c126de54035104a355858e1a697b54e28894f1ea526e82df39448344ad8f6d39` |
| 5 | [`STAGE18_5B_KUNPENG_TRANSITION_FIX.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/stage18_5b/STAGE18_5B_KUNPENG_TRANSITION_FIX.md) | `3452` | `96d2bda7a9abfafc259ed95c36aa31bc90a2128a4f1dd19a72e5b9323be0cad4` |
| 6 | [`STAGE18_5B_CHANGE_IMPACT_AUDIT.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/stage18_5b/STAGE18_5B_CHANGE_IMPACT_AUDIT.md) | `2671` | `b1b9bb4ab029e9389ba075d270b7bfb4b509a327900d86c9b7d98962e433ab1c` |
| 7 | [`STAGE18_5B_REGRESSION_TEST_REPORT.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/stage18_5b/STAGE18_5B_REGRESSION_TEST_REPORT.md) | `3893` | `989a881585ac59ed1f6ef13b1f9a5969cde13e3c7a1b8812eaa6a24336ac8b1d` |
| 8 | [`STAGE18_5B_FINAL_ACCEPTANCE_REPORT.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/stage18_5b/STAGE18_5B_FINAL_ACCEPTANCE_REPORT.md) | 本文件 | （见交付汇总清单） |
