# 原版与 Mod 双模式防死锁与可重复挑战路径验证

## 1. 双模式合法可刷 Boss 来源矩阵（R22–R27）

每项均已通过自动化双模式可达性测试（`R22-R28 10.3`）校验：所在地图在当前模式下可不依赖未来境界解锁、前置可合法达成、`tier === 'boss'`、`challengeable !== false`、且具备真实击杀与冷却后无限重复挑战机制。

| 当前境界 | 所需Boss分类 | 原版可刷Boss（Mod OFF） | Mod可刷Boss（Mod ON） | 结论 |
|---|---|---|---|---|
| **R22 真仙** | `zhenxian` | `天穹雄关`：`exotic_supreme_projection`（域外天尊投影）、`anlan_projection`（天外古王虚影） | `九天十地·帝关边荒`：`exotic_supreme_projection`、`anlan_projection`，以及 V5/V6 推荐 R22 区域首领（如 `boss_v5_ab_remnant_commander` 等 7 尊） | **PASS** |
| **R23 金仙** | `jinxian` | `北斗古星渊`（`minRealmIndex: 23`，Vanilla 下无需纪元线索即解锁）：`forbidden_zone_shadow`（绝域至尊投影） | `遮天纪元·紫山与荒古禁地`（R23 开启 `zhetian_beidou` 后解锁）：`forbidden_zone_shadow`；以及 V6/V7/V9 推荐 R23 区域首领（10 尊） | **PASS** |
| **R24 太乙金仙** | `taiyi` | `无尽仙海·终极古域`（`minRealmIndex: 24`）：`sea_king_remnant`（仙海巨头·暗渊仙王） | `仙域与界海终极古地`：`sea_king_remnant`；以及 V6/V7/V8/V9 推荐 R24 区域首领（15 尊） | **PASS** |
| **R25 大罗金仙** | `daluo` | `无尽仙海·终极古域`（`minRealmIndex: 24`）：`dark_quasi_emperor_echo`（终极古域·黑暗准仙帝投影） | `仙域与界海终极古地`：`dark_quasi_emperor_echo`；以及 V8/V9 推荐 R25 区域首领（10 尊） | **PASS** |
| **R26 仙尊** | `xianzun` | `诡异仙尊厄域`（`minRealmIndex: 26`）：`end_xianzun_1`–`end_xianzun_10`（第 1 席起即无前置可挑战，含后继序列化 10 尊） | `诡异仙尊厄域`：`end_xianzun_1`–`10`；以及 V9 `v9_dark_tide_waters`：`boss_v9_dt_tide_harbinger` | **PASS** |
| **R27 仙王** | `xianwang` | `诡异仙王古渊`（`minRealmIndex: 27`）：`end_xianwang_1`–`end_xianwang_10`（第 1 席起即可挑战，含后继 10 尊） | `诡异仙王古渊`：`end_xianwang_1`–`10`；V9/V10 推荐 R27 区域首领（11 尊）；以及 V11 `v11_boss_ashen_ferryman`（灰血摆渡灵） | **PASS** |

---

## 2. Mod 境界冻结兼容核验

- **R22 及以前自由切换**：Mod 启停切换不会清除任何 `bossCategoryKills` 累计进度。
- **R23 及以上永久冻结（方案 B）**：
  - 在 R22 满足 99 只真仙级首领并关闭 Mod → 可沿原版路径合法突破至金仙并冻结为 `frozen_disabled`；
  - 在 R22 满足 99 只真仙级首领并开启 Mod → 可沿 Mod 路径合法突破至金仙并冻结为 `frozen_enabled`。
- 不修改鲲鹏五阶封印、原著不可挑战契约及各 Boss 基础属性/冷却参数。
