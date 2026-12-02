# Stage 18.6-B0-R2｜R2-05 UI 诊断导出完整性与快捷键交互整改报告

- **实际基线 SHA**：`49fb9201f3ebbdb4ba87d5659b3810e000e8901c`
- **对应 R1 问题**：`R1-ISSUE-06`（P2）
- **修改文件与 SHA-256**：
  - `src/components/TitleScreen.tsx`（`02f494ad2a834dc2516ac16745642725d44269ceb39c8213f0a3b1a65b5db7dd`）：`resolveTitleScreenKeyAction`、`buildDiagnosticRawInfo`、异常状态卡片及重开失败反馈
  - `src/App.tsx`（`9d80f4c348fd033203bf83745692d65c24b2973904730df5952fbc443b3068b4`）：传入完整 `rawSavePayload` 与明确 240 字符截断预览

## 1. 诊断导出与截断区分修复

- **修改前问题**：`App.tsx:755-757` 仅传入 1200 字符截断 `rawSaveSnippet` 并在 `TitleScreen.tsx` 标记为「复制原始数据备份」，真实密文（多大于 1200 字符）被静默截断，导致不可导入或误判为完整数据。
- **修改后行为**：
  1. `App.tsx` 传入完整原始字符串 `rawSavePayload={initialInspection.rawPayload}` 及显式限长前缀 `rawSaveSnippet`（240 字符）。
  2. `buildDiagnosticRawInfo` 返回 `{ hasFullPayload, fullPayload, previewPrefix, isTruncated, totalLength }`；UI 预览框显式声明 `诊断截断预览（仅展示前 X / 总 Y 字符，非完整存档）`。
  3. 导出按钮「导出完整异常原始载荷」复制**完整未截断**的 `diagInfo.fullPayload` 并同步触发本地 `.txt` 下载，提示明确指出 `仅用于离线排查/手工恢复，非正常导入备份`，与正式「系统设置 -> 导出加密存档（WDCS1）」彻底隔离。

## 2. `Enter` / `Space` 快捷键对齐与二次确认锁定

- **修改前问题**：在 `hasSave === true && confirmNew === true`（覆盖正常档二次确认画面）时，按 `Enter` 调用 `onResetAndStart`，按 `Space`（输入框外）却误落入 `onStartNew`。
- **修改后行为**（抽离为可测试纯函数 `resolveTitleScreenKeyAction`）：
  1. **异常状态第一重保护**（`isAbnormalSave && !confirmCorruptedReset`）：`Enter` 与 `Space` 均返回 `{ type: 'none' }`，**严禁**跳过二次确认。
  2. **异常状态二次确认界面**（`isAbnormalSave && confirmCorruptedReset`）：焦点不在输入框时 `Enter` 与 `Space` 均一致返回 `{ type: 'overwrite_corrupted', playerName }`（执行带前快照事务的 `onOverwriteCorruptedWithNew`）；输入框内按 `Space` 正常输入空格不触发确认；点击「取消返回」直接退回解锁状态，原始数据毫秒未动。
  3. **正常覆盖重开确认界面**（`hasSave && confirmNew`）：`Enter` 与 `Space`（输入框外）**统一**返回 `{ type: 'reset_and_start', playerName }`（调用 `onResetAndStart`），不再误入 `onStartNew`。
  4. **事务失败提示**：`onStartNew` / `onResetAndStart` / `onOverwriteCorruptedWithNew` 返回 `{ ok: false, message }` 时，在 `TitleScreen` 渲染明确错误横幅且不离开标题页。

## 3. 测试验证结果与边界说明

- **Node 单元测试 + React SSR 验证**（`stage18_6b0_save_safety.test.ts` 用例 `R2-02 & R2-05`）：
  - `resolveTitleScreenKeyAction` 全部 4 类边界断言 PASS（异常锁定、`confirmCorruptedReset` `Space -> overwrite_corrupted`、`confirmNew` `Space -> reset_and_start`）。
  - `buildDiagnosticRawInfo` 对 1806 字符 `WDCS1.` 字符串截断标识 `isTruncated=true` 且 `fullPayload` 完整保留 PASS。
  - `renderToStaticMarkup(<TitleScreen saveLoadStatus="UNSUPPORTED_VERSION" ... />)` 验证不输出 `继续修行`、准确输出 `导出完整异常原始载荷`、`诊断截断预览`、`检测到高版本 v9 存档` PASS。
- **未验证事项**：未在真实浏览器 DOM 中模拟用户实际鼠标点击后的动态 `useState` 二次展开弹窗切换（已在静态函数与 SSR 校验层覆盖渲染与分发逻辑）。
