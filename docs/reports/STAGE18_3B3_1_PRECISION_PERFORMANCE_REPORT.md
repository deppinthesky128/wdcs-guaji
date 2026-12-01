# Stage 18.3-B-3-1 BigInt 精度守恒、JSON/WDCS1 往返与性能实测报告 (`B31-06`)

> **测试数据来源**：[`STAGE18_3B3_1_PRECISION_PERF_RESULTS.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_1_PRECISION_PERF_RESULTS.csv)（由 [`stage18_3b3_1_pet_bigint.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_1_pet_bigint.test.ts) 全量实测输出）

---

## 一、超大数精度守恒测试结果 (`1e15` ~ `1e40`)

在 IEEE-754 双精度 `Number` 下，任何大于 `Number.MAX_SAFE_INTEGER`（`9,007,199,254,740,991 ≈ 9.007e15`）的经验存量都会丢失个位精度（如 `1e30 + 1 === 1e30`）。升级为 `BigInt` 架构后，五个量级全部实测通过（**5 / 5 PASS**）：

| 用例 | 量级 | 验证操作序列 | 期望十进制（`base + 1n`） | 实测 `WDCS1.` 往返解密后读取 | `+1n` 非相等守恒 | `+1e8n / +1e12n` 加减守恒 | 纯 JSON 精确往返 | `WDCS1.` 密文精确往返 |
|---|---|---|---|---|---|---|---|---|
| `PREC-1E15` | `1e15` | `1e15 + 1 + 1e8 + 1e12` → 逆扣减归位 | `1000000000000001` | `1000000000000001` | `true` | `true` | `true` | `true` |
| `PREC-1E20` | `1e20` | `1e20 + 1 + 1e8 + 1e12` → 逆扣减归位 | `100000000000000000001` | `100000000000000000001` | `true` | `true` | `true` | `true` |
| `PREC-1E26` | `1e26` | `1e26 + 1 + 1e8 + 1e12` → 逆扣减归位 | `100000000000000000000000001` | `100000000000000000000000001` | `true` | `true` | `true` | `true` |
| `PREC-1E30` | `1e30` | `1e30 + 1 + 1e8 + 1e12` → 逆扣减归位 | `1000000000000000000000000000001` | `1000000000000000000000000000001` | `true` | `true` | `true` | `true` |
| `PREC-1E40` | `1e40` | `1e40 + 1 + 1e8 + 1e12` → 逆扣减归位 | `10000000000000000000000000000000000000001` | `10000000000000000000000000000000000000001` | `true` | `true` | `true` | `true` |

说明：
1. 在 `1e30n` 与 `1e40n` 存量下，`addPetXp(pet, 1n)` 后 `pet.xp !== base` 与 `(next - base) === 1n` 严格成立，`comparePetXp` 可稳定区分仅差 `1n` 的经验状态。
2. 序列化通道 `serializeGameStateToJson` 与 `WDCS1.` 加密/解密后字段均为纯十进制字符串，零科学计数法、零 `Number` 中转精度损失。
3. 当主动向 `MAX_PET_XP_BIGINT`（`10^60`）继续注入经验时，`addPetXp` 触发防溢出保护并返回 `clamped = true`。

---

## 二、万次以上高频计算与序列化性能实测

测试环境：当前工程 Node 22 + `tsx` 运行环境（单线程高频循环实测，数据源自 [`STAGE18_3B3_1_PRECISION_PERF_RESULTS.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_1_PRECISION_PERF_RESULTS.csv)）：

| 基准项 | 量级/场景 | 操作次数 | 实测耗时 (`ms`) | 实测吞吐 (`ops/sec`) | 结果校验 |
|---|---|---:|---:|---:|---|
| `PERF-ADD-50K` | `1e30n` 存量连续 `+1n` | `50,000` | `18.873 ms` | `2,649,255 ops/s` | 精确等于 `10^30 + 50000` (`PASS`) |
| `PERF-SERDES-20K` | `1e30n + 50000` 连续十进制序列化/反序列化 | `20,000` | `19.809 ms` | `1,009,648 ops/s` | 末次往返与原值严格全等 (`PASS`) |
| `PERF-GRANT-10K` | `grantActivePetXp(st, 2000, 1)` 含 `Lv.1 → Lv.99` 升级及封顶 | `10,000` | `16.322 ms` | `612,664 ops/s` | 正确抵达 `Lv.99` 归零封顶 (`PASS`) |

> 即使在 `1e30` 量级超大 `BigInt` 存量下，高频累加超过 **264 万次/秒**，十进制字符串序列化/反序列化往返超过 **100 万次/秒**，完全满足后续 B-3-2 动态等级上限与大规模追赶结算的性能需要。

---

## 三、全量工程验证汇总

| 验证项 | 命令 / 方式 | 实测结果 |
|---|---|---|
| TypeScript 类型检查 | `npm run lint` (`tsc --noEmit`) | 退出码 `0`（零类型错误） |
| 全量单元测试套件（12 份测试文件） | `npm test` | **`307 / 307` 通过**（`0` 失败、`0` 跳过、总耗时 `44.43s`） |
| 生产打包构建 | `npm run build` (`vite build`) | 成功产出（`1767` 模块、`dist/index.html` 与 JS/CSS 资源无报错） |
| 真实浏览器 Chrome Headless E2E | `vite preview` + `/usr/bin/google-chrome` CDP | 通过（旧版 `localStorage` 存档自迁移为 `petXpFormatVersion=1` + 十进制字符串 `WDCS1.` 密文，灵兽面板准确显示 `Lv.3`/`Lv.20` 与经验，`0` 运行时异常、`0` console error） |

---

## 四、B31 上游边界与阶段验收结论

- **上游 `MonsterDefinition.xpReward: number` 边界重申**：本阶段已确保进入宠物经验系统的任意整数在 `BigInt` 存储、加减比较、JSON 与 `WDCS1.` 往返过程中绝对无损；对于 R29 `beyond_dao_4..10`（`1.6777216e+22`）及特型 Boss 等超过 `Number.MAX_SAFE_INTEGER` 的上游怪物 `xpReward: number` 字段，进入 `Math.floor(monsterXpPerKill * 0.5)` 前仍受 JS `Number` 自身精度位数限制，该上游调整按规划留待 **B-3-2 / B-3-4**。
- **阶段验收结论**：**`PASS`**（可基于本 `BigInt` 基础设施与十进制持久化机制进入 Stage 18.3-B-3-2 审核流程）。
