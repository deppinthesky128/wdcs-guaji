# Stage 18.7-R1｜R22–R29 突破规则与无绕过审查

## 1. 境界门槛配置精确核查

- **证据等级**：`[已通过源码证据确认]` + `[已通过测试确认]`
- **核心文件**：[realms.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/realms.ts#L662-L815)、[realmSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/realmSystem.ts#L381-L526)

| 境界跳转 | 索引 (`REALMS[i]`) | 原有修为/丹药/技能/试炼条件 | `requiredBossCategoryKills` 实测配置 | 状态 |
|---|---|---|---|---|
| R00 – R22（含 `R21 -> R22`） | `0..22` | 原封保留 | `undefined`（未新增） | `[已通过测试确认]` |
| `R22 真仙 -> R23 金仙` | `REALMS[23]` | `cultivationXp` + `pill_golden_immortal` | `{ zhenxian: 99 }` | `[已通过测试确认]` |
| `R23 金仙 -> R24 太乙金仙` | `REALMS[24]` | `cultivationXp` + `pill_taiyi_immortal` + `woodcutting/hunting/mining: 75` + `anlan_projection` | `{ jinxian: 99 }` | `[已通过测试确认]` |
| `R24 太乙 -> R25 大罗金仙` | `REALMS[25]` | `cultivationXp` + `pill_daluo_immortal` | `{ taiyi: 99 }` | `[已通过测试确认]` |
| `R25 大罗 -> R26 仙尊` | `REALMS[26]` | `cultivationXp` + `pill_immortal_venerable` + 5 采集 Lv.85 + `forbidden_zone_shadow` | `{ daluo: 99 }` | `[已通过测试确认]` |
| `R26 仙尊 -> R27 仙王` | `REALMS[27]` | `cultivationXp` + `pill_immortal_king` + 5 采集 Lv.90 + `sea_king_remnant` | `{ xianzun: 99 }` | `[已通过测试确认]` |
| `R27 仙王 -> R28 准仙帝` | `REALMS[28]` | `cultivationXp` + `pill_quasi_emperor` + 5 采集 Lv.95 + `dark_quasi_emperor_echo` | `{ xianwang: 99 }` | `[已通过测试确认]` |
| `R28 准仙帝 -> R29 仙帝` | `REALMS[29]` | 原 `requireAllGatheringMax`, `requireAllCombatAndImmortalSkillsMax`, `minEx3Talents: 10`, `minUexTalents: 1`, `corpse_emperor_remnant` 完整保留 | `{ xianzun: 999, xianwang: 999, quasidi: 999 }` | `[已通过测试确认]` |

---

## 2. 校验与执行路径审查

1. **`checkBreakthroughRequirements`**（`realmSystem.ts:381-412`）：
   - 通过 `sanitizeBossKillCount(state.bossCategoryKills?.[cat])` 读取计数（防负值、`NaN`、非数字绕过）。
   - 满足判定为 `cur >= reqCnt`（严格 98 拦截、99 放行、100 放行）。
   - 其他 9 个无关分类即使全部 `999`，当前要求分类未满 99 时仍严格拦截。
   - **AND 叠加关系**：缺丹药 / 缺修为 / 缺试炼首领 / 缺古迹主线探索（Mod 开启）时，即使首领击杀数 >= 99 仍无法突破；**无任何替代或绕过旧门槛的分支**。
2. **`attemptRealmBreakthrough`**（`realmSystem.ts:451-530`）：
   - 开头强制复查 `checkBreakthroughRequirements(state)`，不存在独立绕过突破方法。
   - 仅消耗 `cultivationXp` 与 `requiredItems`，**绝不扣减或重置 `bossCategoryKills`**。
   - 正常调用 `syncDaoTreePointsForRealm(state)`、`freezeModRealmStatusOnBreakthrough(state)`、`grantUnspentAttrPoints` 与 `syncUnlockedMaps(state)`。

---

## 3. UI 展示与交互指引审查

- **核查文件**：[CultivationView.tsx](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/CultivationView.tsx#L200-L226)、[App.tsx](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/App.tsx#L1122-L1168)
- `engine.test.ts` 第 12883–12918 行使用 `renderToStaticMarkup` 验证：
  - 未达标（`12/99`）时展示中文名称 `真仙级首领`、`12 / 99` 及按钮文案 `前往【天穹雄关】挑战【域外天尊投影】`。
  - 已达标（`99/99`）时展示 `已达成 · 99 / 99` 且隐藏跳转指引。
  - 若配置异常导致来源为空，显示 `bossCategoryMissingConfig` 中文提示。
- `App.tsx` `handleGoToTrialBoss` 对未解锁地图安全跳转 `'map'` 页签并弹提示。
- **边界标注**：以上 React UI 交互经静态 SSR 与事件流核验通过，**浏览器真实点击切换渲染属于 `[尚未验证]`**。
