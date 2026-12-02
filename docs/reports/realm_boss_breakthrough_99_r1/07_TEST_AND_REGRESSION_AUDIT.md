# Stage 18.7-R1｜测试质量、构建验证与遗留测试兼容性审查

## 1. 本次实际执行的只读验证汇总

所有命令均直接在 `main` 当前工作区运行（`135` 项受保护历史资产全程 `sha256sum` **135/135** 未发生任何写入或改动）：

| 检查项目 | 命令 | 实际结果 | 备注 |
|---|---|---|---|
| TypeScript 全仓类型检查 | `npm run lint` (`tsc --noEmit`) | **PASS**（退出码 0） | 覆盖全部生产源码与 23 个测试文件类型校验 |
| Vite 生产打包 | `npm run build` (`vite build`) | **PASS**（1771 modules，`2.25s`） | 生成 `dist/index.html`、`css` 与 `js` |
| 9 个无文件写入测试套件 | `node --import tsx --test`（见下表） | **PASS（304 tests / 1 suite / 304 pass / 0 fail）** | 含 `R22-R28 10.1~10.6` 与 `Stage 18.6-B0+R2` 全量专项测试 |
| 135 项历史受保护资产校验 | `sha256sum -c /tmp/r1_audit_baseline_sha256.txt --quiet` | **PASS（135/135）** | 45 CSV + 82 阶段报告 + 8 前置报告零漂移 |

### 本次实跑通过的 9 个无写入测试文件清单

1. [engine.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/engine.test.ts)（含第 `12664–13212` 行新增 `R22-R28 10.1` 至 `10.5 & 10.6` 全部通过）
2. [globalBalance.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/globalBalance.test.ts)
3. [stage18Audit.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18Audit.test.ts)
4. [stage18_3a.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3a.test.ts)
5. [stage18_3b1.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1.test.ts)
6. [stage18_3b1_mod_realm_lock.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_mod_realm_lock.test.ts)
7. [stage18_3b1_v2_1_r1_1_1.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_v2_1_r1_1_1.test.ts)
8. [stage18_5b.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_5b.test.ts)
9. [stage18_6b0_save_safety.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_6b0_save_safety.test.ts)

---

## 2. 新增测试（`R22-R28 10.1~10.6`）独立质量审查

- **源码范围**：[engine.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/engine.test.ts#L12664-L13212)、[stage18_3b1_mod_realm_lock.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_mod_realm_lock.test.ts#L32)
- **评价**：
  - 全程使用确定性输入（`() => 0.5` RNG、固定时间戳 `1_700_000_000_000`），无随机竞态或顺序耦合。
  - **真函数实测**：未采用注释或空壳桩函数，实际调用了 `resolveBossCategory`、`tickCombat`、`calculateAndApplyOfflineProgress`、`parseSaveJson`、`exportEncryptedSave`、`importEncryptedSave`、`checkBreakthroughRequirements`、`attemptRealmBreakthrough`、`renderToStaticMarkup(CultivationView)`、`getBreakthroughBossSourcesForCategory` 等核心链条。
  - 反例覆盖完整：包含普通/精英/宝箱怪、失败阵亡、冷却空转、未分类原版 Boss、`NaN`/负数/非整数边界、98 拦截 vs 99 通过、缺丹药不绕过、多次重载幂等、大小于图鉴回填等关键场景。

---

## 3. 重大发现：`R1-ISSUE-01`（`P2` 阻塞问题）与历史 CSV 测试兼容性审查

> [!CAUTION]
> **`R1-ISSUE-01`（`P2` 阻塞项）— `[已通过源码证据确认]`**：
> [stage18_3b3_5_r2_realm_breakthrough.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r2_realm_breakthrough.test.ts) 属于 [package.json](file:///home/antigravity/deppinthesky128/wdcs-guaji/package.json#L12) 默认 `"test"` 脚本的一部分，且在本次待审变更中被修改了第 `163–167` 行（补入 `zhenxian/jinxian/taiyi/daluo: 0`）。然而，**同文件内另有 3 处断言仍固守旧版（R00–R28 无 `requiredBossCategoryKills`、存档仅 6 键）规范，在当前生产代码下必然失败**：
> 1. **`L297–L304`**：`for (let i = 0; i <= 28; i++)` 断言 `REALMS[i].breakthroughReq.requiredBossCategoryKills === undefined`，与 `REALMS[23..28]` 新增的 `{ zhenxian: 99 } .. { xianwang: 99 }` 直接冲突。
> 2. **`L447–L454`**：`assert.deepEqual(parsedLow.bossCategoryKills, { xianzun: 10, xianwang: 100, quasidi: 500, xiandi: 0, jidao: 0, beyond_jidao: 0 })` —— `parseSaveJson` 当前强制返回全部 10 键，深比较必败。
> 3. **`L502–L509`**：`assert.deepEqual(migrated.bossCategoryKills, { xianzun: 0, ..., beyond_jidao: 0 })` —— `migrateBossCategoryKillsFromCodex` 返回 10 键，深比较必败。

### 其余未在主工作区执行的 14 个 CSV 写入类测试现状

- 以下 14 个测试因会在运行期改写仓库内受保护 `docs/reports/STAGE18_3*.csv`，本只读审查阶段严禁直接触发执行，列作 `[未在本阶段主工作区直接跑完]` / `[存在风险]` 项：
  `stage18_3b1_v2_1_r1_1.test.ts`, `stage18_3b1_v2_1_r1.test.ts`, `stage18_3b1_v2_1.test.ts`, `stage18_3b1_v2.test.ts`, `stage18_3b3_1_pet_bigint.test.ts`, `stage18_3b3_2_pet_curve_catchup.test.ts`, `stage18_3b3_2_r1_1_audit.test.ts`, `stage18_3b3_2_r1_audit.test.ts`, `stage18_3b3_3_pet_scale_model_b.test.ts`, `stage18_3b3_4_pet_special_rewards.test.ts`, `stage18_3b3_5_final_acceptance.test.ts`, `stage18_3b3_5_r1_1_evidence_audit.test.ts`, `stage18_3b3_5_r1_real_progression.test.ts`, `stage18_3b3_5_r2_realm_breakthrough.test.ts`。
- 静态检索整个 `src/game/*.test.ts` 后确认（`R1-OBS-03`, `P3`）：
  - [stage18_3b3_5_r1_1_evidence_audit.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_1_evidence_audit.test.ts#L209) 与 [stage18_3b3_5_r1_real_progression.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_real_progression.test.ts#L1181) 中仅残留 `r29Derived.bossCategoryKills ?? { 6 键 }` 的旧兜底字面量；由于前置 `r29Derived` 由 `createInitialGameState` 构建且自带 10 键，该空值合并分支在运行期不会触发。
  - 上述测试文件中亦未再发现类似 `L297/447/502` 的“断言 R23–R28 无首领门槛或 6 键精确 `deepEqual`”冲突。
