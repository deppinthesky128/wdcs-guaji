# 02｜仓库基线、文件哈希复核与历史受保护资产核验（Baseline & Asset Integrity）

## 一、Git 状态与分支基线实测

| 核查项目 | 实测结果 |
| --- | --- |
| 当前分支 | `main` |
| 本地 `HEAD` SHA | `49fb9201f3ebbdb4ba87d5659b3810e000e8901c` |
| 远端 `origin/main` SHA | `49fb9201f3ebbdb4ba87d5659b3810e000e8901c`（与 `HEAD` 一致） |
| R2 报告测试分支 `test/stage18-6b0-audit`（本地 & 远端） | `66e3a52740e12c70f33cda6b8bc42740ca9a2aee`（与 R2 提交一致） |
| 暂存区状态（`git diff --cached --stat`） | 空（0 个暂存修改） |
| 工作区未提交 `src/` 修改清单 | `src/App.tsx`、`src/components/ProgressionViews.tsx`、`src/components/TitleScreen.tsx`、`src/game/systems/cdkAndDiagnosticsSystem.ts`、`src/game/systems/saveSystem.ts`（完全在 B0+R2 授权范围内，无未经授权额外源码修改） |
| 工作区未追踪测试与报告目录 | `src/game/stage18_6b0_save_safety.test.ts`、各历史报告目录（`stage18_4`..`stage18_6b0_r2`） |

---

## 二、R2 源码与测试文件 SHA-256 独立复算对比

| 审查文件 | R2 报告声明 SHA-256 | R3 独立实测 SHA-256 | 结论 |
| --- | --- | --- | --- |
| `src/game/systems/saveSystem.ts` | `25cc1907910af7ad0afdf6bfa6d9143269da92a783cc65ab4ada6c36b9613ee5` | `25cc1907910af7ad0afdf6bfa6d9143269da92a783cc65ab4ada6c36b9613ee5` | 完全一致 |
| `src/game/systems/cdkAndDiagnosticsSystem.ts` | `9e4528e73efb6df601929aceed596d59cb52b93c6da08a21158bf5a1fdd5a960` | `9e4528e73efb6df601929aceed596d59cb52b93c6da08a21158bf5a1fdd5a960` | 完全一致 |
| `src/App.tsx` | `9d80f4c348fd033203bf83745692d65c24b2973904730df5952fbc443b3068b4` | `9d80f4c348fd033203bf83745692d65c24b2973904730df5952fbc443b3068b4` | 完全一致 |
| `src/components/TitleScreen.tsx` | `02f494ad2a834dc2516ac16745642725d44269ceb39c8213f0a3b1a65b5db7dd` | `02f494ad2a834dc2516ac16745642725d44269ceb39c8213f0a3b1a65b5db7dd` | 完全一致 |
| `src/components/ProgressionViews.tsx` | `b90fc44d50a7a758829c11bcafeb24a3e0523ebc3096270f80c79337c55f5699` | `b90fc44d50a7a758829c11bcafeb24a3e0523ebc3096270f80c79337c55f5699` | 完全一致 |
| `src/game/stage18_6b0_save_safety.test.ts` | `90440ba7e07b6764592ec73928553b7b684fbc6d5bc7fadf921c85ccef265eed` | `90440ba7e07b6764592ec73928553b7b684fbc6d5bc7fadf921c85ccef265eed` | 完全一致 |

---

## 三、历史受保护资产动态清点与前后一致校验

不沿用旧报告预设数量，经对仓库当前实际目录执行动态清点（`/tmp/b0_r3_baseline_sha256.txt`）：

| 目录 / 模式 | 动态发现实际文件数 |
| --- | --- |
| `docs/reports/STAGE18_3*.csv`（含 23 份历史工作区修改 CSV 及全部其余 STAGE18_3 CSV） | 45 |
| `docs/reports/stage18_4/` | 10 |
| `docs/reports/stage18_5a/` | 8 |
| `docs/reports/stage18_5b/` | 8 |
| `docs/reports/stage18_5c/` | 8 |
| `docs/reports/stage18_6/` | 10 |
| `docs/reports/stage18_6b0/` | 7 |
| `docs/reports/stage18_6b0_r1/` | 7 |
| `docs/reports/stage18_6b0_r2/` | 8 |
| **合计受保护资产文件总数** | **111** |

- R3 验证（含 `npm run lint`、`npm run build`、9 个非 CSV 覆写测试套件运行完成）结束后复验 `sha256sum -c /tmp/b0_r3_baseline_sha256.txt --quiet`：
  - **实际检查文件数量**：`111`
  - **缺失文件数量**：`0`
  - **哈希不一致数量**：`0`
  - **新增或删除既有受保护文件数量**：`0`（仅新建了 `docs/reports/stage18_6b0_r3/`）
  - **是否存在意外修改**：**否**
