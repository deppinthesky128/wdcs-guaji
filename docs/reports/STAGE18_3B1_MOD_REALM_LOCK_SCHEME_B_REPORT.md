# Stage 18.3-B-1 Mod 境界锁方案 B 修订验收报告

> **阶段名称**：Stage 18.3-B-1 Mod 境界锁方案 B 修订（突破金仙时持久化永久冻结 Mod 状态）  
> **测试分支**：`test/stage18-3b1-v2-real-progression`  
> **基线提交**：`024b8d199ada098ebffdffa61f0938d4fb8b716a`  
> **main 提交**：`43960a33fd0d981082d1d0d5ad960439d499cccc`（严格保持未改动、未合并）  
> **最终结论**：**PASS**

---

## 一、修改说明

将此前“金仙及以上允许开启一次、开启后锁定”的规则修订为 **方案 B**：

- `realmIndex <= 22`（第 23 个境界 [`真仙`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/realms.ts#L629-L653) 及以下）：Mod 处于未冻结状态，允许玩家自由开启或关闭。
- `realmIndex > 22`（突破进入 [`金仙`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/realms.ts#L655-L675) `index: 23` 及以上）：在突破发生的瞬间持久化记录并永久冻结玩家当时的 Mod 启用/关闭状态——若突破时开启则永久开启（禁止关闭），若突破时关闭则永久关闭（禁止开启），拒绝一切玩家入口与页面层面的切换绕过。

涉及最小修改范围：
1. [types.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/types.ts#L3369-L3388)：新增 `ModRealmFreezeStatus` 与 `ModRealmFreezeRecord`，挂载至 `ModInstallRecord.realmFreeze`。
2. [modSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/modSystem.ts#L78-L300)：修订 `MOD_TOGGLE_REALM_LOCK_CONFIG.allowEnableWhenDisabled = false`，新增 `ensureModInstallRecord`、`freezeModRealmStatusOnBreakthrough`、`normalizeModRealmFreezeState` 并扩展 `getModToggleLockStatus`（返回 `freezeStatus` 与 `frozenAtRealmIndex`）。
3. [realmSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/realmSystem.ts#L458-L461)：在 [`attemptRealmBreakthrough`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/realmSystem.ts#L433-L518) 中 `state.realmIndex += 1` 后立即调用 `freezeModRealmStatusOnBreakthrough(state)`。
4. [characterAppearanceSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/characterAppearanceSystem.ts#L172-L315)：将 `getModToggleLockStatus` 校验置于 [`toggleModPack`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/characterAppearanceSystem.ts#L172-L315) 最前端（早于任何字段初始化或写入），确保被拒绝时整个 `GameState` 零变更，并在更新 `installedMods` 时保留 `realmFreeze`；严格隔离 `bypassRealmLock` 仅作历史测试夹具使用。
5. [saveSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L187-L192)：新建存档初始化 `realmFreeze: { status: 'unfrozen' }`；读档 `parsePlainSaveJson` 保留并调用 `normalizeModRealmFreezeState(merged)` 进行旧档兼容与防篡改自愈。
6. [ProgressionViews.tsx](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/ProgressionViews.tsx#L604-L668)：金仙及以上冻结开启显示 `已锁定 · Mod永久启用`，冻结关闭显示 `已锁定 · Mod永久关闭`，两种冻结状态下按钮均严格禁用并显示锁定原因；真仙及以下维持原有自由操作按钮。
7. 测试与历史测试夹具兼容：[stage18_3b1_mod_realm_lock.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_mod_realm_lock.test.ts)（新增方案 B 全 15 项场景专项测试），以及仅为高境界内部桶序列化测试/V2 pre-P0 测试运行器保留严格隔离的 `{ bypassRealmLock: true }`（[engine.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/engine.test.ts) 与 [stage18_3b1_v2_runner.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_v2_runner.ts#L1600)）。

---

## 二、冻结状态存档结构说明

挂载在 `GameState.modConfig.installedMods[modId].realmFreeze`：

```ts
export type ModRealmFreezeStatus = 'unfrozen' | 'frozen_enabled' | 'frozen_disabled';

export interface ModRealmFreezeRecord {
  status: ModRealmFreezeStatus;
  frozenAtRealmIndex?: number;
  frozenAtTimestamp?: number;
}
```

- `'unfrozen'`：尚未触发冻结（`realmIndex <= 22` 新档及老档默认态）。
- `'frozen_enabled'`：突破或首次读档规范化时处于开启状态并永久锁定开启，保存当时突破境界 `frozenAtRealmIndex` 与时间戳 `frozenAtTimestamp`。
- `'frozen_disabled'`：突破或首次读档规范化时处于关闭状态并永久锁定关闭，保存当时境界 `frozenAtRealmIndex` 与时间戳 `frozenAtTimestamp`。

---

## 三、旧存档兼容与防篡改报告

由 `parsePlainSaveJson()` 调用 `normalizeModRealmFreezeState(merged)` 与运行期 `getModToggleLockStatus()` 双重保障：

| 存档情形 | 处理行为 | 验证结论 |
|---|---|---|
| A. 真仙及以下旧存档（`realmIndex <= 22` 缺失 `realmFreeze`） | 归一化为 `{ status: 'unfrozen' }`，不提前冻结 | `PASS`（Test 12） |
| B. 金仙及以上旧存档且 Mod 开启（缺失 `realmFreeze`） | 初始化为 `{ status: 'frozen_enabled', frozenAtRealmIndex: realmIndex }` 并阻止关闭 | `PASS`（Test 10） |
| C. 金仙及以上旧存档且 Mod 关闭（缺失 `realmFreeze`） | 初始化为 `{ status: 'frozen_disabled', frozenAtRealmIndex: realmIndex }` 并阻止开启 | `PASS`（Test 11） |
| D. 已保存冻结状态的存档 | 以持久化 `realmFreeze` 为准，原样保留 `frozenAtRealmIndex` 与 `frozenAtTimestamp`，重复归一化幂等 | `PASS`（Tests 8, 9, 13） |
| E. 缺失/被清空为 `'unfrozen'`/人为篡改 `settings.enabledMods` | 高境界下拒绝切换；重载或归一化时以 `realmFreeze` 自动纠偏 `settings.enabledMods`（关闭态同步清除 `aboveHeavens`） | `PASS`（Test 14） |

---

## 四、专项测试报告（`stage18_3b1_mod_realm_lock.test.ts`）

覆盖全部 15 项需求场景（共 9 个测试分组，Tests 257–265）：

- `Scheme B Config`：验证 `enabled=true`、`lockAfterRealmIndex=22`（`真仙`）、`lockDisableWhenEnabled=true`、`allowEnableWhenDisabled=false`（PASS）
- `Tests 1-2`：R00/R14/R22 真仙允许自由 `OFF->ON` 与 `ON->OFF`，且保持 `'unfrozen'`（PASS）
- `Tests 3 & 5`：通过真实 `attemptRealmBreakthrough` 从真仙突破至金仙（Mod 开启）后持久化冻结为 `'frozen_enabled'`（`frozenAtRealmIndex=23`），拒绝关闭且试炼 Boss `anlan_projection` 维持全局校准数值（PASS）
- `Tests 4 & 6`：通过真实 `attemptRealmBreakthrough` 从真仙突破至金仙（Mod 关闭）后持久化冻结为 `'frozen_disabled'`，拒绝开启（PASS）
- `Test 7`：仙王（27）、准仙帝（28）、仙帝（29）均无法改变冻结开启/关闭状态（PASS）
- `Tests 8-9`：明文 JSON 读档与 `WDCS1` 加密导出/导入均完整保留 `realmFreeze` 及不可切换约束（PASS）
- `Tests 10-12`：旧金仙（开启/关闭）与旧真仙存档兼容处理准确（PASS）
- `Tests 13-14`：重复归一化严格幂等；缺失、`unfrozen` 降级、篡改 `settings.enabledMods` 均无法解锁高境界 Mod（PASS）
- `Test 15`：拒绝切换时 `assert.deepEqual(stateAfter, stateBefore)` 验证全量 `GameState` 零变化（PASS）

---

## 五、全量校验报告

- **`npm run lint` / `npx tsc --noEmit`**：**PASS**（退出码 `0`）
- **`npm run build`**：**PASS**（`vite build` 转换 `1766 modules`，`2.17s` 构建完成）
- **`npm test`**：**`303 / 303 PASS`**（包含全部原有 `294` 项历史基线与 `9` 项方案 B 专项用例，`fail: 0`, `cancelled: 0`, `skipped: 0`, `todo: 0`, `44185.56 ms`）
- **浏览器 E2E**：
  - 宠物 UI 回归（`e2e_v2_1.py`）：**`E2E_V2_1_PASS: UI render, pet level display, setActivePet toggle, 0 console/page errors`**
  - 方案 B Mod 锁界面实测（`e2e_mod_lock.py`）：**`E2E_MOD_LOCK_SCHEME_B_PASS: realm<=22 free toggle, realm>22 frozen_enabled & frozen_disabled UI locked & persisted, 0 console/page errors`**

---

## 六、冻结边界确认

经 `git diff 024b8d199ada098ebffdffa61f0938d4fb8b716a --stat -- src/` 核验：未修改任何境界突破门槛、玩家属性、Boss 数值、装备/掉落、战斗公式、宠物经验与宠物数值、V11 原著保护规则及 R1/R1.1/R1.1.1 历史报告。测试期间触及的历史 `.csv` 已恢复。
