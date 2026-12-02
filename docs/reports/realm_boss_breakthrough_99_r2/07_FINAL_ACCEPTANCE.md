# Stage 18.7-R2｜测试契约整改最终验收结论

## 1. 总结论

**最终结论：`CONDITIONAL PASS`（`R1-ISSUE-01` 三处过期契约断言已彻底解决，生产源码零改动；但隔离运行全量 `npm test` 暴露出历史时间线推演测试适配缺口 `R2-NEW-01`，须待后续验收评估与决策）**

---

## 2. 逐项评估依据

1. **R1 阻塞项 (`R1-ISSUE-01`) 整改验收 —— `[已解决]`**：
   - 仅修改授权文件 [stage18_3b3_5_r2_realm_breakthrough.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r2_realm_breakthrough.test.ts)，未扩展到无关历史测试清理。
   - `B35-R2-01`（R00–R22 / R23–R28 / R29 门槛分组校验）与 `B35-R2-03`（存档 10 键校验 + 混合老档/脏值/BigInt/幂等迁移校验）已由整改前 FAIL 转为 **PASS**；`B35-R2-02`（R29 边界校验）与 9 套无写入套件（`304/304`）、`npm run lint`、`npm run build` 均 **PASS**。
2. **生产源码与历史资产冻结 —— `[已验证零改动]`**：
   - 124 项生产源码与构建配置 SHA-256 **124/124 一致**。
   - 143 项历史报告与 CSV 资产 SHA-256 **143/143 一致**。
3. **新发现全量回归问题 (`R2-NEW-01`) —— `[影响合入前全绿验收]`**：
   - 隔离全量运行 `npm test`（`370 tests -> 356 pass / 14 fail`）时，13 个依赖 Stage 18.3 顺序推演器（[stage18_3b1_v2_runner.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_v2_runner.ts#L1517) 与 [stage18_3b3_5_r1_real_progression.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_real_progression.test.ts#L902)，含 `B35-R2-04`）的历史测试在 `R22 -> R23` 处被新门槛 `需累计击败 99 次真仙级首领` 正常拦截而失败。
   - 另有 1 项与本功能无关的前期遗留问题 `R2-HIST-01`（[stage18_3b3_2_r1_audit.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_2_r1_audit.test.ts#L402-L405) Node 下缺少 `localStorage` mock 返回 `'localStorage_unavailable'`）。
4. **未验证边界**：
   - 浏览器真机 DOM 点击跳转、高亮滚动、Toast 提示与异常标签页时序仍为 **`[尚未验证]`**。

---

## 3. 建议下一步动作

- 请人工验收审阅 `R2-NEW-01` 的处理策略（如：是否在独立授权下为历史 `stage18_3b1_v2_runner.ts` / `r1_real_progression` 补充 `R22–R27` 各 99 次前置合法击杀与虚时钟推进并重校相关 CSV，或调整官方默认门禁测试范围），完成最终决策后再行进入合并 `main` 前的终审与提交。
