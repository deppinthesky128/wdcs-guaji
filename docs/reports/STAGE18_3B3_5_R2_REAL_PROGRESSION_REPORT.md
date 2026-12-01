# Stage 18.3-B-3-5-R2｜R28→R29 真实合法成长路径验证报告

- 实测脚本：[`stage18_3b3_5_r2_realm_breakthrough.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r2_realm_breakthrough.test.ts)（`B35-R2-04`）
- 击杀账本：[`STAGE18_3B3_5_R2_REAL_KILL_LEDGER.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_R2_REAL_KILL_LEDGER.csv)（共 **`2,965` 笔** 事件记录 + `1` 行表头）
- 证据等级：**`REAL_GAMEPLAY_PROGRESSION`**（全程零状态注入、零 HP/Qi 战前重置夹具、零绕过冷却）

---

## 1. 起点来源与无注入纪律审计

1. **纯正合法起点**：从 `createInitialGameState`（Lv.1）运行既有官方时序链路 [`runStage18_3b1_V2RealProgression`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_v2_runner.ts) 推进至 **`P7`（R28 准仙帝 Q10 通关状态，`realmIndex = 28`）**。
   - `P7` 已自然解锁 `endgame_xianzun_domain`、`endgame_xianwang_domain`、`endgame_quasidi_domain`；
   - `P7` 起点自然积累的首领分类击杀计数为：`xianzun = 10`、`xianwang = 10`、`quasidi = 15`。
2. **严格禁止项核查**：全程**零直接改写** `realmIndex`、`level`、`xp`、`baseAttributes`、`bossCategoryKills`、`defeatedBosses`、`unlockedTitles`、`activeTitle`、`sect`、`tenFiends`、`pets`、`inventory`、`skills`；亦**未使用** `R1` 中的战前强制置满 `currentHp/currentQi` 测试夹具（角色凭借 `P7` 合法属性与自然掉落装备直接 0.35s 速胜，偶发掉血仅通过正式 `startCultivatingActivity + calculateAndApplyOfflineProgress(60s)` 休息恢复）。

---

## 2. 999 × 3 首领真实击杀与冷却处理实测

### 2.1 离线冷却与单次击杀验证（`OFFLINE` 样本 3 笔）

- 在 `P7` 独立克隆体上，分别对 `end_xianzun_1`、`end_xianwang_1`、`end_quasidi_1` 调用 `startCombatActivity + calculateAndApplyOfflineProgress(3600s)`：
  - **单次结算严格 `kills === 1`**（遵循 `effRespawnSec >= 60` 单杀上限规则），对应 `bossCategoryKills` 精准 `+1`；
  - 击杀后立即验证 `checkBossAvailability(offClone, mob, Date.now()).available === false`（剩余冷却 `>= 5399s`），`startCombatActivity` 返回 `ok=false`，紧接着再次调用离线结算 `kills === 0`。

### 2.2 在线轮转波次击杀主链（`ONLINE` `2,962` 笔，合计达标 `999 / 999 / 999`）

- 从 `P7` 起点（`xianzun=10, xianwang=10, quasidi=15`）起，按 3 域 30 尊首领（`end_xianzun_1..10`、`end_xianwang_1..10`、`end_quasidi_1..10`）波次轮转执行真实 `startCombatActivity() -> tickCombat() -> handleMonsterDefeated()`：
  - 新增在线真杀 **`989`（xianzun）+ `989`（xianwang）+ `984`（quasidi）= `2,962` 笔**，使总计数精准达到 **`xianzun = 999`、`xianwang = 999`、`quasidi = 999`**；
  - **冷却尊重与透明披露**：每轮击杀后均校验 `state.bossRespawns[bossId] > Date.now()` 且刚击杀后立刻重入必被 `checkBossAvailability` 拒绝（`available: false`）；绝不置零、不删除、不篡改 `bossRespawns`。在 30 尊首领全部进入 `5,400s` 冷却后，测试使用单调递增虚拟时钟（`mock.method(Date, 'now')` 推进 `5,402s` / 轮）模拟玩家真实离线等待自然冷却经过，共历经 **`99` 波次、累计真实冷却等待时长 `529,396s`（约 `147.05` 游戏小时 / `6.13` 游戏日）**，而非物理阻塞测试进程 `147` 小时。

---

## 3. R29 突破前完整条件审计与突破实证

三类击杀均达到 `999` 后，仅经由官方采集/仙道挂机/炼丹炼器/闭关修炼/`corpse_emperor_remnant` 试炼击杀与正式 `unlockTalent()`（此时 `tal_base_uex_primordial_origin` 因 `quasidi = 999 >= 100` 自然解锁）完成全部前置检查：

| 审计指标 | 突破前实测值 | 突破后实测值 |
|---|---|---|
| `realmIndex` | `28`（准仙帝） | **`29`（仙帝 / `ascend_immortal_emperor`）** |
| `bossCategoryKills` | `{ xianzun: 999, xianwang: 999, quasidi: 999 }` | `{ xianzun: 999, xianwang: 999, quasidi: 999 }` |
| `checkBreakthroughRequirements` | **`canBreakthrough = true`（全部达标）** | `isMaxRealm = true` |
| `attemptRealmBreakthrough()` | 调用前待破境 | **`{ ok: true, newRealmName: '仙帝' }`（重复调用返回 `ok=false`）** |
| 状态哈希 (`hashCoreState`) | `bb12bd1201d37f46` | **`54b556d79d32a946`**（确认状态真实演化） |
| Mod 冻结状态 | `locked = true` | **`locked = true`（未被篡改）** |
