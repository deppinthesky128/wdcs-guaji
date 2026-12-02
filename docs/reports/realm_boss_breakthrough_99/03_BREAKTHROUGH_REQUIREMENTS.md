# R22–R28 高阶突破门槛配置与 R29 保留核验

## 1. `src/game/data/realms.ts` 突破要求配置对照表

| 目标境界 index | 突破路径 | 新增 `requiredBossCategoryKills` | 原有条件（修为/丹药/技能/试炼首领/Mod探索） |
|---:|---|---|---|
| 0..22 | 凡人武侠 → 真仙 | `undefined`（未新增） | 100% 保持原状，R22 及之前不受新要求影响 |
| 23 | R22 真仙 → R23 金仙 | `{ zhenxian: 99 }` | 完整保留 |
| 24 | R23 金仙 → R24 太乙金仙 | `{ jinxian: 99 }` | 完整保留 |
| 25 | R24 太乙金仙 → R25 大罗金仙 | `{ taiyi: 99 }` | 完整保留 |
| 26 | R25 大罗金仙 → R26 仙尊 | `{ daluo: 99 }` | 完整保留 |
| 27 | R26 仙尊 → R27 仙王 | `{ xianzun: 99 }` | 完整保留 |
| 28 | R27 仙王 → R28 准仙帝 | `{ xianwang: 99 }` | 完整保留 |
| 29 | R28 准仙帝 → R29 仙帝 | `{ xianzun: 999, xianwang: 999, quasidi: 999 }` | 三项独立 AND 门槛及全部技能/EX+++/UEX/试炼首领条件 100% 不变 |

---

## 2. 突破判断与 UI 消费一致性审计

全仓检索 `attemptRealmBreakthrough`、`checkBreakthroughRequirements` 及 `state.realmIndex` 写入口确认：
- 正式玩法中唯一境界突破入口为 `src/App.tsx:handleBreakthrough` → `realmSystem.ts:attemptRealmBreakthrough`，不存在绕过 `checkBreakthroughRequirements` 的快捷/自动突破路径（`App.tsx` 中其余 `realmIndex` 赋值均为开发者沙盒专用阶段跳转工具）。
- `attemptRealmBreakthrough` 只消耗修为与突破灵材，**不清零、不扣减** `state.bossCategoryKills`；同一分类超过 99 的多余击杀与其余 9 个分类的累计击杀数均永久保留。
- `CultivationView.tsx` 直接消费 `checkBreakthroughRequirements(state)` 返回的 `checks`：
  - 未达标时展示 `诛灭[分类名称]：未达标 · cur / 99`，并在下方列出当前境界/模式下**已解锁或可合法解锁**的对应分类首领来源按钮（复用 `onGoToTrialBoss`）；
  - 达标后展示 `已达成 · cur / 99`。
