# Stage 18.4｜自动化验证、真实路径回归与证据边界报告（Test & Verification Report）

- **审计命令范围**：全仓类型检查、生产打包、自动化测试套件 + 独立只读审计脚本（存于临时目录，**生产代码改变量 = 0**）
- **证据分级体系**：
  - `E0` 仅主观经验推测（本次严禁使用）；
  - `E1` 静态源码与数据结构全量扫描；
  - `E2` 单元测试断言验证；
  - `E3` 多系统集成/跨模块动态推演与仿真；
  - `E4` 零注入真实起步路径回归与真机状态机推演；
  - `E5` 真实人类长期多日手工游玩日志（**当前明确标注 `NOT_VERIFIED`**）。

---

## 一、全仓工程与测试执行实录（E2 / E3 / E4）

| 检查项 | 执行命令 | 退出码 | 耗时 | 实测结果摘要 |
|---|---|---:|---:|---|
| 依赖安装 | `npm install --no-package-lock --legacy-peer-deps` | `0` | - | 修复 Vite/esbuild 可选 peer 差异，零改动提交树 |
| TypeScript 类型体检 | `npm run lint` (`tsc --noEmit`) | `0` | `4.001s` | 0 编译错误，全仓类型严格通过 |
| Vite 生产构建 | `npm run build` | `0` | `3.167s` | `1,770` 模块打包成功，`dist/assets/index-Ddn4s0MW.js 3,054.06 kB` |
| 全量测试套件 | `npm test` (`node --import tsx --test ...`) | `0` | `255.66s` (`4m15.93s`) | **365 tests / 365 pass / 0 fail / 0 skipped / 0 cancelled** |

> **工作区副产物如实记录**：审计前 `git status` 完全干净；执行 `npm test` 时，现有 `stage18_3b1` / `stage18_3b3` 测试代码自身重新生成并覆盖了 `docs/reports/` 下 23 个既有的 `STAGE18_3*.csv` 遥测文件（遵循本阶段“不得回退、不得 checkout、不得清理修改工作区既有变更”铁律，保持原状留存）。`src/`、`package.json`、`tsconfig.json`、所有测试文件及既有 `.md` 历史报告均维持 **0 修改**。

---

## 二、核心自动化专项测试核查摘要

从上述 `npm test`（365/365 全通过）捕获的核心基准数据：
1. **宠物 BigInt / Scheme B / Model B（`B35_AUDIT_SUMMARY`）**：
   - `gap10k`: `0.00015486355736627245`（`<=10,000` 精准表与 `>10,000` 固定点逼近接缝处误差极微且连续可修）
   - `gap35m`: `4.799908362982433e-7`
   - `repairMax16Passed: true`（`MAX_SOLVER_LOCAL_REPAIR_STEPS = 16` 已覆盖，说明性项 `repair17FailClosedVerified: false`）
   - `qilinAnchors`：`R23: 3.5294`, `R27: 4.1531`, `R28: 4.1979`, `R29: 4.3547`, `T1Asymp: 4.4998`, `T3Asymp: 5.1998`
   - 性能：`PERF_SOLVE_41_7M_100X: 87.69ms (876.87 us/op)`、`PERF_MODEL_B_10000X: 7.76ms (0.776 us/op)`、`PERF_RESOLVE_REWARD_10000X: 12.49ms (1.249 us/op)`。
2. **真实无注入分类回归审计（`B35_R1_AUDIT_SUMMARY`）**：
   - `b35Original72Reclassified: 72`（原 72 个检查点诚实再分类）
   - `realGameplayPathsCount: 9`、`partiallyDerivedPathsCount: 7`
   - 新手零注入 `1,200s wild_rabbit → 采药/打坐 → 突破 R1` 实测（`runtime_audit.json`）：600 杀升至 `Lv.8`、修为 `5,400 / 360`、铜钱 `5,270`、收服 `pet_bamboo_hound`（`Lv.6`）、成功突破至 R1「淬体境·三重」并解锁 `blackwind_camp`。
3. **R29 `999×3` 时钟推演突破回归（`B35_R2_SUMMARY`）**：
   - `waves: 99`、`totalCooldownSimulatedSec: 529,396`
   - 突破时刻击杀达标：`{ xianzun: 999, xianwang: 999, quasidi: 999 }`
   - 突破后状态：`finalRealmIndex: 29`、`finalPlayerLevel: 290,572,910`、`finalQilinLevel: 30,448,556`、`finalQilinXp: "73009246488203"`。

---

## 三、阶段 18.4 只读专项核查探针汇总

临时脚本均置于独立脑区临时目录 `scratch/`，生成并与正文逐项交叉核对：
- `realms.json` / `maps.json` / `quests.json` / `equipment.json` / `pets_talents.json` / `v11.json`：`E1` 全量静态数据盘点（30 境、123 图、63 任务、133 装备、162 使用链材料、3 宠、491 天赋条目、V11 资产统计）。
- `growth_combat_v2.json` / `special_zones.json`：`E3` 多样本（A/B/C/D）跨越 `Mod ON / Mod OFF` 全境界与全地图 TTK、存活耗时与断崖量化矩阵。
- `runtime_audit.json`：`E3 / E4` 在线 vs 离线 600s/3600s 同环境对照、R22/R23 Mod 冻结边界与原著红线标志验证。

---

## 四、明确未验证清单（`NOT_VERIFIED`）

依据审计严谨性要求，以下内容受限于纯后端只读沙盒环境，**尚未获得实机证据，严禁伪造**：
1. **`E5` 真实玩家长期连续多日手工操作数据**：如真实人类面对 2,997 次手点 R29 冷却、多天浏览 React 界面切换与长期记忆疲劳曲线的实证遥测日志（`NOT_VERIFIED`）。
2. **浏览器 DOM 渲染帧率与长列表性能**：Vite 构建正常且核心 TSX 组件静态检查通过，但未在真机无头浏览器驱动交互点击与长时间 DOM 内存驻留监测（`NOT_VERIFIED`）。
3. **跨版本旧存档多代连续线上热更真实样本**：仅依靠 `stage18_*` 测试中构造的旧版存档 JSON 回归迁移逻辑（`E2/E3`），未对玩家线上真实历史存档库做批量抽检（`NOT_VERIFIED`）。
