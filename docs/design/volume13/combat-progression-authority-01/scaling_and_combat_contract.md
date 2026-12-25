# XIII-COMBAT-PROGRESSION-AUTHORITY-01 战斗成长缩放契约

1. **功法 5 级效果倍率（D198-A1）**：[0, 0.30, 0.50, 0.70, 0.85, 1.00]（L0–L5），覆盖全部 36 门功法（含 6 门世界专属功法）。
2. **技能 10 级效果倍率（D198-A2）**：[0, 0.20, 0.30, 0.40, 0.50, 0.60, 0.70, 0.78, 0.86, 0.93, 1.00]（L0–L10），覆盖全部 27 门技能。
3. **缩放公式（D198-A3）**：加算项 bonusAtLevel = fullLevelBonus * effectScale；1基乘算项 multiplierAtLevel = 1 + (fullLevelMultiplier - 1) * effectScale；单次缩放。
4. **Fail-Closed 规则**：未提供等级上下文、缺失字段、NaN/Infinity/负值/非整数/越界等级统一按 0 贡献处理；未知技能分类 fail-closed 抛出错误。
5. **满级零漂移与底层不变量**：满级 L5/L10 与整改前相同构筑战斗输出完全一致；保持 CDR<=0.45、攻击间隔>=0.35s、非递归追击、Boss 阶段锁定与 FB01 P5。
