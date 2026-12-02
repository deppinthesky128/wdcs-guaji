# Stage 18.7-R2｜生产源码冻结与规则零变化核验

## 1. 全量生产源码 SHA-256 前后冻结对比

- **核验对象**：全仓 `src/` 下除 `*.test.ts` 与 `*.test.tsx` 外全部生产源码文件，加上 [package.json](file:///home/antigravity/deppinthesky128/wdcs-guaji/package.json)、[vite.config.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/vite.config.ts)、`tsconfig.json`、`index.html`，动态清点合计 **124 项**。
- **冻结机制**：在 R2 开始修改测试文件前生成基线哈希清单 `/tmp/r2_prod_freeze_sha256.txt`；在 R2 全部测试与整改完成后重新校验：
  - `sha256sum -c /tmp/r2_prod_freeze_sha256.txt --quiet` -> **退出码 0（124/124 零差异）**。

---

## 2. 核心冻结生产文件与游戏规则逐项复核（`[已通过源码证据确认]`）

以下全部冻结文件及逻辑在 R2 前后保持字节级一致：

| 冻结对象 / 机制 | 实际校验状态 | 说明 |
|---|---|---|
| [types.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts)、[endgameBossData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts)、[CultivationView.tsx](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/CultivationView.tsx) | **零变更** | 十分类联合类型、终局表收窄、突破卡片指引UI未改 |
| [bossCategorySystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/bossCategorySystem.ts) | **零变更** | `resolveBossCategory`、`recordBossCategoryKill`、`migrateBossCategoryKillsFromCodex`、`getBreakthroughBossSourcesForCategory` 零改动 |
| [realms.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/realms.ts) | **零变更** | `R00–R22` 无新门槛、`R23–R28` 六档 `99` 杀门槛、`R29` 三分类 `999` 门槛与既有突破条件零改动 |
| [combatSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/combatSystem.ts)、[offlineSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/offlineSystem.ts) | **零变更** | 在线与离线同源调用 `recordBossCategoryKill` |
| [realmSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/realmSystem.ts)、[saveSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts)、[talentsSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/talentsSystem.ts) | **零变更** | 突破检验、存档迁移、Mod 冻结与共享标签未改 |
| 全局原著保护边界与配置（`package.json`、`vite.config.ts`、`.github/workflows/*`） | **零变更** | 安澜/俞陀/大罗/上苍封印及构建 CI 配置完全 untouched |
