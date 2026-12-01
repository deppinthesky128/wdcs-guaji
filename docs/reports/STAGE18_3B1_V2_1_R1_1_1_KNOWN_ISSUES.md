# Stage 18.3-B-1-V2.1-R1.1.1 已知问题与诚实边界登记册

> **阶段**：Stage 18.3-B-1-V2.1-R1.1.1  
> **原则**：只做最小 `activePetId` 类型防御与 `setActivePet(null)` 测试补全；冻结期发现的任何范围外问题仅登记不顺手修改。

---

## 一、R1.1.1 已闭环修正与补证项

| 编号 | 事项 | 对应文件 | 处理说明 |
|---|---|---|---|
| `R1.1.1-FIX-01` | `normalizePetsState()` 对非字符串 `activePetId` 与异常结构缺少显式类型校验 | `src/game/systems/questSystem.ts` (`normalizePetsState`) | 修复此前依赖 `!state.pets.activePetId \|\| !state.pets.owned[state.pets.activePetId]` 时，数组 `['pet_iron_ape']` 或伪 `toString` 对象可通过隐式转型命中有效 `owned` 键的问题；同时显式校验 `hasOwnProperty`、`Array.isArray` 与 `activePetId.length > 0`。 |
| `R1.1.1-TEST-01` | 缺少直接调用 `setActivePet(state, null)` 的独立撤回与幂等测试 | `src/game/stage18_3b1_v2_1_r1_1_1.test.ts`（`T1`–`T10`） | 经源码审阅 `setActivePet()` 已包含入口 `normalizePetsState()` 及合法 `null` 撤回逻辑，未改动生产函数；新增 `T7`、`T8` 直接调用并验证撤回、保留 `owned` 与多次幂等，并同步验证 `T1`–`T6`、`T9`–`T10`。 |

---

## 二、既有已知问题与剩余风险追踪（延续自 R1 / R1.1）

| 编号 | 问题名称 | 状态 | 源码位置 | 详细描述与影响范围 |
|---|---|---|---|---|
| `KI-01` | R00 全程开启 `perfect_zhetian` Mod 的全局校准壁垒 | 维持未改动（超出范围） | `src/game/data/globalBalanceData.ts`；`src/game/systems/modSystem.ts` | 从 R00 全程开 Mod 在 R2→R3 会遇到强化版 `bandit_chief`；不影响 R27 之后及 R28 B1-2 与 Q1–Q10 验收。 |
| `KI-02` | 在线与离线战斗过程遥测及 RNG 消耗差异 | 维持 `OUTCOME_ONLY` | `src/game/systems/combatSystem.ts`；`src/game/systems/offlineSystem.ts` | 在线按 0.05s 步进消费 RNG，离线按击杀统计模型消费 RNG；胜负与单杀宠物经验同种子一致，继续维持透明标注。 |
| `KI-03` | 跨地图移动缺乏统一引擎级 `travelToMap` 包装函数 | 维持未改动（非本轮 scope） | `src/App.tsx`；`src/game/stage18_3b1_v2_runner.ts` | UI 与 Runner 各自串联解锁校验、停挂与切换逻辑，留待非冻结期专项重构。 |
| `KI-04` | 高境界 Boss 经验造成宠物快速到达 `Lv.99` | **冻结期保留（待后续策划）** | `src/game/systems/questSystem.ts` (`MAX_PET_LEVEL = 99`, `grantActivePetXp`)；`PET_SYSTEM_FUTURE_DEVELOPMENT_ANCHOR.md` | R28 击杀经验按 `0.5` 给予出战灵兽可直接超过 `8,874,257 XP` 直达 `Lv.99`。遵照冻结决策不修改数值/比例/上限。 |
| `KI-05` | 离线/全链路事件中部分次要非目标物品与内部计数未逐一拆行 | 维持台账透明披露 | `src/game/stage18_3b1_v2_1_r1.test.ts` (`R1-LEDGER-01`) | 对 13 个关注物品、灵石及铜钱实现 100% 守恒；宗门贡献、成长 XP 槽位与随机副产物按既有设计通过哈希与附注追踪。 |
