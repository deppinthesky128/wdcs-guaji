# Stage 18.3-B-1-V2.1-R1 关键成长状态哈希覆盖范围审计报告

> **阶段**：Stage 18.3-B-1-V2.1-R1  
> **实现位置**：`src/game/stage18_3b1_v2_runner.ts` (`hashKeyProgressionState(s: GameState): string`；兼容别名 `hashState`)  
> **核心定性**：**关键成长状态哈希，不是完整游戏状态哈希。**

---

## 一、名称与定性修正说明

V2.1 曾将该函数命名为 `hashState` 并存在表述歧义。本轮 R1 已将规范实现重命名为 `hashKeyProgressionState`，保留 `hashState` 作为仅供历史 V2/V2.1 测试兼容的只读别名，并在所有 R1 文档与报告中统一定性为：**关键成长状态哈希（SHA-256 前 12 位 hex），专用于校验影响角色成长、资源与主线/Mod 进度的关键状态跃迁，而非全量序列化完整游戏运行态。**

---

## 二、已覆盖字段清单（100% 变更敏感且集合顺序无关）

| 类别 | 实际纳入哈希字段 | 规范化处理方式 | 实测验证 |
|---|---|---|---|
| 境界与等级 | `stage`, `realmIndex`, `level`, `xp`, `cultivationXp` | `Math.floor(xp)`, `Math.floor(cultivationXp)` | PASS (`R1-HASH-01`) |
| 基础属性与加点 | `baseAttributes`, `unspentAttrPoints` | 结构直列 | PASS |
| 资源与货币 | `copper`, `currentHp`, `currentQi`, `spiritRoot.spiritStones`, `spiritRoot.awakened`, `spiritRoot.roots.length` | `Math.round` 防浮点误差 | PASS (`HASH_MUT_15`) |
| 装备槽位 | `equipment`（全槽位） | 按槽位字典序排序，记录 `itemId:rarity:enhanceLevel`（未含随机 `affixes` 明细与 `uid`） | PASS |
| 背包与关键材料 | `inventory` | 提取 `itemId:quantity:enhanceLevel:rarity` 并按字符串字典序排序（屏蔽 `uid` 与存放顺序差异） | PASS (`HASH_MUT_01`, `HASH_ORD_01`) |
| Boss 与图鉴击杀 | `defeatedBosses`, `codex.monsters` | 均按字典序排序 | PASS (`HASH_ORD_01`) |
| 任务与剧情旗标 | `quests` (`status`, `progress`), `lore.unlockedEras`, `lore.plotFlags`, `lore.discoveredClues`, `lore.acceptedClues` | 任务 ID 排序；旗标/时代/线索列表分别字典序排序 | PASS (`HASH_MUT_02`, `HASH_MUT_14`, `HASH_ORD_01`) |
| 地图与探索 | `unlockedMaps`, `currentMapId`, `exploration.discoveredMaps`, `exploration.completedNodes` | 集合均字典序排序 | PASS (`HASH_MUT_03..05`, `HASH_ORD_01`) |
| 称号与流派 | `combatBuild.unlockedTitles`, `combatBuild.activeTitle`, `combatBuild.activeStyleId` | 已解锁称号排序 | PASS (`HASH_MUT_11`, `HASH_ORD_01`) |
| 天赋 | `talents.entries` | 按天赋 ID 排序，记录 `[id, unlocked, comprehension]` | PASS (`HASH_MUT_12`) |
| 技能与功法 | `skills`, `techniques` | 按 ID 排序，记录 `[id, level, floor(xp)]` 与 `[id, level, equipped]` | PASS (`HASH_MUT_09..10`) |
| 宗门与十凶鲲鹏 | `sect`, `tenFiends.entries.kunpeng` | 结构直列 | PASS (`HASH_MUT_16`) |
| 灵兽 | `pets.activePetId`, `pets.owned` | `owned` 按 ID 排序，记录 `[id, level, floor(xp), stageTier]` | PASS (`HASH_MUT_06..08`) |
| Mod 开关 | `settings.enabledMods` | 按 Mod ID 排序 | PASS (`HASH_MUT_13`) |

---

## 三、明确未覆盖字段清单（非成长/运行态/UI/辅助字段）

以下字段刻意或现状未纳入 `hashKeyProgressionState`，**不得**将其变化宣称为已被状态哈希捕获：

1. **当前实时战斗过程**：`combat`（`activeMonsterId`, `monsterHp`, `monsterMaxHp`, `respawnTimer`, `bossPhaseState`, `sessionKills`, `sessionXp`, `playerCooldown` 等）、`combatBuild.activeBuffs`。
2. **临时挂机与活动状态**：`activity`（`idle` / `combat` / `gathering` / `crafting` / `cultivating`）。
3. **成就与图鉴其余分支**：`achievements`、`codex.items`、`codex.pets`、`codex.techniques`。
4. **日志与界面/偏好设置**：`logs`、`playerName`、`settings.gameSpeed`、`settings.autoCastSkills`、`settings.autoEatThreshold`、`combatBuild.strategy`、`combatBuild.presets`。
5. **跨卷/派生辅助元数据与计数器**：`offlineMeta`、`autoSaveMeta`、`bossRespawns`、`bossCategoryKills`、`pityCounters`、`mastery`、`beyondDaoBonuses`、`virtualGodRealm`、`upperRealm`、`nineHeavens`、`exoticRealm`、`borderWar`、`immortalDomain`、`seaOfRealms`、`ultimateAncientLand`、`aboveHeavens`、`devModeUnlocked`、`redeemedCdks`、`modSaves`。
6. **灵兽/装备细粒度辅助字段**：装备随机词条 `affixes` 列表与实例 `uid`、`spiritRoot.roots` 具体元素明文。

---

## 四、R1 实测验证结果（`R1-HASH-01..04` + `V2.1 HashState Audit`）

- **已覆盖字段变更敏感**：V2.1 `16/16` 子系统变更均可稳定导致 `hashKeyProgressionState` 变化（见 `STAGE18_3B1_V2_1_STATE_HASH_AUDIT.csv`）。
- **无序集合重排不变**：对 `unlockedMaps`、`defeatedBosses`、`unlockedTitles`、`completedNodes`、`plotFlags`、`inventory` 执行反转排序后，`hashKeyProgressionState` 完全保持不变（`9ba26bc6bf13 === 9ba26bc6bf13`）。
- **跨阶段状态可区分**：实测 `R00` vs `P0 (R27)` vs `R28` 哈希各不相同。
- **未覆盖字段诚实验证**：在 `R1-HASH-04` 中实测修改 `playerName`、`achievements`、`logs`、`activity`、`settings.gameSpeed`、`settings.autoCastSkills`、`offlineMeta.lastSettledAt`、`autoSaveMeta.saveCount`、`pityCounters`、`bossRespawns` 共 10 项未覆盖字段，断言 `hashKeyProgressionState` **保持不变**，全部 `PASS`。
