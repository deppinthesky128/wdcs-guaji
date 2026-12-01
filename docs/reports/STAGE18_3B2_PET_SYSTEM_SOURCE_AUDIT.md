# Stage 18.3-B-2 现行宠物系统源码与调用链审计报告

> **基线分支**：`test/stage18-3b1-v2-real-progression`（`4800d9a133917d59302c19e91a3363ea0a75ef9d`）  
> **审计模式**：100% 只读源码实查（零生产代码修改）

---

## 一、源码结构与任务书描述差异说明

按任务书第十一节要求，如实记录实际源码与任务书示例路径的差异：

1. **宠物目录文件位置**：任务书提及 `src/game/data/pets.ts`，经仓库全量扫描，该文件**不存在**；全部灵兽静态目录 [`PETS`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/techniques.ts#L654-L685) 实际定义于 [`src/game/data/techniques.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/techniques.ts#L654-L685) 第 654–685 行。
2. **合法玩家终局等级量级**：任务书示例给出了 `100 / 1,000 / 10,000 / 35,000`，而经 [`STAGE18_3B1_V2_STAGE_SNAPSHOTS.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B1_V2_STAGE_SNAPSHOTS.csv) 与 [`computeBatchPlayerLevelUp`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/skillSystem.ts#L168-L238) 实测，合法流程 R27 入口即达 `Lv.34,682`，R28 Q10 毕业达 **`Lv.3,349,515`**，R29 仙帝/祭道/超脱源海可达 **`Lv.8.42e6 ~ Lv.4.17e7+`**。因此宠物曲线与性能设计必须覆盖 `10^7 ~ 10^8` 级人物等级。

---

## 二、十大核心审计项逐一核实

### 1. 当前宠物经验公式
- 定义位置：[`questSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L164-L169) L164–169
- 常量与公式：
  - `export const MAX_PET_LEVEL = 99;`
  - `xpForPetLevel(level)`:
    ```ts
    const lv = Math.max(1, Math.min(MAX_PET_LEVEL, Math.floor(Number.isFinite(level) ? level : 1)));
    return Math.floor(120 * Math.pow(lv, 1.65) + lv * 40);
    ```
- 代码实算核验：
  - `xpForPetLevel(1) = 160`（Lv.1→2）
  - `xpForPetLevel(98) = 235,501`（Lv.98→99）
  - `xpForPetLevel(99) = 239,453`（因 `MAX_PET_LEVEL = 99` 封顶而不被消耗）
  - `Lv.1 → Lv.99` 精确累计经验：$\sum_{L=1}^{98} \text{xpForPetLevel}(L) = \mathbf{8,874,257}$ XP（与任务书核验一致）。

### 2. 当前宠物升级逻辑与循环风险
- 实现位置：[`grantActivePetXp`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L312-L326) L312–326 及 [`normalizePetsState`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L205-L217) L205–217。
- 逻辑特征：目前使用 `while (pet.level < MAX_PET_LEVEL)` 逐级循环扣减升级。在 `MAX_PET_LEVEL = 99` 时最多循环 98 次；**若取消 99 级上限而保留逐级 `while` 循环，R28–R29 每次击杀升级 10 万～4,000 万级时将触发严重主线程卡顿（实测 `1→3,500,000` 逐级循环单次耗时 `427.72 ms`）**。

### 3. 在线经验发放入口
- 调用位置：[`combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L939-L940) L939–940（在每次击败怪物结算 `grantPlayerXp` 后立即执行）：
  ```ts
  grantPlayerXp(state, monster.xpReward);
  grantActivePetXp(state, monster.xpReward, 1);
  ```
- 比例公式（[`questSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L301-L302) L301–302）：
  `perKillXp = Math.max(1, Math.floor(monsterXpPerKill * 0.5))`（怪物单杀经验的 50%，最低 1）。

### 4. 离线经验发放入口
- 调用位置：[`offlineSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts#L810-L811) L810–811：
  ```ts
  grantPlayerXp(state, xpGained);
  grantActivePetXp(state, monster.xpReward, kills);
  ```
- 在线与离线**共用同一入口函数 `grantActivePetXp`**，但传参方式为 `(monsterXpPerKill, kills)`，单杀经验取整再乘 `kills`，避免累计误差导致在线/离线不一致。
- 采矿、采药、伐木、打坐、炼丹、锻造及任务奖励均不调用 `grantActivePetXp`。

### 5. 已拥有宠物与出战宠物的经验关系
- `grantActivePetXp`（[`questSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L269-L273) L269–273）严格只读取 `state.pets?.activePetId` 并校验 `state.pets?.owned?.[activeId]` 与 `PETS[activeId]`。
- 当前仅**唯一出战宠物**获得经验；`owned` 中其余未出战替补宠物（目前全图鉴共 3 只：`pet_bamboo_hound`、`pet_iron_ape`、`pet_flame_qilin`）获得 **0** 经验；撤回（`activePetId === null`）时全员获得 **0** 经验。

### 6. 宠物等级与属性的关系
- 属性计算位于 [`statsSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/statsSystem.ts#L285-L296) L285–296 及 [`combatSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts#L873-L877) L873–877：
  - 仅出战宠物提供加成（替补宠物不叠加属性）。
  - 缩放系数：`const petScale = 1 + (petInst.level - 1) * 0.15 + (petInst.stageTier - 1) * 0.4;`
  - 参与放大项：`atk`、`def`、`maxHp`（`Math.round(base * petScale)`）及 `cultivationMult *= (1 + baseBonuses.cultivationPct * petScale)`。
  - **固定不随等级缩放项**：`dropRatePct` 直接读取 `petDef.baseBonuses.dropRatePct`（`8% / 12% / 20%`）。
- **高风险发现**：若取消 `MAX_PET_LEVEL = 99` 且保持 `cultivationMult` 线性放大公式不变，在 R28 `Lv.3,349,515` 时 `pet_flame_qilin` 的修炼速度倍率将放大至 **`125,607×`**，必须作为核心策划风险单独警示。

### 7. 当前等级上限与溢出经验处理方式
- `normalizePetsState` L214–217 与 `grantActivePetXp` L295–299、L323–326 均强制：
  - 达到 `MAX_PET_LEVEL = 99` 后 `pet.level = 99; pet.xp = 0;`，且后续击杀直接提前返回 `{ xpGained: 0, levelsGained: 0 }`，**全部溢出经验被丢弃/清零**（不满足“动态上限 + 永久保留溢出经验”新策划要求）。

### 8. 人物升级事件与宠物追赶检查
- [`grantPlayerXp`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L31-L53) L31–53 调用 `computeBatchPlayerLevelUp` 完成人物批量升级后，仅发放属性点、恢复满血满气并写日志，**当前完全没有任何宠物追赶检查入口**。
- 未来实施时必须在 `grantPlayerXp`（含任何 `levelsGained > 0` 路径）中挂接追赶检查，且离线/在线因为共用 `grantPlayerXp` 可自动保持统一。

### 9. 存档兼容逻辑
- [`saveSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L549-L550) `parsePlainSaveJson` 调用 `normalizePetsState(merged)`。
- 当前 `normalizePetsState`（经 R1.1 与 R1.1.1 加固后）已具备：
  - 缺失/非法 `pets` / `owned` 自动重建；
  - `owned` 键名与内部 `rawPet.id` 及 `PETS[key]` 严格一致性校验（不匹配直接清除）；
  - 非字符串 / 数组 / 对象 / 悬挂 `activePetId` 清零为 `null`；
  - 对缺失 `xp` / `stageTier` 的旧存档自动补齐默认值；
  - **注意**：当前会把超过 99 级的数值截断至 99 并把 `xp` 归零，实施新规则时需改为依据 `state.level` 动态上限与保留溢出 `xp`。

### 10. 多宠物状态管理与图鉴
- `GameState.pets = { activePetId: string | null; owned: Record<string, PetInstance> }`。
- 获取入口 [`checkAndGrantPets`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L142-L162) L142–162 在击杀后检查解锁 3 只灵兽（竹林 15 杀、矿傀、赤焰妖王），首次收服且当前无合法出战宠物时自动经 `setActivePet` 设为出战，后续收服则进入 `owned` 替补库，保留各自独立的 `level / xp / stageTier`。
- 切换入口 [`setActivePet`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L240-L262) 支持出战与 `null` 撤回，已验证不丢失 `owned` 进度。
