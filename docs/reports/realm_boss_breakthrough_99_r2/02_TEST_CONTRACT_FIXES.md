# Stage 18.7-R2｜测试契约整改明细对照（前后差异与覆盖说明）

## 1. 修改文件范围统计

- **唯一改动文件**：[stage18_3b3_5_r2_realm_breakthrough.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r2_realm_breakthrough.test.ts)
- **前置 `R1` 时原有变更**：在 `buildReadyPreR29State` 夹具补全 `zhenxian/jinxian/taiyi/daluo: 0`（4 行）。
- **本阶段 `R2` 新增整改**：引入 `ALL_BOSS_CATEGORIES`，对 `B35-R2-01` 与 `B35-R2-03` 中 3 处过期断言进行了契约升级与边界补强；**未删除、未跳过（`skip`/`todo`）、未放宽任何断言精度**。

---

## 2. 三处断言逐项对照

### 2.1 第一处：境界门槛分组断言（`B35-R2-01`）

- **原测试意图**：校验 `R29` 新增 `999x3` 要求的同时，验证其余境界门槛未被误改。
- **旧断言失效原因**：第 `298–304` 行写死 `for (let i = 0; i < 29; i++) assert.equal(REALMS[i].breakthroughReq.requiredBossCategoryKills, undefined)`，随着 Stage 18.7 为 `R23–R28` 新增 99 次对应境界首领要求，循环到 `i = 23` 时报错 `zhenxian: 99 !== undefined`。
- **整改前代码（原行号 297–304）**：
  ```ts
  for (let i = 0; i < 29; i++) {
    assert.equal(
      REALMS[i].breakthroughReq.requiredBossCategoryKills,
      undefined,
      `Realm R${i} must not define requiredBossCategoryKills`
    );
  }
  ```
- **整改后代码（新行号 297–328）**：
  1. `for (let i = 0; i <= 22; i++)` 严格验证 `R00–R22` 未定义 `requiredBossCategoryKills`。
  2. 通过 `expectedR23ToR28` 分组表精确使用 `assert.deepEqual` 验证：`R23: { zhenxian: 99 }`、`R24: { jinxian: 99 }`、`R25: { taiyi: 99 }`、`R26: { daluo: 99 }`、`R27: { xianzun: 99 }`、`R28: { xianwang: 99 }`。
  3. 同步验证 `R23–R28` 原有的 `cultivationXp`、`requiredItems`、`trialBossId` 与 `requiredSkills`（`R24/R26/R27/R28`）均完整保留；`R29` 的 `999x3` 与既有全部门槛继续严格校验（未放宽）。
- **实测状态**：`B35-R2-01` **PASS**（整改前 FAIL -> 整改后 PASS，耗时 `2.65ms`）。

---

### 2.2 第二处：存档读取 10 分类完整性断言（`B35-R2-03` §6.1）

- **原测试意图**：校验低于 `999` 的计数在 `serializeGameStateToJson` + `parseSaveJson` 往返后精确保持且仍阻断 `R29` 突破。
- **旧断言失效原因**：原第 `447–454` 行使用仅含 6 键的对象字面量做 `assert.deepEqual(parsedLow.bossCategoryKills, ...)`，但 `parseSaveJson` 现已通过 `migrateBossCategoryKillsFromCodex` 稳定规范化输出全 10 个 `BossCategory` 键。
- **整改后增强覆盖（新行号 469–502）**：
  1. 使用包含完整 10 键的 `assert.deepEqual`（`zhenxian: 0, jinxian: 0, taiyi: 0, daluo: 0, xianzun: 10, xianwang: 100, quasidi: 500, xiandi: 0, jidao: 0, beyond_jidao: 0`）。
  2. 额外断言键集合精确等于 `ALL_BOSS_CATEGORIES`（无未知键遗留或漏键）。
  3. 逐值验证 `typeof val === 'number' && Number.isSafeInteger(val) && val >= 0`。
  4. 补充“含 `codex.monsters` 回填（`exotic_supreme_projection: 12`, `end_xianzun_1: 25`）-> `zhenxian=12`, `xianzun=max(10, 25)=25`, `xianwang=100` 保留更高值 -> 二次解析完全一致（幂等）”。
- **实测状态**：与 §6.4 共同组成 `B35-R2-03` **PASS**。

---

### 2.3 第三处：极老档与混合脏数据迁移断言（`B35-R2-03` §6.4）

- **原测试意图**：校验缺失 `bossCategoryKills` 字段的老档经 `parseSaveJson` 后安全初始化，不丢档或崩溃。
- **旧断言失效原因**：原第 `502–509` 行同样硬编码了旧 6 键全 0 对象与 10 键迁移结果做 `assert.deepEqual`。
- **整改后增强覆盖（新行号 545–631）**：
  1. 缺失整块 `bossCategoryKills` 的极老档精确断言初始化为完整 10 键全 `0`。
  2. 新增混合部分字段 + 脏值 + 图鉴混杂老档（`LegacyR22`）：
     - 验证缺失键（`quasidi/xiandi/jidao/beyond_jidao`）自动补 `0`，未知历史键 `unknown_obsolete_key` 被剥离；
     - 验证既有合法更高计数（`xianzun: 105` > 图鉴 `12`）不被降级或错误叠加，保持 `105`；
     - 验证合法图鉴首领回填（`anlan_projection: 30` -> `zhenxian: 30`；`end_xianwang_1: 45` -> `xianwang: 45`）；
     - 验证普通怪（`bamboo_rabbit: 500`）与未分类原版 Boss（`xiangu_war_remnant: 77`）不被计入任何分类；
     - 验证负数（`-99`）、字符串（`'bad_val'`）、`NaN` 清洗为 `0`，小数（`12.9`）取整为 `12`；并在无图鉴老档中单独验证 `zhenxian: -999` 归 `0` 且配合丹药与修为仍无法通过 `R22 -> R23` 突破校验；
     - 验证 `migRich2` 二次迁移与 `migRich1` 完全一致（严格幂等）；
     - 验证 Pet `BigInt` 经验（`90071992547409931234n > MAX_SAFE_INTEGER`）在解析与加密导出/导入往返中保持精确 `bigint` 类型与数值一致性。
- **实测状态**：`B35-R2-03` **PASS**（整改前 FAIL -> 整改后 PASS，耗时 `307.51ms`）。
