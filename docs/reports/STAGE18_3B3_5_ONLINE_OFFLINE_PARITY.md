# Stage 18.3-B-3-5｜在线/离线七维组合一致性报告（Online / Offline Parity Audit）

- 基线分支：`test/stage18-3b1-v2-real-progression`
- 审计基线：`224c9d955b0da32b113a831cb04a385bf473fba8`
- 实测对照表：[STAGE18_3B3_5_ONLINE_OFFLINE_PARITY.csv](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B3_5_ONLINE_OFFLINE_PARITY.csv)

---

## 1. 七项终验一致性指标

在同等初始人物、出战宠物与精确匹配击杀次数的条件下，验证以下 **7 个维度** 100% 一致：

1. 单杀奖励 `BigInt`（`resolvePetXpReward`）；
2. 宠物总累计经验 `BigInt`；
3. 宠物最终等级（`pet.level`）；
4. 宠物当前级剩余经验 `BigInt`；
5. 宠物封顶溢出经验 `BigInt`；
6. Model B 四维属性（`atk / def / maxHp / cultivationPct`）；
7. 人物最终衍生面板（`computeDerivedStats`：`atk / def / maxHp / cultivationRate`）。

---

## 2. 六类代表场景实测矩阵

| 用例 ID | 怪物 ID | 击杀数 | 单杀奖励 BigInt | 在线/离线等级 | 在线/离线剩余 BigInt | 总累计 BigInt | 溢出 | Model B 四维一致 | 人物衍生面板一致 |
|---|---|---:|---:|---:|---:|---:|---:|:---:|:---:|
| `PARITY_WILD_RABBIT_BATCH` | `wild_rabbit` | `26` | `7` | `50 == 50` | `182 == 182` | `782495` | `0` | `true` | `true` |
| `PARITY_CATCHUP_ON_KILL` | `wild_rabbit` | `26` | `7` | `2 == 2` | `182 == 182` | `307` | `0` | `true` | `true` |
| `PARITY_BEYOND_DAO_1` | `beyond_dao_1` | `1` | `8388608000000000000` | `4877266 == 4877266` | `877918766315` | `8388608000000000000` | `0` | `true` | `true` |
| `PARITY_BEYOND_DAO_4` | `beyond_dao_4` | `1` | `83886080000000000000` | `11978004 == 11978004` | `14457919748072` | `83886080000000000000` | `0` | `true` | `true` |
| `PARITY_BEYOND_DAO_10` | `beyond_dao_10` | `1` | `83886080000000000000` | `11978004 == 11978004` | `14457919748072` | `83886080000000000000` | `0` | `true` | `true` |
| `PARITY_COPPER_COFFIN` | `special_boss_copper_coffin_lord` | `1` | `125000000000000000000` | `14010468 == 14010468` | `16310060630288` | `125000000000000000000` | `0` | `true` | `true` |

---

## 3. 结论

在线战斗与离线挂机调用同一个 `grantActivePetXpFromKill` 与 `grantPlayerXp` 结算通路，**6 / 6 组合场景全部 7 项指标 100% 比特级一致**，不存在经验分歧、求解分歧或属性面板分歧。
