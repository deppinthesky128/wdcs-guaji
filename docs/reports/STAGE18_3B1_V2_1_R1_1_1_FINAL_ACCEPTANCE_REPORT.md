# Stage 18.3-B-1-V2.1-R1.1.1 最终验收补充报告

> **阶段名称**：Stage 18.3-B-1-V2.1-R1.1.1（`activePetId` 异常类型防护 + `setActivePet(null)` 测试补齐）  
> **测试分支**：`test/stage18-3b1-v2-real-progression`  
> **R1.1 基线提交**：`5592a0bb25fcab51e1bc99916a861024117f779e`  
> **main 基线提交**：`43960a33fd0d981082d1d0d5ad960439d499cccc`（严格保持未改动、未合并）  
> **验收结论**：**PASS**

---

## 一、问题根因与修改前后行为差异

### 1.1 问题根因

在 R1.1 提交后的精细边界复核中，发现 [questSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts) 的两项细微不足：

1. **`normalizePetsState()` 对异常类型 `activePetId` 缺少显式字符串校验**：
   - 修改前代码为 `if (!state.pets.activePetId || !state.pets.owned[state.pets.activePetId]) { state.pets.activePetId = null; }`。
   - 当 `state.pets.activePetId` 被异常损坏为数组（例如 `['pet_iron_ape']`）或带有自定义 `toString()` 的对象时，在 JavaScript 中数组/对象为真值，且作为属性下标访问 `state.pets.owned[...]` 时会触发隐式字符串转换（`['pet_iron_ape'].toString() === 'pet_iron_ape'`）；若 `owned` 中恰好拥有 `pet_iron_ape`，该非法非字符串值会逃逸清理并继续保留在 `activePetId` 上。此外，原判断未防范 `Object.prototype` 原型属性名（如 `'toString'`），且对 `state.pets` / `state.pets.owned` / `rawPet` 自身为数组（`typeof [] === 'object'`）缺乏显式排斥。
2. **`setActivePet(state, null)` 撤回分支缺少直接专项测试**：
   - R1.1 报告已提及“撤回”闭环，而已有自动化测试中缺少直接以独立用例断言 `setActivePet(state, null)` 及其幂等性、以及合法宠物与 `owned` 对象完整保留的专项测试。

### 1.2 修改前后行为差异

| 场景 | 修改前（`5592a0b`） | 修改后（R1.1.1） |
|---|---|---|
| `activePetId = ['pet_iron_ape']`（且 `owned` 含 `pet_iron_ape`） | 隐式 `toString()` 命中 `owned['pet_iron_ape']`，数组保留在 `activePetId` | `typeof activePetId !== 'string'` 直接命中，清洗为 `null`，不改写或删除 `owned['pet_iron_ape']` |
| `activePetId` 为数字 / 普通对象 / `undefined` / `''` / `'toString'` | 部分非字符串对象或原型链键依赖真值或原型查找，行为不严谨 | 统一检查 `activePetId !== null && (typeof activePetId !== 'string' \|\| activePetId.length === 0 \|\| !hasOwnProperty(owned, activePetId) \|\| owned[activePetId].id !== activePetId \|\| !hasOwnProperty(PETS, activePetId))` 并清空为 `null` |
| `state.pets` / `state.pets.owned` / `rawPet` 为数组 | `typeof [] === 'object'` 未被截断 | 增加 `Array.isArray(...)` 防护，确保异常结构归一化为干净记录 |
| `setActivePet(state, null)` 撤回分支 | 生产代码已具备入口 `normalizePetsState(state)`、`activePetId = null` 与 `{ ok: true }` 返回，未改动生产代码 | 保持生产代码零冗余改动，新增 `T7`、`T8` 直接调用并断言 `activePetId === null`、重复撤回幂等且 `owned` 完整保留 |

---

## 二、测试与兼容性结论摘要

1. **`activePetId` 异常类型与非法值结果（T1–T5, T9）**：数组（`['pet_iron_ape']`）、数字（`123` / `0`）、普通对象及强制 `toString` 对象、不存在字符串 ID / 空串 / `Object.prototype` 键、以及 `owned` 键值与内部 `id` 不一致场景，经 `normalizePetsState()` 均 100% 清洗 `activePetId === null`（非自动切换、非隐式转型保留），重复归一化两次严格幂等，其它合法宠物数据完整保留。
2. **`setActivePet(state, null)` 撤回测试结果（T7, T8）**：直接调用 `setActivePet(state, null)` 返回 `{ ok: true }`、`activePetId === null`；连续 3 次重复调用保持 `{ ok: true }` 幂等无异常；`owned` 中所有宠物数量、等级、经验、`stageTier` 与 `id` 完全未变。
3. **合法宠物与旧存档兼容结果（T6, T10）**：合法出战宠物（`pet_flame_qilin` Lv.12 / xp=900 / stageTier=2）保持正常出战；缺少 `pets` 字段或缺少 `activePetId` / `stageTier` 的旧存档平滑补齐为 `{ activePetId: null, owned: ... }`，不丢失任何已有合法宠物数据。
4. **原著保护、V11 与 Mod 隔离回归**：随全量 `npm test` 基线 `284` 项完整重跑通过（含 `PET-08` `perfect_zhetian` Mod ON/OFF 隔离、Stage 18.3-A/B-1 原著终局保护与 V11 回归用例），未出现任何退化或跳过。

---

## 三、生产代码实际修改范围与冻结证明

通过 `git diff 5592a0bb25fcab51e1bc99916a861024117f779e -- src/` 核验：

- **唯一修改的生产文件**：`src/game/systems/questSystem.ts`（仅改动 `normalizePetsState()` 一处函数，共 `+17 / -5` 行；`setActivePet()` 经核查已满足 3.2 条全部要求，保持原样）。
- **新增测试文件与脚本登记**：`src/game/stage18_3b1_v2_1_r1_1_1.test.ts`、`package.json`（仅在 `"test"` 命令末尾追加新测试文件）。
- **冻结红线逐项零修改证明**：
  - `MAX_PET_LEVEL = 99`、`xpForPetLevel()` 公式、宠物击杀经验 50% 比例、Lv.99 满级封顶与溢余处理：`questSystem.ts` 对应行 **0 diff**。
  - `stageTier` 规则、`PETS` 基础属性及品质配置、`computeDerivedStats()` 宠物属性成长贡献、`grantActivePetXp()`、`checkAndGrantPets()`、在线/离线宠物经验发放：**0 diff**。
  - Boss 数值、B1-1/B1-2 装备与配方、全局战斗公式、R17 校准、R28/R29/祭道数值、突破门槛与掉率、V11 系统、原著保护规则与 Mod 开关隔离逻辑：**0 diff**。
  - R1 与 R1.1 历史报告（含 `.md` 与 `.csv`）：**0 修改 / 0 覆盖**。

---

## 四、全量验证结果汇总

| 检查项 | 命令 | 实测结果 |
|---|---|---|
| Lint | `npm run lint` | **PASS**（退出码 `0`） |
| TypeScript 类型检查 | `npx tsc --noEmit` | **PASS**（退出码 `0`） |
| 生产包构建 | `npm run build` | **PASS**（`1766 modules transformed`，`2.16s` 构建完成） |
| 全量测试集 | `npm test` | **294 / 294 PASS**（历史基线 `284` + R1.1.1 新增 `10`，`fail: 0`, `skipped: 0`, `cancelled: 0`, `todo: 0`, `duration_ms: 42337.50`） |
| 浏览器 E2E 冒烟 | `e2e_v2_1.py` | **E2E_V2_1_PASS**（UI 渲染、灵兽等级展示、`携带出战`/`取消出战` 切换、`0` 控制台与页面报错） |

---

## 五、停止声明

Stage 18.3-B-1-V2.1-R1.1.1 全部修订、专项测试与全量回归已收口于独立测试分支 `test/stage18-3b1-v2-real-progression`，`main` 分支保持 `43960a33fd0d981082d1d0d5ad960439d499cccc` 未合并、未改动、未部署、未同步 Pages，**已停止并等待用户人工验收。**
