# Stage XIII-CONTENT-07-R1 正式复验报告

**阶段**：`XIII-CONTENT-07-R1`（第七篇「原初之地」终局前置门禁与运行证据定向复验）  
**授权范围**：`CONTENT_07_R1_ONLY`（仅关闭 D72～D77，严格禁止启动 CONTENT-08 或开放隐藏地图 / 重构世界激活态 / 正式结局）  
**固定父分支 / Commit / Tree**：`origin/test/xiii-content-07` / `0c83e3e585c175d7c8b564163847baf2f5fa733c` / `843a043596c596ee02af02b573157efa1b51e7b0`  
**生产基线**：`cdd3e45d1823ddfdbcb846e757aca241f2489aa6`（`v12.0.0`）  
**复验时间**：2026-12-23T09:51:53.540Z

## 1. 总结论与状态标识

| 状态项 | 实测值 | 说明 |
| --- | --- | --- |
| `v13Content07RuntimeVerified` | `true` | Desktop `1440×900` + Mobile `390×844` 真实 HTTP `dist/` 双端复验全通过 |
| `v13RuntimeVerified` | `false` | 仅第八篇收口且全卷闭环完成后方可置真 |
| `fourLayerClosedLoopPassed` | `false` | 保留至 CONTENT-08 终局全卷验收 |
| `content08Blocked` | `true` | `CONTENT-08` 保持 `PENDING_CONTENT` 严格封锁 |
| `hiddenMapsBlocked` | `true` | 8 张独立隐藏地图（`XIII-H01..H08`）保持未开放 |
| `reconstructedWorldsUnactivated` | `true` | 6 个重构世界（`RW01..RW06`）保持未激活 |
| Open P0 / Open P1 | `0 / 0` | D72～D77 全部闭环关闭 |

## 2. D72～D77 逐项核验与修复闭环

### D72｜移动端真实生产浏览器复验与严格验收聚合器
- **根因定位（保留 CONTENT-07 原始失败记录未覆盖）**：
  1. **真实生产移动端 UI 缺陷（2 处）**：(a) `src/index.css` 与 `src/App.tsx:3336` 根容器缺少 `overflow-x-hidden`，加载 V12 真结局存档时 `390×844` 视口横向溢出至 `454px`，导致 `fixed bottom-0` 底部导航栏被推离视口且点击被 `<main>` 子树 `<section>` 拦截；(b) `src/App.tsx:5298` 移动端「更多」抽屉缺少 `max-h-[82vh] overflow-y-auto`。
  2. **移动端导航路径与聚合器误判**：CONTENT-07 脚本未通过移动端底部导航「更多」抽屉进入「超脱诸世」，且聚合器仅凭 `consoleErrorCount === 0` 将移动端空终态误判为 `allPassed=true`。
- **修复与实测**：
  - 修复 `src/index.css` 与 `src/App.tsx`（根容器 `overflow-x-hidden max-w-full`、移动端抽屉 `max-h-[82vh] overflow-y-auto z-50`、底部导航 `z-40`）并重新构建生产 `dist/`。
  - 新增生产级严格聚合器 `src/game/volume13/host/v13BrowserAcceptanceAggregator.ts`（`evaluateV13BrowserAcceptance`，38 条规则）。
  - 实测真实 HTTP `dist/` 双端独立干净 V12 真结局（`P1_World`，`volume13: undefined`）起步：
    - **Desktop `1440×900`**：手动入卷 `T00 · Q0` → 1～7 篇完整时间线 → `T09 · Q9` → `T10 · Q10`（255 道果、`P07=S2`、4 张正名地图、`ch7Closed=true`、`ch8Locked=true`）→ 真实 `page.reload()` 恢复 `T10 · Q10` → 5 视口（`1920×1080` / `1280×800` / `1024×768` / `768×1024` / `390×844`）全部 `0px` 横向溢出。
    - **Mobile `390×844`**：点击底部「更多」→ 可滚动抽屉（`overflow-y: auto`）点击「超脱诸世」→ 真实勾选并确认手动入卷 `T00 · Q0` → 1～7 篇完整时间线 → `T10 · Q10` + 4 张正名地图 → 真实 `page.reload()` 恢复 `T10 · Q10`。
    - **负向对照**：16 项负向用例（含重放 CONTENT-07 原始失败记录）全部被 `evaluateV13BrowserAcceptance` 准确拒绝（`16 / 16`）。
    - **真实截图**：15 张非空 PNG 已落盘至 `docs/audits/volume13/content-07-r1/screenshots/`。

### D73｜TypeScript 指纹一致性纠偏
- 修复 `src/game/stage_xiii_content_07.test.ts` 第 655、675 行 2 处真实类型错误（`activeMapId` → `currentMapId`）。
- 实测 `npx tsc --noEmit` 总错误数回到严格 CONTENT-05 历史基线 **147** 项：全部 `src/` 第十三卷生产/UI/测试代码 **0** 错误；2 项既有历史错误来自 CONTENT-05 冻结脚本 `docs/audits/volume13/numeric-01*/scripts/`，已与 `src/` 严格分账。

### D74｜世界之心（16）与超脱印记（40）终局供给与 DAG 无环复验
- **世界之心（16）**：第七篇开放且实领 **8**（`XIII-24` 延迟补领 1 + `XIII-25~27` 3 + `XIII-28` 4），第八篇预留 **8**（`XIII-29` 4 + `XIII-30` 突破前 4），硬性消耗 `T11(3) + T12(5) = 8`，净盈余 **8**（扣除 4×E4 后仍余 **4**）。`XIII-24` 延迟补领已实测单次永久锁、同/异 txId 重放拦截、刷新持久化及多槽位隔离。
- **超脱印记（40）**：明确记录 `NUMERIC-01-R2` 原 25 供给对比 34 硬性消耗（`T11:8 + C_AUTH_UNIFY_CERT 7×A4:14 + T12:12`）存在 -9 缺口（`ENG-ANCHOR-02`），经 GPT 授权扩容 +15 后正式总供给 **40**（第七篇 16 + 第八篇 24），前缀模拟全程非负（`16 → 8 → 18 → 4 → 18 → 6`）。
- **权柄 DAG 无环**：7 项权柄 A4 资格全部 `≤ Q10`，`C_AUTH_UNIFY_CERT`（`RB23`）不依赖 `T12/Q12`，零循环依赖。

### D75｜全量回归与 44 项 R1 定向测试
- 新增 `src/game/stage_xiii_content_07_r1.test.ts`（44 项定向测试）并接入 `package.json` `test:v13-gates`。
- 同份构建/代码库实测结果：
  - `npm run build`：**PASS**
  - `npx tsc --noEmit`：**147**（`src/` V13 **0** 错误，净增 **0**）
  - `npm run test:v13-gates`：**1386 / 1386 PASS**（超过 `≥ 1,382` 门槛）
  - `npm run test:save-safety`：**17 / 17 PASS**
  - `npm run test:historical-baselines`：**1 / 1 PASS**
  - V12 收口回归（`stage_xii_closure_precheck` + `stage_xii_content_06_final_fix`）：**7 / 7 PASS**
  - `npm run test:current-gates`：**281 / 300**（持平历史参考，零新增回归）
  - `npm test`：**367 / 405**（历史参考 368/405，唯一差异为 1 项 `B34-PERF` 宿主抖动，零确定性回归）

### D76｜生产内容预算正名与三路继承口径澄清
- 运行时直接枚举确认第七篇生产数据完全符合冻结正名与预算：**4** 正式地图（`XIII-25 原初物质之海` / `XIII-26 铜棺葬世之地` / `XIII-27 无名病者旧居` / `XIII-28 一切起始之地`，各 16 节点 = **64** 节点）、8 主线、10 支线、7 隐藏、5 重复、15 普怪、4 Boss；七篇累计 **28 地图 / 416 节点 / 56 主线 / 72 支线 / 38 隐藏 / 35 重复 / 105 普怪 / 28 Boss**。CONTENT-07 报告摘要中的「66 节点 / 6 隐藏 / 旧地名」为报告笔误，生产数据零缺陷。
- 明确披露 CONTENT-06-R1 未落盘原始存档 JSON，已将历史终态快照参考与本阶段独立 3 路（Route A/B/C）7 篇实跑及 Ch6→Ch7 原样零重置继承严格区分记录。

### D77｜CONTENT-07 全部 65 份历史审计文件盘点与 `bp07` 澄清
- 对 `docs/audits/volume13/content-07/` 下全部 **65** 份历史文件完成 SHA-256 盘点并保持原封未改。
- 明确澄清 `bp07-unlock-eligibility-audit.json` 为第七篇推进/突破门禁检查（Breakthrough/Progression 07），而非新增第 7 套官方流派预设；生产注册表 `V13_OFFICIAL_BUILD_PRESETS` 严格为 `BP-01..BP-06` 共 **6** 套。
