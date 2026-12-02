# Stage 18.7-R3｜历史成长推演器兼容性审计与合法突破路径补证 · 执行摘要

## 1. 任务定位与基线核验

- **任务阶段**：`Stage 18.7-R3｜历史成长推演器兼容性审计与合法突破路径补证`（严格只读审计，零源码/测试/CSV/既有报告改动）
- **仓库工作区**：`/home/antigravity/deppinthesky128/wdcs-guaji`
- **当前分支 / `HEAD` / `origin/main`**：`main` -> `1b8d234ba2595c2e5082911b03821595ec3003a8`（暂存区为 0）
- **历史报告分支核验**：
  - `test/realm-boss-breakthrough-99-audit`：`af3082315423e2d68628617580d6e5804ae97370`
  - `test/realm-boss-breakthrough-99-r1-audit`：`116a867fb722581d860f55a13fe4932524ea42ce`
  - `test/realm-boss-breakthrough-99-r2-audit`：`2cc7f04e3544c06d1ab9cf22f72e8bce91ae8d81`
- **全仓源码冻结校验**：R3 审计前后 `147` 项 `src/` 与构建配置（`package.json`、`vite.config.ts`、`tsconfig.json`、`index.html`）SHA-256 **147/147 零差异**。
- **受保护历史资产校验**：动态清点 `150` 项（45 份 `STAGE18_3*.csv` + 82 份 stage18 历史报告 + 8 份 pre-R1 + 8 份 R1 + 7 份 R2 报告）SHA-256 **150/150 零差异**。

---

## 2. 本次 R3 独立实测总结

在完全隔离副本 `/tmp/r3-isolated-audit` 重新执行全量 `npm test`（`package.json` 共 21 个测试文件）：
- **实测总计**：`370 tests -> 356 pass / 14 fail / 0 cancelled / 0 skipped / 0 todo`（耗时 `64404.36 ms`）。
- **失败分布（与 R2 完全一致且已完成逐项取证）**：
  - **`R2-NEW-01`（13 项失败）**：全部源于旧版时间线推演器（[stage18_3b1_v2_runner.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_v2_runner.ts#L1517) 与 [stage18_3b3_5_r1_real_progression.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_real_progression.test.ts#L902)）未适配 Stage 18.7 新增的 `R22 -> R23` 99 次真仙级首领击杀门槛（实测推进至 `P0` 时仅积累 43/99 次即尝试突破而被正确拦截），**0 项源于生产死锁或分类/计数失效**。
  - **`R2-HIST-01`（1 项失败）**：[stage18_3b3_2_r1_audit.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_2_r1_audit.test.ts#L402-L405) 在 Node 缺省无 `localStorage` 环境下先触发 Stage 18.6-B0 的 `'localStorage_unavailable'` 检查，**与本次机制完全无关**。

---

## 3. R22–R23 合法路径与核心结论

1. **原版模式（Mod 关闭）**：玩家可合法到达 `imperial_pass`（`minRealmIndex: 21`, 仅要求飞升与 `three_thousand_provinces`），以推演器实得 R22 合法属性 `P0`（Lv.965）实测：
   - `exotic_supreme_projection` 在线 **`0.35s` 必胜**、离线 **稳定单次 1 杀**（冷却 `1200s`）。
   - `anlan_projection`（与不可挑战本尊 `char_anlan` 严格隔离）在线 **`9.10s` 必胜**（冷却 `1200s`）；双首领在线轮换达 **6 杀/小时**（99 杀理论耗时约 **16.33 小时**冷却 + 7.7 分钟战斗，若已从过程积累 43 杀则余 56 杀仅需 **9.0 小时**）。
2. **Mod 模式（`perfect_zhetian` 开启）**：使用 `buildBenchmarkPlayerStateForRealm(22, { modEnabled: true, mode: 'reachable' })` R22 合法可达配装实测：
   - 2 个原版兼容投影 + V5 共 4–5 个 `zhenxian` 级首领在线 **`1.40s–3.85s` 必胜**且离线 **`1/1` 稳定击杀**，6 怪轮换达 **18 杀/小时**（99 杀仅需 **5.33 小时**）；V11 `v11_boss_ashen_ferryman` 属 R27 `xianwang`（仙王级），无跨阶污染。
3. **审计总结论**：**`PASS`（审计完成：已证实无真实成长路径死锁、无突破绕过、无存档风险；13 项失败全部属于历史推演器未模拟新门槛导致的兼容性问题，推荐采纳方案 C 分离历史基准测试与当前规则测试，待用户审阅授权后实施整改，本结论不代表获得源码修改或合并 `main` 授权）**。
