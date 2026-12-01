# Stage 18.3-B-3-5-R2｜突破条件专项测试报告

- 专项测试文件：[`stage18_3b3_5_r2_realm_breakthrough.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r2_realm_breakthrough.test.ts)（用例 `B35-R2-01`、`B35-R2-02`）

---

## 1. 三项门槛边界实测（`0 / 1 / 998 / 999 / 1000`）

分别保持另外两类首领击杀数 `>= 999` 时，对每类首领单独测试 `[0, 1, 998, 999, 1000]`：

| 首领分类 | `0` | `1` | `998` | `999` | `1000` | 判定入口 |
|---|---|---|---|---|---|---|
| `xianzun`（仙尊级首领） | `met=false` / `can=false` | `met=false` / `can=false` | `met=false` / `can=false` | `met=true` / `can=true` | `met=true` / `can=true` | `checkBreakthroughRequirements()` |
| `xianwang`（仙王级首领） | `met=false` / `can=false` | `met=false` / `can=false` | `met=false` / `can=false` | `met=true` / `can=true` | `met=true` / `can=true` | `checkBreakthroughRequirements()` |
| `quasidi`（准仙帝级首领） | `met=false` / `can=false` | `met=false` / `can=false` | `met=false` / `can=false` | `met=true` / `can=true` | `met=true` / `can=true` | `checkBreakthroughRequirements()` |

---

## 2. 三项独立性矩阵测试（防三类合计误判）

| 测试场景 (`xianzun / xianwang / quasidi`) | 三类合计 | 期望 `canBreakthrough` | 实测结果 | 结论 |
|---|---:|---|---|---|
| `999 / 998 / 999` | `2,996` | `false` | `false` | **PASS**（仙王差 1 次阻断） |
| `999 / 999 / 998` | `2,996` | `false` | `false` | **PASS**（准仙帝差 1 次阻断） |
| `998 / 999 / 999` | `2,996` | `false` | `false` | **PASS**（仙尊差 1 次阻断） |
| `3000 / 0 / 0` | `3,000` | `false` | `false` | **PASS**（严防合计 >= 999 误通过） |
| `999 / 999 / 999` | `2,997` | `true` | `true` | **PASS** |
| `1000 / 1000 / 1000` | `3,000` | `true` | `true` | **PASS** |

---

## 3. 正式突破入口 `attemptRealmBreakthrough(state)` 验证结果（第 5.3 节 7 项全通）

1. **其余条件未满时（如 `cultivationXp = 100`）即使三类均 `999` 也阻断**：返回 `{ ok: false }`，`realmIndex` 保持 `28`，`cultivationXp` 与 `pill_immortal_emperor` 零扣除。
2. **三类均 `999` 且其余全部满足时成功突破**：`attemptRealmBreakthrough(passState)` 返回 `{ ok: true }`。
3. **境界跃迁精确**：`passState.realmIndex === 29`，扣减 `1e18` 修为与 `1` 颗 `pill_immortal_emperor`。
4. **Mod 锁定保持正确**：开启 Mod 的存档突破后 `getModToggleLockStatus(passState, 'perfect_zhetian', false).locked === true`，`MOD_TOGGLE_REALM_LOCK_CONFIG.lockAfterRealmIndex === 22`。
5. **奖励不重复发放 / 失败不错扣资源**：失败场景零资源变更；成功后属性点与境界唯一更新。
6. **重复调用幂等防护**：处于 `realmIndex === 29` 时再次调用 `attemptRealmBreakthrough(passState)` 返回 `{ ok: false }`，`realmIndex`、`cultivationXp`、`unspentAttrPoints` 均保持不变。
7. **R00–R28 回归零干扰**：断言 `REALMS[0..28].breakthroughReq.requiredBossCategoryKills === undefined`。
