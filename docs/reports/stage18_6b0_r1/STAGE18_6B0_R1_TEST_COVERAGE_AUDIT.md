# Stage 18.6-B0-R1｜独立测试审查、数据兼容性与历史资产核查报告（Test & Compatibility Audit）

- **审查基线 SHA**：`49fb9201f3ebbdb4ba87d5659b3810e000e8901c`
- **只读静态检查与隔离单测重跑结果**：
  - `npm run lint`（`tsc --noEmit`）：退出码 `0`
  - `node --import tsx --test src/game/stage18_6b0_save_safety.test.ts`：`7 / 7` 通过（`pass 7`, `fail 0`, 耗时 1045.6 ms；使用独立 `globalThis.localStorage` Mock，并在 `afterEach` 恢复原描述符）
  - 严守禁区：未运行任何会覆写历史 CSV 的 14 个回归套件。

---

## 1. `stage18_6b0_save_safety.test.ts` 独立评估（Section 11）

### 1.1 Assertions 质量与优势
- **并非“只测返回值”**：`9.1`–`9.6` 全部使用 `createMockLocalStorage` 记录操作序列 `ops` 并核查最终 `mockCtx.store.get(...)` 原始字节流（如 `9.2` 校验 `writeOps.length === 0` 且密文一致；`9.3`、`9.4` 断言损坏原始串未被修改；`9.5` 注入 `failOnKeys` 抛出异常真实校验备份失败不覆盖主档）。
- **Mock 语义一致性核验**：`MockStorage` 模拟了键插入序（`Map`）、`key(i)`、空返回 `null` 及异常抛出，与浏览器 `localStorage` 同步原子语义一致。

### 1.2 未覆盖场景与假阳性/盲区（`R1-ISSUE-07` — P2）

| 序号 | 未覆盖/盲区项 | 具体说明 |
| --- | --- | --- |
| 1 | React UI 与生命周期接线 | 未覆盖 `App.tsx` / `TitleScreen.tsx` / `ProgressionViews.tsx`：包括 `?autostart=1` 异常锁停、标题页 `Enter`/`Space` 拦截、确认重开时 `Space` 偏差、先删后写故障（`R1-ISSUE-01`）及 Ref 刷回（`R1-ISSUE-02`）均未触发自动化测试 |
| 2 | 回读不一致桩未激活 | `MockStorageOptions.corruptReadbackOnKeys` 在第 28 行已定义但没有任何测试用例调用以覆盖 `saveSystem.ts:741, 873, 967, 984` 的回读校验失败分支 |
| 3 | `WDCS1.` 密文高版本信封 | `9.3` 仅测明文 `version: 999` 触发 `UNSUPPORTED_VERSION`，未覆盖 `WDCS1.` 二进制首字节版本 `!== 1` 经 `saveSystem.ts:677-680` 返回 `UNSUPPORTED_VERSION` 的路径 |
| 4 | 页面事件竞争 / `pagehide` | 未有模拟 DOM 事件触发的 `beforeunload`/`pagehide`/`visibilitychange` 与 10 秒定时器协同测试 |

---

## 2. 原有游戏数据与系统兼容性审计（Section 12）

逐项核查 `serializeGameStateToJson`（`saveSystem.ts:332-350`）与 `parsePlainSaveJsonDetailed`（`374-661`）对核心数据的处理：

| 系统数据项 | 源码处理与兼容性核查结论 | 证据位置 |
| --- | --- | --- |
| 宠物 `BigInt` 经验 & 成长数据 | **兼容**：`serializePetXp` + JSON BigInt 十进制序列化；`validatePetXpPersistence` / `validatePetOwnedLevelsPersistence` 与 `normalizePetsState` 完整保留 `xp` 与 `stageTier` | `saveSystem.ts:334-349, 487-498, 631, 920-929`；测试验证 `1234567890123456789n` 原样恢复 |
| 装备与强化 / 背包 | **兼容**：随 `...(data as Partial<GameState>)` 与 `sanitizePlayerAttributes` 完整序列化反序列化 | `saveSystem.ts:468, 630` |
| 任务进度 & 地图解锁 | **兼容**：保留 `quests` 映射及 `unlockedMaps`（Vanilla 走 `syncUnlockedMaps`，Mod 走全量同步） | `saveSystem.ts:639-650`；测试验证 `q_main_1_first_weapon.status === 'claimed'` |
| Boss 击杀记录 & 冷却时间 | **兼容**：`bossRespawns`、`bossCategoryKills`、`defeatedBosses` 原样深拷贝保留；多阶段运行时暂态主动清除防卡死 | `saveSystem.ts:591-595, 626-628` |
| Mod ON/OFF & Mod 境界冻结状态 | **兼容**：`enabledMods`、`modConfig.installedMods.perfect_zhetian.realmFreeze` 与 `modSaves` 完整保留并经 `normalizeModRealmFreezeState` + `migrateGameStateModSchema` 迁移 | `saveSystem.ts:455-459, 597-613, 634-635` |
| 天赋神通 / 道树 / 离线进度状态 | **兼容**：`talents`、`daoTree`、`beyondDaoBonuses`、`offlineMeta` 完整序列化、规范与补齐点数 | `saveSystem.ts:585-590, 616-619, 636-637` |
| 开发者沙盒备份跨档污染风险 | **已隔离**：已排除与正式档字段混并路径（`R1-ISSUE-05` 仅限同键损坏边缘复用） | `cdkAndDiagnosticsSystem.ts:265-348` |

---

## 3. 历史资产与只读约束终审核查（Section 13）

审查开始前生成基线清点 `/tmp/b0_r1_baseline_sha256.txt`（共 96 项文件，含全部 `STAGE18_3*.csv` 及 `stage18_4/`、`stage18_5a/`、`stage18_5b/`、`stage18_5c/`、`stage18_6/`、`stage18_6b0/` 报告），将在全套 R1 报告落盘后再次执行 `sha256sum -c` 核验以确保：
- **历史 CSV**：23 份基线变更项 `mismatched=0`（全部 45 个 `STAGE18_3*.csv` 零改写）。
- **历史报告目录**：零修改。
- **Git 状态**：HEAD、分支、暂存区、工作区 `src/` 及 `stage18_6b0_save_safety.test.ts` 与审查开始前完全一致。
