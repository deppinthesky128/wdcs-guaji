# Stage 18.3-B-3-5｜宠物成长体系重构最终验收报告（Final Acceptance Report）

- 执行仓库：`deppinthesky128/wdcs-guaji`
- 执行分支：`test/stage18-3b1-v2-real-progression`
- 起始验收基线：`224c9d955b0da32b113a831cb04a385bf473fba8`（Stage 18.3-B-3-4）
- 冻结主干：`origin/main = 43960a33fd0d981082d1d0d5ad960439d499cccc`（未修改、未合并、未部署）
- 生产代码变更：**0 行**（全量只读审计确认源码 `P0 = 0, P1 = 0`，仅提交验收测试与 14 份正式报告/矩阵）

---

## 一、总体验收结论

> ### **综合评定：CONDITIONAL PASS（核心零 P0 / P1，满足全部功能、守恒与安全验收要求；保留 2 项已详实记录的纯外部篡改/统计口径 P2）**

---

## 二、阶段任务书十大核心问题逐一作答

1. **宠物经验是否真正守恒？**  
   **是。** 通过独立 `BigInt` 总累计不变量测试（[STAGE18_3B3_5_PET_XP_CONSERVATION.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_PET_XP_CONSERVATION.md)），普通怪逐杀/批量、`11/11` R29 特殊 Boss、分步与批量追赶均实现 `initCum + reward = finalCum`（`0n` 误差），未出战宠获 `0n` 经验，超 `MAX_PET_XP_BIGINT`（`10^60`）输入按 fail-closed 拒收且不破坏既有经验。

2. **宠物等级是否始终遵守人物等级上限？**  
   **是。** `getPlayerPetMaxLevel = floor(state.level)`，上限域对齐 `Number.MAX_SAFE_INTEGER`，移除了未经批准的 `1e9` 钳位。当宠物在 `Lv.100` 击杀 `beyond_dao_1` 时仍严格止步 `Lv.100`，溢出经验留存 `pet.xp`；若读取旧档发现宠物等级高于当前人物等级，`normalizePetsState` 按 `xpBetweenPetLevelsBigInt` 退还经验并在 `BigInt` 域守恒对齐。

3. **人物升级后，宠物历史溢出经验是否正确追赶？**  
   **是。** `grantPlayerXp` 升级时通过 `catchUpOwnedPetsToPlayerLevel` 检查**全部已拥有宠物**的历史溢出经验，利用 `solvePetLevelUpBigInt`（指数探针 + `Number.MAX_SAFE_INTEGER` 域安全二分 + `<=16` 步有界修复）精确跃升且不超人物新等级、不清空超越新上限的多余溢出，并保证多次分段升级与单次批量升级结果 100% 相同且幂等。

4. **宠物属性是否在超高等级下稳定、单调、有限？**  
   **是。** Model B 在 `3 宠 × 3 阶 × 14 档等级（Lv.1 .. 9,007,199,254,740,991）` 共 126 条组合中全部有限、非负、严格单调不减，Lv.100 断点过渡平滑，Lv≥101 边际递增收敛，`pet_flame_qilin` 实测倍率为 **R23 `3.5294x`、R27 `4.1531x`、R28 `4.1979x`、R29 `4.3547x`、T1 渐近 `4.4998x`、T3 渐近 `5.1998x`**，全面符合已批准设计参数（[STAGE18_3B3_5_PET_MODEL_B_AUDIT.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_PET_MODEL_B_AUDIT.md)）。

5. **Model B 是否在面板、在线战斗、离线战斗中一致？**  
   **是。** 全源码审计与自动化比对证实 `ProgressionViews.tsx` 面板、`computeDerivedStats`、在线 `combatSystem.ts` 与离线 `offlineSystem.ts` 均调用唯一权威入口 `computePetBonuses`，无双套属性计算（[STAGE18_3B3_5_SOURCE_AUDIT.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_SOURCE_AUDIT.md)）。

6. **普通怪默认 50% 经验和 R29 特殊宠物经验是否正确？**  
   **是。** `resolvePetXpReward` 对未配置特殊经验的普通怪在 `BigInt` 域精确向下取整 `50%`；对全部 **11 个 R29 特殊 Boss**（`beyond_dao_1`: `8388608000000000000`, `beyond_dao_2`: `20971520000000000000`, `beyond_dao_3`: `41943040000000000000`, `beyond_dao_4..10`: `83886080000000000000`, `special_boss_copper_coffin_lord`: `125000000000000000000`）直读十进制字符串而不叠加 50%、零修改人物 `xpReward`。

7. **在线与离线结算是否一致？**  
   **是。** 在线与离线共用同一 `grantActivePetXpFromKill` 与 `grantPlayerXp`。6 类跨场景组合测试下，单杀奖励 `BigInt`、宠物总累计 `BigInt`、最终等级、剩余经验、溢出经验、Model B 四维与人物 `computeDerivedStats` 面板全部 **7/7 项 100% 一致**（[STAGE18_3B3_5_ONLINE_OFFLINE_PARITY.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_ONLINE_OFFLINE_PARITY.md)）。

8. **R23–R29 合法成长路径是否存在断层或属性倒挂？**  
   **否，全闭环稳定。** 时序推进管线 `P0(R27) → P1(V1–V10 + 大坝渡劫 + R28) → P2(宗门+出战赤焰幼麟+鲲鹏第4阶段)` 无阻塞；`R23–R29 × 3 档投入 × 3 流派（72 组纯击杀成长构建）` Boss TTK 偏差严格 **`0.00%`**（远低于 5% 红线），`beyond_dao_4` 单杀合理升至 `Lv.11,978,004`、铜棺之主单杀 `Lv.14,010,468`，未击穿任何关卡难度或装备推进顺序（[STAGE18_3B3_5_R23_R29_PROGRESSION_AUDIT.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_R23_R29_PROGRESSION_AUDIT.md)）。

9. **旧存档迁移是否守恒？**  
   **是。** 原版、`B-3-1..B-3-4` 各代存档、`WDCS1.` 加密存储、JSON 导入导出与 3 次连续重载全部幂等无损；`>MAX_PET_XP_BIGINT` 持久化按 fail-closed 拒存并保护原 `localStorage` 不被破坏（[STAGE18_3B3_5_SAVE_COMPATIBILITY.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_SAVE_COMPATIBILITY.md)）。

10. **原版、Mod、V11、Mod 境界冻结和其他已验收系统是否保持安全？**  
    **是。** 全仓库 **18 套测试共 343 / 343 项全部 PASS**，`V11` 两尊 Boss 保持 `1000T (1e15)` / `5000T (5e15)` 原貌，`perfect_zhetian` Mod OFF 时干净回落原版，Mod 境界冻结与 R28 开荒装备闭环完好无损。

---

## 三、P0 / P1 / P2 风险汇总与后续建议

- **P0 = 0**，**P1 = 0**，**P2 = 2**：
  1. **P2-1**：`pet.stageTier` 目前无游戏内正常升阶路径（恒定 `stageTier = 1`），仅存在外部 JSON 篡改输入极大数值时未设硬阶位上限的问题（极值触及 `Infinity` 已由 `computePetBonuses` fail-closed 拦截）；建议待后续立项“灵兽升阶玩法”时再同步约定正式 `MAX_PET_STAGE_TIER`。
  2. **P2-2**：定时高冷却 Boss 离线固定窗口估算 TTK 统计口径差异，及未配 `petXpReward` 且超过 `Number.MAX_SAFE_INTEGER` 的外部通用数字输入原生浮点丢精（已由 `legacyPrecisionLost: true` 如实告警）。

---

## 四、全套 14 份正式验收交付物清单

1. [STAGE18_3B3_5_SOURCE_AUDIT.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_SOURCE_AUDIT.md)
2. [STAGE18_3B3_5_PET_XP_CONSERVATION.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_PET_XP_CONSERVATION.md)
3. [STAGE18_3B3_5_PET_LEVEL_CURVE_AUDIT.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_PET_LEVEL_CURVE_AUDIT.md)
4. [STAGE18_3B3_5_PET_MODEL_B_AUDIT.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_PET_MODEL_B_AUDIT.md)
5. [STAGE18_3B3_5_R23_R29_PROGRESSION_AUDIT.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_R23_R29_PROGRESSION_AUDIT.md)
6. [STAGE18_3B3_5_ONLINE_OFFLINE_PARITY.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_ONLINE_OFFLINE_PARITY.md)
7. [STAGE18_3B3_5_SAVE_COMPATIBILITY.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_SAVE_COMPATIBILITY.md)
8. [STAGE18_3B3_5_REGRESSION_REPORT.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_REGRESSION_REPORT.md)
9. [STAGE18_3B3_5_KNOWN_ISSUES.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_KNOWN_ISSUES.md)
10. [STAGE18_3B3_5_FINAL_ACCEPTANCE_REPORT.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_FINAL_ACCEPTANCE_REPORT.md)
11. [STAGE18_3B3_5_TEST_MATRIX.csv](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_TEST_MATRIX.csv)
12. [STAGE18_3B3_5_REALM_BUILD_MATRIX.csv](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_REALM_BUILD_MATRIX.csv)
13. [STAGE18_3B3_5_PET_GROWTH_MATRIX.csv](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_PET_GROWTH_MATRIX.csv)
14. [STAGE18_3B3_5_ONLINE_OFFLINE_PARITY.csv](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_ONLINE_OFFLINE_PARITY.csv)
