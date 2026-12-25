# D198-B-R1 战斗技能分类系数正式权威补充（WP-00 / D200）

- **补充编号**：`D198-B-R1`（补充并修订 `XIII-COMBAT-PROGRESSION-AUTHORITY-01` 中 `D198-B` 节；不覆盖任何历史冻结文件）
- **旧版源码实证**（固定基线 `bac66f155d49c1ab4c211570bb41f6cb992bd530`，`src/game/volume13/combat/techniqueSkillService.ts` 第 64 行）：
```ts
    const s = V13_SKILL_MAP[sid];
    const daoAffinity = primaryDaoId && s.daoId === primaryDaoId ? 1.2 : 1.0;
    const catBonus = s.category === 'ultimate' ? 0.06 : s.category === 'core' ? 0.04 : 0.025;
    activeSkillAdd += catBonus * daoAffinity;
    if (s.daoId === 'DAO-06' || s.daoId === 'DAO-08') counterWinAdd += 0.04;
```
- **正式裁决分类系数**：
  - `basic = 0.025`
  - `secret = 0.025`
  - `ultimate = 0.06`（确认 R1 生产值正确，严禁降为 `0.025`）
  - 移除无效 `core` 分类；未知分类继续 fail-closed 拒绝抛出异常。
- **保持不变的正式成长曲线**：
  - 功法 5 级：`[0, 0.30, 0.50, 0.70, 0.85, 1.00]`
  - 技能 10 级：`[0, 0.20, 0.30, 0.40, 0.50, 0.60, 0.70, 0.78, 0.86, 0.93, 1.00]`
