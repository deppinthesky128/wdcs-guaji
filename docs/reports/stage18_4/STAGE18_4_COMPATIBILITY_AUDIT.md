# Stage 18.4｜兼容性、Mod 隔离与原著红线审计报告（Compatibility & Isolation Audit）

- **权威数据源**：[`modSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSystem.ts)、[`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts)、[`saveSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts)、[`aboveHeavensSystemsData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/aboveHeavensSystemsData.ts)
- **证据等级**：静态逻辑核验 `E1` + 自动化单元测试 `E2` + 运行时跨状态探针 `E3`

---

## 一、原版与 Mod（`perfect_zhetian`）全周期隔离审计

1. **Mod 开启 vs 关闭双轨解析机制**：
   - 通过 [`getDisplayMonster`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSystem.ts)、`getDisplayMap`、`getDisplayItem` 与 `isModEnabled(state, 'perfect_zhetian')` 动态区分原版与 Mod 内容。
   - **已证实隔离完好项（E2 / E3）**：
     - Mod OFF 下调用 `getDisplayMonster` 严格等于 `MONSTERS[id]`（例如 `baiduan_ancient_beast` Vanilla 为 `4,400,000 HP`，Mod ON 下动态校准为 `378,000,000 HP`；`beyond_dao_2` Mod ON 名为「诡异源主·无始」，Mod OFF 名为「诡异源主·玄初」）。
     - 在 `realmIndex <= 22`（真仙及以下）时，玩家切换开关合法且动态生效，`modToggleLocked === false`。
2. **`realmIndex >= 23` 永久冻结规则验证（E2 / E3）**：
   - [`MOD_TOGGLE_REALM_LOCK_CONFIG`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSystem.ts)、[`freezeModRealmStatusOnBreakthrough`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSystem.ts)、[`normalizeModRealmFreezeState`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSystem.ts) 严格执行边界锁定：
     - 实测探针验证：`r22Toggleable = true`；突破至 `R23`（金仙）时，关闭状态触发 `frozen_disabled`（`r23DisabledLocked = true`），开启状态触发 `frozen_enabled`（`r23EnabledLocked = true`），此后无论前端点击或读档归一化均无法篡改 Mod 状态。
3. **跨轨遗留风险提示（P1 / ISSUE-06）**：
   - 虽然 Mod OFF 在数据结构上与 Mod ON 完美隔离，但原版 R23–R26 未享受全局平顺校准，导致 **原版未开 Mod 的玩家在 R23（金仙）起出现数值被原本 Monster 白字压死的问题**（Sample B/C 在 `zhetian_forbidden_zones` 与 `sea_of_realms` 全败，见 [STAGE18_4_COMBAT_AUDIT.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/stage18_4/STAGE18_4_COMBAT_AUDIT.md)）。

---

## 二、V1–V11 卷边界与原著核心设定红线核查

经 `runtime_audit.json` 与 `stage18_3b1.test.ts` / `stage18_3b3_5_r1_real_progression.test.ts` 全套检测：

| 红线校验项 | 运行时检测值 | 含义与判定 | 证据等级 |
|---|---|---|---|
| `seaAboveHeavensSealed` | `true` | V9 界海篇绝不提前剧透或开启上苍之上主源内容 | E2 / E3 |
| `ualAboveHeavensSealed` | `true` | V10 终极古地边界严格封印上苍之上越界通道 | E2 / E3 |
| `ualCoreDeepSealed` | `true` | V10 终极古地核心深层区保持未擅自放开 | E2 / E3 |
| `ualPlayerReplacesShiHao` | `false` | 严守“玩家不取代荒天帝/石昊主角位”的原著设定红线 | E2 / E3 |
| `v11CanonUntouched` | `true` | V11 仅围绕源头外域映照、局部封印与防侵蚀展开，不破坏荒天帝上苍正史 | E2 / E3 |
| `v11_boss_source_reflection` HP | `1e15` (1000T) | V11 主线终章首领锚点完好且受保护 | E2 / E3 |
| `v11_boss_beginningless_shadow` HP | `5e15` (5000T) | V11 隐藏极境挑战首领锚点完好且受保护 | E2 / E3 |

---

## 三、V11 系统机制独立性与存档结构兼容性

1. **V11 侵蚀与淬炼硬上限**：[`aboveHeavensSystemsData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/aboveHeavensSystemsData.ts) 将深层侵蚀值限定在 `0–100`、触发惩罚阈值 `80`、战后保底回落保留 `68`、五路淬炼防侵蚀抗性硬上限锁在 `50%`，在线与离线模拟遵循完全一致的状态机递推，不会外泄污染 V1–V10。
2. **存档与多模组字段迁移兼容性（E2）**：
   - [`saveSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts) 维护 `CURRENT_SAVE_VERSION = 2`、`CURRENT_MOD_SCHEMA_VERSION` 与 `CURRENT_PET_XP_FORMAT_VERSION`；
   - 通过 [`migrateGameStateModSchema`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSaveMigration.ts)、`normalizePetsState`（含 BigInt 十进制字符串校验 `validatePetXpPersistence`）、`normalizeDaoTreeState` 与 `normalizeModRealmFreezeState`，老版本存档读入可平滑补齐 V1–V11、309 道树与宠物 BigInt 字段且自带加密 Token 校验。
