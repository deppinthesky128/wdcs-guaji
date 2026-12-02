# Stage 18.6-B0-R2｜R2-06 专项测试补强与故障注入汇总报告

- **实际基线 SHA**：`49fb9201f3ebbdb4ba87d5659b3810e000e8901c`
- **对应 R1 问题**：`R1-ISSUE-07`（测试覆盖缺口）
- **测试文件**：`src/game/stage18_6b0_save_safety.test.ts`（SHA-256 `90440ba7e07b6764592ec73928553b7b684fbc6d5bc7fadf921c85ccef265eed`）

## 1. 测试层级分类矩阵

| 测试类别 | 覆盖测试组 | 说明（严格区分 Mock 与真实浏览器） |
| --- | --- | --- |
| 纯函数单元测试 | `resolveTitleScreenKeyAction`、`buildDiagnosticRawInfo`、`inspectRawSavePayload` | 不依赖存储与 DOM，测试键盘分发、预览截断标识、8 类异常解析分类 |
| 存储集成测试（Mock） | `9.1`, `9.2`, `9.3`, `9.4`, `9.6`, 回归 | 采用 `createMockLocalStorage` 审计全部 `getItem`/`setItem`/`removeItem`/`clear` 调用次数及键值序列 |
| 故障注入测试（Mock） | `9.5`, `R2-01` | 注入 `failOnKeys`、`corruptReadbackOnKeys` 与 `onSetItem` 并发钩子 |
| 启动中断恢复测试（Mock） | `R2-01` 场景 6 | 模拟写入 `SNAPSHOT_READY` 事务日志后异常断开，验证只读启动检测与恢复清理 |
| React / UI 接线测试（SSR + 控制器） | `R2-02 & R2-05` | 使用 `react-dom/server` `renderToStaticMarkup` 验证 `<TitleScreen>` 与 `<ProgressionViews>` 渲染输出及异常屏蔽；键盘逻辑经纯函数断言 |
| **浏览器实机项（明确标为未验证）** | 真实 Chrome DOM 点击态切换 / 真多标签强杀 `beforeunload` | 当前 Node 环境无浏览器/jsdom 运行时，相关浏览器硬件中断与真实剪贴板弹窗行为标记为「未在真实浏览器运行时执行」 |

## 2. 故障注入验证明细（对应第十一节 11.4）

| 故障注入项 | 所在测试用例 | 实测结果 |
| --- | --- | --- |
| `localStorage` 配额不足 / `setItem` 抛异常 | `9.5`（备份/主档写失败）、`R2-01`（快照写失败/新主档写失败） | **PASS**（中止覆写或回滚原主档，历史完整存档与备份 100% 留存） |
| `getItem` 回读被破坏（`corruptReadbackOnKeys`） | `9.5`（备份回读破坏、主档回读破坏、恢复回读破坏）、`R2-01`（快照回读破坏） | **PASS**（均判定写入失败并安全中止或执行回滚） |
| `WDCS1.` 高版本二进制信封（byte = `9`） | `9.3`（`WDCS1 envelope byte > supported ENVELOPE_VERSION (v9)`） | **PASS**（准确判为 `UNSUPPORTED_VERSION`，原载荷零改写且自动保存熔断） |
| 事务中断与启动恢复 | `R2-01` 场景 6（残留 `SNAPSHOT_READY` + 主档缺失） | **PASS**（只读启动识出 `RECOVERY_REQUIRED` 并无损恢复至原档） |
| 自动保存与重开交易竞争 / 重复点击 | `R2-01` 场景 4（`onSetItem` 内并发调用 `guardedSaveGameToStorage` 及重入 `performProtectedResetTransaction`） | **PASS**（并发写盘被 `blockedByGuard` 拦阻，重入事务被拒绝） |
| 沙盒密文复用篡改 / 错版本 / 错内层 `saveId` | `9.6`（子项 5–9） | **PASS**（全部拒复用且拒绝恢复，正式 `SAVE_STORAGE_KEY` 零污染） |
| 导入旧时间戳不回滚 / 失败不消耗离线时间 | `9.2`, `R2-02 & R2-05` | **PASS** |

- 单独运行结果：`node --import tsx --test src/game/stage18_6b0_save_safety.test.ts` -> **9 / 9 PASS**（`pass 9, fail 0, cancelled 0, skipped 0`）。
