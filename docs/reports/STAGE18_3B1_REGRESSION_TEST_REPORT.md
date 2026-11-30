# Stage 18.3-B-1 第二步交付 6：全量回归测试与构建报告 (`REGRESSION_TEST_REPORT`)

- **验证日期**：2026-11-30
- **验证命令**：`npm test && npm run lint && npm run build`

---

## 一、修改前后测试与构建对照

| 检查项 | 实施前基线 | 实施后最终结果 | 详细说明 |
| :--- | :---: | :---: | :--- |
| **自动化单元测试 (`npm test`)** | `247 / 247 PASS`（`fail: 0`） | **`253 / 253 PASS`（`fail: 0`, `skipped: 0`, `cancelled: 0`, 耗时 `13.72s`）** | 100% 保留原有 247 项测试，新增 [`src/game/stage18_3b1.test.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1.test.ts) **6 组专项测试**（覆盖全部 9 项 B1-1 与 10 项 B1-2 验收点） |
| **TypeScript 静态检查 (`npm run lint` / `tsc --noEmit`)** | 0 errors | **`0 errors`（退出码 `0`）** | 全仓库严格类型校验通过 |
| **生产环境打包 (`npm run build` / `vite build`)** | 构建成功 | **`✓ built in 2.82s`（1,766 模块，退出码 `0`）** | 产出 `dist/index.html (1.55 kB)`、`dist/assets/index-Dg6YV5vB.css (138.84 kB)`、`dist/assets/index-Cl7zoPvJ.js (2,906.72 kB)` |
| **存档与快照兼容性** | — | **100% 兼容** | 零 `GameState` schema 变更；含新 R28 防具存档 JSON 序列化/反序列化往返实测通过；`Group B Test 10` 旧存档加载通过 |

---

## 二、回归期间发现并当场修复的 2 处问题记录

1. **原版/Mod IP 术语隔离守卫捕获 (`engine.test.ts` Test 18)**：
   - **现象**：首轮回归时 `Test 18` 报错 `Vanilla content must not contain "界海"`，定位为新增两件 R28 原版可锻造防具 `sourceHint` 文本中误写了 Mod 专有名词 `界海本源道晶`。
   - **修复**：立即更正为原版通用名称 `仙海本源道晶`（与 [`items.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/items.ts) 原版 `mat_dark_origin` 名称一致），重跑 `engine.test.ts` 全数通过。
2. **新增测试文件严格类型对齐 (`tsc --noEmit`)**：
   - **现象**：`stage18_3b1.test.ts` 初始草稿中对 `sect / pets / tenFiends` 使用了简写字段名，被 `tsc --noEmit` 拦截。
   - **修复**：改为严格使用 `GameState` 真实字段 `sect.sectId`、`pets.owned / pets.activePetId` 与 `tenFiends.entries.kunpeng.stage`，重跑 `tsc --noEmit` 零报错。

---

## 三、既有 4 处已批复历史 R28 夹具保留情况确认

- `stage18_3a.test.ts` Test 3：0HP 禁止吃药复活不变量 **100% 原封不动保留**（脱甲 R28 于 `0.60s` 阵亡，5 瓶 `+75HP` 药水 0 消耗）；
- `stage18_3a.test.ts` Test 4A、`stage18Audit.test.ts` Test 7 & Test 10：**未删除任何断言**，同步验证脱甲 R28 诚实撤退 + 穿齐 B1-2 R28 开荒防具在线/离线均稳定存活击杀。
- 注：本环境未执行需要图形界面的真实浏览器 E2E 点击操作，所有渲染层编译完整性已由 `tsc --noEmit` 与 `vite build` 生产构建验证。
