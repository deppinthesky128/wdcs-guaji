# 07｜浏览器边界分级与独立测试/构建证据报告（Browser Boundary & Test Evidence）

## 一、独立复核测试与构建明细表（严格分级标注）

| 验证项 | 运行环境 | 是否运行 | 实测结果 | 证据分级 |
| --- | --- | --- | --- | --- |
| `npm run lint` (`tsc --noEmit`) | 本地 Node / TS 7.0.2 | 是 | **PASS**（退出码 `0`） | `[源码审查通过]` + `[自动化测试通过]` |
| `npm run build` (`vite build`) | Vite 8.4.1（1,770 modules） | 是 | **PASS**（退出码 `0`） | `[自动化测试通过]` |
| `stage18_6b0_save_safety.test.ts` — `9.1` 正常读写与首键顺序 | Node + Mock `localStorage` | 是 | **PASS** | `[自动化测试通过]`（Mock Storage） |
| `9.2` 只读检测保 24h 时间戳 + 防双结算 | Node + `MockStorage.ops` 审计 | 是 | **PASS** | `[自动化测试通过]`（Mock Storage） |
| `9.3` 8 类损坏/篡改/v9 `WDCS1.` 信封/`v1` 迁移失败拦截 | Node + Mock `localStorage` | 是 | **PASS** | `[自动化测试通过]`（Mock Storage） |
| `9.4` 12 项熔断护栏（含 `expectedSaveId` 为 `null`/`undefined`/空格/失配） | Node + Mock `localStorage` | 是 | **PASS** | `[自动化测试通过]`（Mock Storage） |
| `9.5` 先备后写、配额失败中止、`corruptReadbackOnKeys` 4 路回读破坏与恢复回滚 | Node + Mock 故障注入 | 是 | **PASS** | `[自动化测试通过]`（Mock 故障注入） |
| `9.6` `DEV_BACKUP_STORAGE_KEY` 加密信封、`saveId` 复用全校、错版本 `99`、错内层 ID 与隔离 | Node + Mock `localStorage` | 是 | **PASS** | `[自动化测试通过]`（Mock Storage） |
| `R2-01` 保护式重置事务（快照失败/回读错/主写失败/`onSetItem` 并发竞态/2500+ 字符损坏全保/崩溃 `SNAPSHOT_READY` 启动恢复） | Node + Mock 故障注入 | 是 | **PASS** | `[自动化测试通过]`（Mock 故障注入） |
| `R2-02 & R2-05` 键盘分发（`resolveTitleScreenKeyAction`）、`buildDiagnosticRawInfo`、`<TitleScreen>`/`<ProgressionViews>` SSR 与导入时间戳校验 | Node + `react-dom/server` `renderToStaticMarkup` | 是 | **PASS** | `[源码审查通过]` + `[自动化测试通过]`（SSR + 纯函数） |
| 系统回归（宠物 BigInt `1234567890123456789n`、Mod `frozen_enabled`、Boss 冷却、道树、任务状态） | Node + Mock `localStorage` | 是 | **PASS** | `[自动化测试通过]` |
| 其余 8 个既有非 CSV 回归套件（`stage18_5b`、`engine`、`globalBalance`、`stage18Audit`、`stage18_3a`、`stage18_3b1`、`stage18_3b1_mod_realm_lock`、`stage18_3b1_v2_1_r1_1_1`） | Node (`node --import tsx --test`) | 是 | **299 / 299 PASS**（含安全套件共 291 顶层、299 测试体，0 失败/0 跳过） | `[自动化测试通过]` |
| 14 个 CSV 覆写回归套件（`stage18_3b1_v2*` 不含 `v2_1_r1_1_1`、`stage18_3b3_*`） | — | **否（依规跳过）** | 严禁触发以免改写历史 CSV | 受保护资产零修改通过 SHA 校验 |
| 真实浏览器 UI 动态交互（鼠标点击切换确认弹窗、剪贴板弹窗） | Chrome / Edge / Firefox | **否（无浏览器引擎）** | `[尚未验证]`（静态审核与 SSR 通过） | **尚未浏览器实机验证** |
| 真实浏览器 `Blob` 下载弹窗（`TitleScreen.tsx:377-385`） | 浏览器 DOM `URL.createObjectURL` | **否** | `[尚未验证]`（静态检查含异常捕获回退剪贴板） | **尚未浏览器实机验证** |
| 真实浏览器强关标签时 `beforeunload` / `pagehide` 落盘时序 | 浏览器进程卸载钩子 | **否** | `[尚未验证]`（代码为同步调用无异步 Promise） | **尚未浏览器实机验证** |

---

## 二、未在真实浏览器执行项是否构成合入阻断评估

1. **同步 `beforeunload` / `pagehide`**：B0+R2 存储写入链全同步（`trySaveGameToStorage` 与 `guardedSaveGameToStorage` 均无 `await` / `Promise`），在标准浏览器 `pagehide`、`visibilitychange(hidden)` 与 10 秒定期保存配合下具备高可靠性；即使用户在极端强杀时未能完成当前一次写盘，既有的滚备 `SAVE_BACKUP_STORAGE_KEY` 或快照事务日志可保证不损失前序有效版本。
2. **`Blob` 文件导出**：即使宿主容器不支持 `Blob` / `URL.createObjectURL`，已由 `try/catch` 安全降级为完整字符串剪贴板复制，且完全不影响正式恢复按钮「从本地备份恢复」。
3. **结论**：上述三项浏览器实机行为已诚实标记为 `[尚未验证]`，经评估**不构成正式分支准入阻断项**。
