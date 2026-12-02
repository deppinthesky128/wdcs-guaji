# Stage 18.7-R1｜存档初始化、老档兼容与幂等迁移审查

## 1. 新档初始化与读档规范化核查

- **证据等级**：`[已通过源码证据确认]` + `[已通过测试确认]`
- **核心文件**：
  - [saveSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L276)
  - [saveSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L640-L643)
  - [saveSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L1646-L1682)
  - [bossCategorySystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/bossCategorySystem.ts#L61-L103)
  - [bossCategorySystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/bossCategorySystem.ts#L174-L209)

核对结果：

1. `createInitialGameState`（`saveSystem.ts:276`）调用 `createInitialBossCategoryKills()`，确保所有 10 个 `BossCategory` 键以 `0` 初始化。
2. 所有正式读档路径（`parseSaveJson`、`importEncryptedSave`、`loadGameFromStorage`）共用 `parsePlainSaveJsonDetailed`，并在第 `640–643` 行调用：
   ```ts
   bossCategoryKills: migrateBossCategoryKillsFromCodex(
     data.bossCategoryKills as Partial<Record<BossCategory, unknown>> | undefined,
     sanitizedCodexMonsters
   )
   ```

---

## 2. 老档回填策略与边界审查

| 边界场景 | 源码语义与实测验证 | 状态 |
|---|---|---|
| 完全缺少 `bossCategoryKills` 的极老档 | 先按 `sanitizedCodexMonsters` 对合法首领依 `resolveBossCategory` 求和，普通怪与未分类原版 Boss 均忽略，结果写入对应分类 | `[已通过测试确认]` |
| 新档 / 老档中“已有分类计数 > 图鉴求和” | 取 `Math.max(existingCount, codexTotal)`，严格保留更高的既有击杀数（如 `999 > 120` 保持 `999`） | `[已通过测试确认]` |
| 老档中“已有分类计数 < 图鉴求和”（如仅迁移一半或新增后首次载入） | 取 `Math.max(existingCount, codexTotal)`，补足差额（如 `500` 与图鉴 `800` 取 `800`，绝非错误叠加成 `1300`） | `[已通过测试确认]` |
| 重复载入 / 序列化往返两次 | 第二次载入前后完全一致，严格幂等，不会反复叠加 | `[已通过测试确认]` |
| 脏数据值（负数、NaN、字符串、小数、非对象 `codex`） | 负数/NaN/非数字归 0；浮点小数 `Math.floor` 向下取整；`null` 传入直接安全返回全 0 对象 | `[已通过测试确认]` |
| WDCS1 加密存档 + Pet BigInt 精度 | 与 `pets`、`realmFreeze`、`daoTree` 共同完成无损加密导出/导入往返 | `[已通过测试确认]` |
| Mod 开关切换、切图、境界突破后读取 | 不清零、不篡改 `realmIndex`，保持累计计数永久有效 | `[已通过测试确认]` |

**提示与下游影响**：由于 [`migrateBossCategoryKillsFromCodex`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/bossCategorySystem.ts#L174-L209) 总是返回包含全部 10 个分类键的完整对象，历史遗留测试（如 [stage18_3b3_5_r2_realm_breakthrough.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r2_realm_breakthrough.test.ts#L447-L509)）中若写死了旧版 6 键的 `assert.deepEqual`，必然报错 —— 详见 `07_TEST_AND_REGRESSION_AUDIT.md` 中的 `R1-ISSUE-01`。
