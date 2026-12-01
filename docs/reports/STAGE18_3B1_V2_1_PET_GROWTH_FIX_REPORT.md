# Stage 18.3-B-1-V2.1 宠物出战成长缺陷修复报告

> **项目**：《武道长生录》（Mod：`perfect_zhetian`）  
> **阶段**：Stage 18.3-B-1-V2.1  
> **分支**：`test/stage18-3b1-v2-real-progression`（`main` 未合并，保留在 `43960a3`）

---

## 一、实测缺陷根因定位

在修复前对完整宠物链路进行了全量源码审计（见 `src/game/types.ts`、`src/game/data/techniques.ts`、`src/game/systems/statsSystem.ts`、`src/game/systems/questSystem.ts`、`src/game/systems/combatSystem.ts`、`src/game/systems/offlineSystem.ts`、`src/game/systems/saveSystem.ts`、`src/App.tsx`）：

1. **数据结构完备但缺少成长写入路径**：`PetInstance`（`src/game/types.ts` L782–787）已定义 `{ id, level, xp, stageTier }`，`computeDerivedStats`（`src/game/systems/statsSystem.ts` L285–296）已按 `petScale = 1 + (petInst.level - 1) * 0.15 + (petInst.stageTier - 1) * 0.4` 放大出战灵兽属性。
2. **经验与升级函数完全缺失**：在线击杀结算 `handleMonsterDefeated`（`combatSystem.ts` L938）与离线结算 `calculateAndApplyOfflineProgress`（`offlineSystem.ts` L809）仅调用 `grantPlayerXp`，全仓不存在给 `state.pets.owned[state.pets.activePetId]` 增加经验、判定升级或结算溢出经验的函数。
3. **缺少正式出战切换接口与读档归一化**：`App.tsx` L3443 与 V2 Runner 均直接改写 `pets.activePetId`；`saveSystem.ts` L418 对 `data.pets` 未校验 `activePetId` 所有权合法性及 `xp / level / stageTier` 边界。

---

## 二、最小化生产修复方案

本阶段严格将生产代码修改限定在宠物经验获取、升级、出战同步与存档兼容链路，零修改 Boss 数值、防具属性、核心伤害/爆率公式、境界突破与 Mod 校准：

| 文件 | 变更内容 | 作用 |
|---|---|---|
| `src/game/systems/questSystem.ts` | 新增 `MAX_PET_LEVEL = 99`、`xpForPetLevel(level)`、`normalizePetsState(state)`、`setActivePet(state, petId)`、`grantActivePetXp(state, monsterXpPerKill, kills = 1)` | 统一宠物升级曲线、防超限溢出保护、正式出战/收回入口与读档清洗 |
| `src/game/systems/combatSystem.ts` | 在 `handleMonsterDefeated` 中紧随 `grantPlayerXp` 后调用 `grantActivePetXp(state, monster.xpReward, 1)` | 在线每击杀 1 只怪物，出战灵兽同步获得经验与跨级升级 |
| `src/game/systems/offlineSystem.ts` | 在 `calculateAndApplyOfflineProgress` 的 `kills > 0` 分支中紧随 `grantPlayerXp` 后调用 `grantActivePetXp(state, monster.xpReward, kills)` | 离线挂机击杀（普通怪、精英、单段/多段 Boss）与在线按 `kills` 精确 1:1 同口径获得灵兽经验 |
| `src/game/systems/saveSystem.ts` | 在 `parsePlainSaveJson` 调用 `normalizePetsState(merged)` | 兼容缺失 `xp / stageTier`、溢出 `xp`、无效 `activePetId` 或非法数值的旧存档/导入存档 |
| `src/App.tsx` | `onSelectPet` 改为调用正式 `setActivePet(d, petId)` | UI 切换出战/收回统一走校验同步入口 |

### 关键数值与边界设计

- **升级经验曲线**：`xpForPetLevel(level) = Math.floor(120 * Math.pow(lv, 1.65) + lv * 40)`（Lv.1 升 Lv.2 需 `160` XP）。
- **单次击杀灵兽经验**：`perKillXp = Math.max(1, Math.floor(monsterXpPerKill * 0.5))`，每次击杀授予 `kills * perKillXp`。
- **O(1) 封顶保护**：`MAX_PET_LEVEL = 99`，在终局 `1e22` XP 注入下最多循环 98 步并清零溢余 `xp = 0`，耗时 < 1 ms，无任何卡死风险。
- **未出战隔离**：仅 `state.pets.activePetId` 且存在 `state.pets.owned[activePetId]` 的灵兽获得经验；其余已拥有灵兽及收回状态均获 `0` XP。

---

## 三、PET-01 ～ PET-10 实测验证结果

所有测试均在 `src/game/stage18_3b1_v2_1.test.ts` 中通过真实在线/离线引擎驱动（详细数值见 `STAGE18_3B1_V2_1_PET_GROWTH_RESULTS.csv`）：

| 用例编号 | 验证项 | 实测结果 | 状态 |
|---|---|---|---|
| `PET-01` | 新获得灵兽初始化为 `Lv.1 / xp=0 / stageTier=1` | `pet_bamboo_hound` 在青竹山林 15 杀后自动解锁并出战，初始 `Lv.1 / xp=0` | PASS |
| `PET-02` | 出战状态下在线战斗稳定获得经验 | 连续 10 场在线击杀 `bamboo_wolf` 后 `Lv.1 -> Lv.2`，攻击 `+5` | PASS |
| `PET-03` | 经验达标升级、跨级溢出结算及 `MAX_PET_LEVEL` 封顶保护 | 12 杀 `crimson_beast` 升至 `Lv.2+`；`1e22` 终局经验安全封顶至 `Lv.99 / xp=0` | PASS |
| `PET-04` | 离线挂机结算后出战灵兽正确获得经验并升级 | 1 小时离线 `mine_rat`（3,104 杀）`pet_iron_ape` 由 `Lv.1 -> Lv.26 (xp=15437)`，攻击 `+270` | PASS |
| `PET-05` | 未出战与收回状态灵兽经验完全冻结 | 同时拥有 `pet_iron_ape` 与 `pet_flame_qilin` 时，后者保持 `Lv.1 / xp=0`；`setActivePet(s, null)` 后战斗 `xp` 保持 `0` 增量 | PASS |
| `PET-06` | `setActivePet` 非法拦截与收回/重新出战状态保留 | 未拥有 `pet_not_real` 拒绝出战（`ok: false`）；收回再重新出战完整保留 `Lv` 与 `xp` | PASS |
| `PET-07` | 干净 R20/R27 档案从零击杀 `crimson_demon_lord` 解锁 `pet_flame_qilin` -> `setActivePet` -> 挂机升级 | `owned: false -> true(Lv.1) -> active -> Lv.55 (xp=88835)` | PASS |
| `PET-08` | Mod ON / OFF 双环境隔离 | 原版与 `perfect_zhetian` Mod 均按 `50% monsterXpReward` 稳定升级，原版零 Mod 状态泄露 | PASS |
| `PET-09` | 灵兽升级真实提升面板并可在收回时正确回落 | 升级后 `atk / def / maxHp / cultivationRate / combatPower` 均提升；收回后同级对比面板正确下降 | PASS |
| `PET-10` | 加密存档导入导出与旧版存档字段归一化 | `exportSaveJson`/`importEncryptedSave` 精确保持 `Lv.55 / xp=71960`；缺 `xp/stageTier` 且 `activePetId='nonexistent_pet'` 的旧存档规范化为 `activePetId=null, xp=0, stageTier=1` | PASS |

---

## 四、历史 263 项与新增 10 项测试兼容结论

- 所有 256 项 B1-1/B1-2 历史测试及 7 项 V2 测试（含 `stage18_3b1.test.ts:684` 静态校验与 `stage18_3b1_v2.test.ts:93` 的 `P2` 快照校验）全部保持 `273/273 PASS`，未删改任何历史测试断言。
- 无头 Chrome Playwright 端到端冒烟验证确认 `灵兽图鉴` 页面正确渲染已升级的 `Lv.3 / Lv.1` 灵兽卡片，点击 `携带出战` / `取消出战` 切换 `setActivePet` 无任何 console/page error。
