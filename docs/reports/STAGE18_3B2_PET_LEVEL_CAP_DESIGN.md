# Stage 18.3-B-2 动态等级上限、经验溢出与人物升级追赶机制设计

> **阶段定位**：纯机制与逻辑设计文档（本阶段不修改生产代码）。  
> **适用基础**：取消 `MAX_PET_LEVEL = 99`，改为 `petCap = Math.max(1, Math.floor(state.level))`；结合前序 R1.1.1 异常 ID/类型校验。

---

## 一、核心状态转换规则与流程

### 1.1 状态不变量

对于任意时刻状态机（经 `normalizePetsState` 或战斗/升级结算后）任意 `pet = state.pets.owned[id]`：
1. `1 <= pet.level <= playerLevel`（其中 `playerLevel = Math.max(1, Math.floor(state.level))`）。
2. `pet.xp >= 0`：
   - 若 `pet.level < playerLevel`，必满足 `0 <= pet.xp < xpForPetLevel(pet.level)`（任何可升未升的经验必须立即兑现为等级）。
   - 若 `pet.level === playerLevel`，允许 `pet.xp >= 0` 为任意合法非负溢出经验（**永久保留，不截断、不清零、不转资源**）。

### 1.2 统一结算核心流程

```text
function applyPetXpAndCatchUp(pet, addXp, playerLevel):
  1. 规范化 playerLevel = max(1, floor(playerLevel))
  2. 累计经验：pet.xp = safeAddXp(pet.xp, addXp)
     （当 pet.level >= playerLevel 时，同样执行经验累加并保留剩余经验，不得提前 return 0）
  3. 检查等级上限与一次性批量连升（O(log N) 二分 + 前缀表/欧拉-麦克劳林）：
     if pet.level < playerLevel:
       maxGainable = playerLevel - pet.level
       costToPlayerCap = petXpBetweenLevels(pet.level, playerLevel)
       if pet.xp >= costToPlayerCap:
         // 一次性追平人物当前等级，剩余经验全部保留于 pet.xp
         pet.xp = pet.xp - costToPlayerCap
         pet.level = playerLevel
       else:
         // O(log N) 求解满足 petXpBetweenLevels(pet.level, nextLv) <= pet.xp 的最大 nextLv (< playerLevel)
         (nextLv, remXp) = solveBatchPetLevelUp(pet.level, pet.xp, playerLevel)
         pet.level = nextLv
         pet.xp = remXp
```

### 1.3 人物升级触发自动追赶（`grantPlayerXp` 联动）

在 [`grantPlayerXp`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts#L31-L53) 完成人物批量升级后（`levelsGained > 0`）：
1. 立即执行 `reconcileAllPetsToPlayerLevel(state)`（或按最终决策作用域执行）：
   - 对 `state.pets.owned` 中已累计溢出经验的宠物，调用 `applyPetXpAndCatchUp(pet, 0, state.level)`。
   - **必须先让人物完成 `grantPlayerXp` 全部连升（如单次击杀人物从 Lv.35,496 直升 Lv.247,500），再结算宠物升级与追赶**；如此在线单杀与离线批量 `grantPlayerXp(state, kills * xp) -> grantActivePetXp(state, xp, kills)` 才具备完全一致的上限基准。
2. 若宠物因此发生连续追赶升级（`levelsGained > 0`）：
   - 记录汇总日志（例如 `出战灵兽【赤焰幼麟】随主人破境追赶连升至 Lv.xxx！`），避免循环写入数百条刷屏日志。
   - 若涉及当前出战宠物，通知重新计算派生属性（`computeDerivedStats` / 刷新 `currentHp` 上限同步，避免因出战宠物血量暴涨导致不完整显示）。

---

## 二、多宠物经验发放与追赶策略对比

### 2.1 当前代码事实
- 目前仅 `state.pets.activePetId` 在战斗击杀时获得 `50%` 怪物经验；替补宠物获 `0` 经验。

### 2.2 人物升级追赶对多宠物的影响分析
- **情况 A（仅出战宠物获取经验，推荐默认基线）**：
  - 玩家若一直只用同一只出战宠物，该宠物可累计大量溢出经验；切换至另一只替补宠物（曾练过到上限后换下，也有可能自带溢出经验）时，建议在 `grantPlayerXp` 时对 **`Object.values(state.pets.owned)` 全部已拥有宠物执行溢出经验追赶校验**（因为只是消耗“此前已经合法获得的溢出存量经验”，不会凭空多发任何经验，同时避免“某只曾经满级的替补宠物在仓库吃灰，主人升级后还要重新把它切出来杀一只怪才结算存量升级”的违和感）。
- **情况 B（所有已拥有宠物同时获得击杀经验）**：
  - 虽能消除换宠成本，但在当前 3 只以后若扩展至 20+ 只灵兽时会导致经验总量 $20\times$ 通胀并削弱“携宠出战”策略意义，且容易引发高频全库属性与日志刷新。建议**不默认全员共享 50% 经验**。

---

## 三、全边界场景处理清单

| 边界场景 | 处理机制 | 在线/离线一致性保证 |
|---|---|---|
| **人物单次连续升多级**（如 R26 首杀 `end_xianzun_1` 人物 `Lv.30k -> Lv.176k`） | 始终先执行完 `grantPlayerXp` 全部人物连升，再一次性以新的 `state.level` 执行宠物追赶与本次击杀经验结算 | 在线 `grantPlayerXp -> grantActivePetXp` 与离线 `grantPlayerXp(kills*xp) -> grantActivePetXp(xp, kills)` 顺序完全一致 |
| **宠物溢出经验远超人物当前等级需求** | 升至 `pet.level = state.level` 后保留 `pet.xp = avail - costToCap`，下次人物升级或读档时自动立即用于追赶 | 同一 `solveBatchPetLevelUp` 函数执行，结果无二义 |
| **人物等级未变，宠物继续获得经验** | `pet.level === state.level` 时不再提前 `return 0`，照常累加 `pet.xp += totalAddXp` 并持久化保存 | 在线/离线均累计进入 `pet.xp` |
| **宠物已达到人物等级** | 保留 `pet.xp >= 0`；下次击杀若人物刚好升级，则先追赶再加经验，或统一合并后一次性结算至最新 `state.level` | 等价（满足经验守恒，因未超新上限前累计相加再拆分完全守恒） |
| **旧存档 `Lv.99` 宠物** | 若 `playerLevel >= 99`：保留 `Lv.99` 与原有 `xp` 并解除 99 锁（可继续升级）；若存在异常旧档 `pet.level > playerLevel`（如测试构建了低级人物带高级宠）：**读档归一化策略建议**按不回退宠物等级还是钳位至 `playerLevel`？为严格遵守 `petLevel <= playerLevel` 不变量，建议仅对极罕见 `pet.level > playerLevel` 非法状态钳位至 `playerLevel`（并保留其 `xp` 不清零） | `normalizePetsState` 读档统一处理 |
| **旧存档缺少 `xp` / `stageTier` 或非法 ID** | 保留 R1.1 与 R1.1.1 既有清洗规则：`rawPet.id !== key` 或非 `PETS` 白名单直接剔除；缺 `xp`/`stageTier` 补默认 `0`/`1`；非字符串 `activePetId` 置 `null` | `normalizePetsState` 在读档与切换时自动完成 |
| **多只宠物同时存在** | 击杀仅向 `activePetId` 发放经验；人物升级检查时对 `owned` 中所有合法宠物结算各自存量溢出经验（不跨宠共享经验） | 确定性遍历顺序无关（各宠独立计算） |
| **离线超长时间（24h / 75,120 杀）连续结算** | 离线使用 `grantActivePetXp(state, monster.xpReward, kills)` 一次性传入总 `kills` 和单杀 `xp`，通过 `O(log N)` 批量求解直接得出最终等级与溢出经验，杜绝 7.5 万次循环或 300 万级循环 | 离线合并乘法 `kills * perKillXp` 与在线分次加法在 `MAX_SAFE_INTEGER` 内完全一致（超出后的精度策略见精度审计报告） |
| **极大经验值与 `Number` 精度边界** | 当 `pet.xp` 或 `avail` 接近/超过 `Number.MAX_SAFE_INTEGER`（`9.007e15`）时，需采用独立高/低位或安全 `Float64` 守恒保护（详见精度审计报告） | 统一封装在数学库，在线离线完全共享 |
