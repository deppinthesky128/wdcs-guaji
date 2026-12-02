# Stage 18.7-R2｜全仓旧版六分类结构假设检索分析

## 1. 全仓检索范围与关键词

在 `src/` 下全部源码与 23 个 `.test.ts` 文件中执行了静态检索，覆盖关键词：
- `bossCategoryKills` / `requiredBossCategoryKills`
- `beyond_jidao`（常为旧 6 键尾项）
- `Object.keys(...bossCategory...)` / `Object.entries(...bossCategory...)`
- `ALL_BOSS_CATEGORIES` / `BOSS_CATEGORY_LABELS`
- `'祭道始祖'` / `'祭道之上首领'`（旧文案标签）
- `'must not define requiredBossCategoryKills'` / `requiredBossCategoryKills === undefined`

---

## 2. 排查结果分类汇总

| 位置 | 代码形态 | 是否属生产错误或 6 键契约漏洞？ | 处理方式 |
|---|---|---|---|
| [endgameBossData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/endgameBossData.ts#L22-L35)、[globalBalanceData.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L236-L255)、[globalBalanceAuditSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/globalBalanceAuditSystem.ts#L191) | 使用 `EndgameSequentialCategory` 或 `'jidao' \| 'beyond_jidao'` 处理 R26–R29/超界海阶梯首领数值 | **否**（正常业务收窄/区分终局首领数据，非遗漏） | 冻结未动 |
| [stage18_3b3_5_r2_realm_breakthrough.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r2_realm_breakthrough.test.ts#L298-L555) | 3 处断言写死 `R00..R28` 无门槛及旧 6 键精确 `deepEqual` | **是（`R1-ISSUE-01` 直接失效项）** | **已在 R2 修复** |
| [stage18_3b3_5_r1_1_evidence_audit.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_1_evidence_audit.test.ts#L208-L216) | `r29Derived.bossCategoryKills ?? { xianzun: 0, ..., beyond_jidao: 0 }` | **否（运行期死代码）**：前序 `r29ProbeState` 由 `createInitialGameState` 生成并已带全 10 键，该空值合并右侧在现有及未来载入态均不触发（参见 §3 分析） | 列为 `R2-OBS-01` 保留未改 |
| [stage18_3b3_5_r1_real_progression.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_real_progression.test.ts#L1180-L1185) | 同上 `r29Derived.bossCategoryKills ?? { xianzun: 0, ..., beyond_jidao: 0 }` | **否（运行期死代码）**：同上 | 列为 `R2-OBS-01` 保留未改 |
| [engine.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/engine.test.ts#L2961-L2972) | 夹具显式赋全 10 键；`L12666-13212` 均以 `ALL_BOSS_CATEGORIES` (10 键) 与 `BOSS_CATEGORY_LABELS` 验证 | **否（已全面适配 10 分类）** | 未动 |
| [stage18_5b.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_5b.test.ts#L423) | 仅校验 `REALMS[29].breakthroughReq.requiredBossCategoryKills` | **否（R29 仍保持 999x3）** | 未动（实测 PASS） |

---

## 3. R1 遗留 P3 观察项复核记录（只读核查）

1. **`R1-OBS-01`（`talentsSystem.ts` `jidao`/`beyond_jidao` 文案）**：
   - `talentsSystem.ts` 复用 `BOSS_CATEGORY_LABELS` 后显示 `'祭道级首领'` 与 `'祭道之上级首领'`。
   - **判定**：不影响 R22–R28 的 99 次突破（仅涉及 R29 之后终局天赋要求），亦不影响 R29 所需的 `仙尊/仙王/准仙帝` 999 次语义理解，属非阻塞 UI 文案统一。
2. **`R1-OBS-02`（`getBreakthroughBossSourcesForCategory` 回退列表）**：
   - 当同分类对应地图全部未解锁而回退显示 `allSources` 时，按钮点击仍触发 `App.tsx` 的 `unlockedMaps.includes(targetMapId)` 安全校验，跳转至地图面板并提示解锁。现有安全拦截完整有效，不构成越权挑战或死锁。
3. **`R1-OBS-03`（`r1_1_evidence_audit` / `r1_real_progression` 6 键兜底字面量）**：
   - 运行期因 `createInitialGameState` 与 `parseSaveJson` 必定初始化 10 键，`?? { ... 6 键 }` 从不被执行且无 TS 类型报错（`tsc --noEmit` 退出码 0）。遵循“不扩大到无关历史测试清理”约束保持未动。
4. **`R1-OBS-04`（浏览器交互与运行期 DOM 验证）**：
   - 真实浏览器点击切页、高亮滚动与 Toast 弹窗本阶段仍属于 **`[尚未验证]`**；React SSR 与事件流经过源码与测试确认。
