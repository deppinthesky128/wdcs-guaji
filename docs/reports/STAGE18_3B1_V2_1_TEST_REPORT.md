# Stage 18.3-B-1-V2.1 测试执行报告

> **执行环境**：Linux VM (`Node v22.23.5`, `tsx`, `vite 8.3.0`, `typescript 7.0.2`, `Google Chrome + Playwright`)  
> **Git 分支**：`test/stage18-3b1-v2-real-progression`（`main` 未改动，维持在 `43960a3`）

---

## 一、自动化校验总览

| 检查项目 | 命令 | 结果 | 耗时/规模 |
|---|---|---|---|
| TypeScript 类型检查 | `npm run lint` (`tsc --noEmit`) | **PASS (0 errors)** | 全仓源码与测试 |
| 生产前端构建 | `npm run build` (`vite build`) | **PASS** | 无报错/阻断警告 |
| 历史基础回归 + B1-1/B1-2 + V2 测试 | `npm test` (Tests 1–263) | **263 / 263 PASS** | 零删除、零跳过、零弱化 |
| V2.1 专项测试（PET-01..10 + 证据闭环 + Q1–Q10） | `src/game/stage18_3b1_v2_1.test.ts` (Tests 264–273) | **10 / 10 PASS** | ~1.3s（含 3 份 CSV 生成） |
| 全量测试合集 | `npm test` | **273 / 273 PASS** | `fail=0, skipped=0` |
| 真实 Chrome 端到端验证 | Playwright headless Chromium + `vite preview` | **PASS** | 0 console errors / 0 page errors |

---

## 二、V2.1 新增测试矩阵明细（`src/game/stage18_3b1_v2_1.test.ts`）

1. `PET-01 & PET-02`：从零击杀 15 只 `bamboo_wolf` 解锁 `pet_bamboo_hound`（`Lv.1/xp=0`），再连杀 10 只在线升至 `Lv.2`（`statAtkDelta=+5`）。
2. `PET-03`：在线连杀 12 只 `crimson_beast` 跨级升级并携带溢出经验，验证 `1e22` 终局经验安全封顶至 `Lv.99 / xp=0`（O(1) <= 98 步，< 1ms）。
3. `PET-04`：1 小时离线 `mine_rat` 刷怪（3,104 杀），`pet_iron_ape` 由 `Lv.1 -> Lv.26 (xp=15437)`，`atk +270`。
4. `PET-05 & PET-06`：`setActivePet(s, 'pet_not_real')` 拒绝非法出战；非出战的 `pet_flame_qilin` 经验保持 `Lv.1/xp=0`；收回 `setActivePet(s, null)` 战斗 `0` 增幅且重新出战保留 `Lv` 与 `xp`。
5. `PET-07 & PET-08`：干净 R20(Vanilla) 与 R27(Mod ON) 档案击败 `crimson_demon_lord` 从零解锁 `pet_flame_qilin` -> `setActivePet` -> 1 小时离线升至 `Lv.55 (xp=88835)`，原版零 Mod 状态泄露。
6. `PET-09 & PET-10`：升级后 `atk/def/maxHp/cultivationRate/combatPower` 全面提升，收回后同级攻击力正确回落；`exportSaveJson`/`importEncryptedSave` 完整往返，且异常旧存档（缺 `xp/stageTier`、无效 `activePetId`）通过 `normalizePetsState` 清洗通过。
7. `V2.1 Runner Integrity`：源码静态断言确认 `stage18_3b1_v2_runner.ts` 已彻底清除直接 `state.activity` 专修赋值与直接 `state.pets.activePetId` 赋值；在线/离线实测 `startImmortalBranchTraining`（含凡人阶段拒绝）与 `stopActivityIfLeavingCombatMap`。
8. `V2.1 HashState Audit`：16 项子系统变更敏感度测试 + 无序数组（`unlockedMaps / defeatedBosses / unlockedTitles / completedNodes / plotFlags / inventory`）反转排序不变性验证，17/17 全部通过（见 `STAGE18_3B1_V2_1_STATE_HASH_AUDIT.csv`）。
9. `V2.1 Independent Same-Seed Online vs Offline RNG Matrix + Q1-Q10 + R00 Wall`：5 组随机种子 × 2 早期/中期敌人 + R28 `end_quasidi_1..10` 全部以独立同种子 RNG 实例完成验证，胜负 `20/20 MATCH`、单杀宠物经验 `20/20 EXACT MATCH`，R00 Mod Wall 保持未动（见 `STAGE18_3B1_V2_1_ONLINE_OFFLINE_RNG_PARITY.csv`）。
10. `V2.1 Resource Ledger Closure Micro-Chain`：实测 NPC 商店购买、采矿、锻造（`forge_copper_ring`）、称号佩戴、天赋尝试、Boss 解锁 `pet_flame_qilin` -> `setActivePet` -> 在线战斗升级全链条闭合。

---

## 三、端到端 Chrome Playwright 验证实录

- **步骤**：启动 `vite preview (127.0.0.1:4173)`，写入经 `exportSaveJson` 生成的加密测试存档（含已升级 `Lv.3` `pet_bamboo_hound` 与 `Lv.1` `pet_flame_qilin`），点击 `继续修行` 进入主界面，切换至 `灵兽图鉴` 页签，断言 `伙伴与灵兽` 卡片显示已升级等级并点击 `携带出战`（触发 `App.tsx` 中的 `setActivePet`），确认按钮切换为 `取消出战`。
- **结果**：`E2E_V2_1_PASS`，0 console errors、0 page errors。
