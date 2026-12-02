# Stage 18.6-B0-M1｜历史受保护资产完整性核验

## 1. 动态清点范围

M1 启动前重新动态扫描以下全部受保护历史路径：
- `docs/reports/STAGE18_3*.csv`（45 份）
- `docs/reports/stage18_4/`（10 份）
- `docs/reports/stage18_5a/`（8 份）
- `docs/reports/stage18_5b/`（8 份）
- `docs/reports/stage18_5c/`（8 份）
- `docs/reports/stage18_6/`（10 份）
- `docs/reports/stage18_6b0/`（7 份）
- `docs/reports/stage18_6b0_r1/`（7 份）
- `docs/reports/stage18_6b0_r2/`（8 份）

总计动态清单：**`111` 项**（记录于 `/tmp/m1_baseline_111_sha256.txt`）。此外 `docs/reports/stage18_6b0_r3/` 下的 8 份 R3 报告亦保持完整且未混入 `main`。

---

## 2. 三阶段（外加合入后回归完成）SHA-256 校验对比表

| 核验阶段 | 文件数量 | 哈希一致 | 缺失 | 不一致 | 核验命令标记 |
|---|---:|---:|---:|---:|---|
| 提交前 | 111 | 111 | 0 | 0 | `PRE_COMMIT_111_OK` |
| 提交后 | 111 | 111 | 0 | 0 | `POST_COMMIT_111_OK` |
| 合入 `main` 后 | 111 | 111 | 0 | 0 | `POST_MERGE_111_OK` |
| 合入后最终回归完成 | 111 | 111 | 0 | 0 | `FINAL_POST_MERGE_TEST_111_OK` |

结论：全阶段 `111 / 111` SHA-256 严格一致，0 缺失、0 篡改。
