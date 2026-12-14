# Stage XII-CONTENT-02-IMPL-B｜第二篇·天帝葬坑三图正式内容实施

**CONDITIONAL PASS**。葬坑三图 18 个节点、3 项主线深化、3 项独立支线、三棺封印阵、守棺仙帝【帝尸回生】、3 件遗物与【万帝守墓人】成就均已接入正式注册；P0 锁血、单次复苏、奖励唯一性、在线/离线阶段定义与旧档保护通过专项验证。保留项为：常规合法 A 类样本（XI-17 终章直入葬坑）在正式入口对守棺仙帝只能安全撤回（21.5s、仅进入阶段一），未见击杀；本阶段未调整任何 Boss 数值、未使用后置装备，等待 GPT 对该平衡事实裁决。另因测试环境限制，构建需在非沙箱环境执行（沙箱内 `cpSync` 返回 EIO）。

## 1. Git 基线与提交链

- 仓库 `deppinthesky128/wdcs-guaji`，父分支 `test/xii-content-02-impl-a`，父提交 `401f924f24b67c2059fadd81a82e146582b9a2da`，父 Tree `c0dbd9f5098d50da7673bc2677a8843f28ed4eb5`。
- 独立工作区 `R:/wdcs/xii-content-02-impl-b`，从固定父提交快照建立；导入时以 `git write-tree` 复核 Tree 与父 Tree 逐字节一致。
- 实施分支 `test/xii-content-02-impl-b`：
  - `ef64ba952bcabc974a6901f75cb1d1fe9ee1d63c` feat(v12): register emperor tomb maps, quests, array and guardian phases
  - `608c4f295edb597252daff55b6550665b7104f0a` feat(ui): surface tomb side quest, relics, guardian revival and heal feedback
  - `671e88906be55f590a0522e25ebe83028ed10e54` test(v12): verify tomb registration, P0 revival safety and production audit
  - `7c527cdb08a03ad980970136c42a8397ed56913e` fix(test): type tomb registry assertions under strict TypeScript（仅类型标注，不改断言）
  - 本报告为最终提交，SHA 见发布回执。
- `main` 在实施前后均为 `c795116671eca35e4986c8c38813f89dac7d8079`；未合并、未强推、未创建 PR、未启动 IMPL-C。

## 2. 三图 18 个节点实际注册

`src/game/data/tombCryptData.ts` 定义正式内容，`volume12WorldData.ts` 接入 `VOLUME12_NODES`。分类与 FINAL 完全一致：主线 5、支线 7、隐藏 3、重复 3；其中 3 个复用旧主线节点。

| 图 | 节点 | 分类 | 交互 | 首次奖励 |
|---|---|---|---|---|
| XII-04 | `node_v12_m04_tomb_survey` | old 主线 | timed 2s | 150 万 + 葬土玄铁×2 + 双旗标 |
| XII-04 | `node_v12_m04_nameless_tomb_stele` | C 支线 | timed 4s | 90 万 + 玄铁×2 + `flag_v12_m04_stele_rubbed` |
| XII-04 | `node_v12_m04_emperor_bone_deposit` | C 支线 | timed 5s | 110 万 + 玄铁×2 + `flag_v12_m04_bones_identified` |
| XII-04 | `node_v12_m04_ancient_war_scars` | C 支线(补) | investigate | 130 万 + `flag_v12_m04_emperor_life_restored` |
| XII-04 | `node_v12_m04_untainted_remains` | D 隐藏 | npc_dialogue | 160 万 + 玄铁×3 + 隐藏旗标 |
| XII-04 | `node_v12_m04_burial_soil_stratum` | E 重复 | timed 15s / CD 60s | 90 万 + 玄铁×3；重复 40 万 + 玄铁 2–3 |
| XII-05 | `node_v12_m05_illusion_guard` | old 主线 | timed 2s | 150 万 + `flag_v12_m05_illusion_resisted` |
| XII-05 | `node_v12_m05_three_coffin_seal` | A 主线(机) | puzzle 3 阶 | 220 万 + 玄铁×3 + `flag_v12_puz_m05_coffins_sealed` |
| XII-05 | `node_v12_m05_coffin_eulogy` | C 支线 | timed 5s | 110 万 + 玄铁×2 + `flag_v12_m05_eulogy_decoded` |
| XII-05 | `node_v12_m05_mausoleum_seal_log` | C 支线(补) | timed 6s | 130 万 + L1×1 + `flag_v12_m05_seal_log_checked` |
| XII-05 | `node_v12_m05_sealed_emperor_will` | D 隐藏 | npc_dialogue | 170 万 + 玄铁×3 + 隐藏旗标 |
| XII-05 | `node_v12_m05_coffin_periphery` | E 重复 | timed 18s / CD 75s | 100 万 + 玄铁×3；重复 50 万 + 玄铁 2–3 + L1 12% |
| XII-06 | `node_v12_m06_duande_counsel` | old 主线 | npc_dialogue | 150 万 + 双旗标 |
| XII-06 | `node_v12_m06_revival_altar_hub` | B 主线 | timed 6s | 200 万 + 玄铁×3 + `flag_v12_m06_revival_hub_cut` |
| XII-06 | `node_v12_m06_emperor_seal_ruins` | C 支线 | timed 5s | 120 万 + 玄铁×2 + `flag_v12_m06_seal_ruins_checked` |
| XII-06 | `node_v12_m06_altar_power_outflow` | C 支线(补) | investigate | 150 万 + L1×1 + `flag_v12_m06_outflow_traced` |
| XII-06 | `node_v12_m06_empty_coffin_outside` | D 隐藏 | investigate | 190 万 + 清源稳神丹×1 + 隐藏旗标 |
| XII-06 | `node_v12_m06_black_coffin_residue` | E 重复 | timed 20s / CD 90s | 110 万 + 玄铁×3；重复 60 万 + 玄铁×3 + L1 18% |

新增一次性节点 15 个，零永久属性、零道痕、零研究增量。旧主线节点文本与判定列同步为 FINAL 口径（`帝尸异常调查` / `沉眠古棺调查` / `黑棺献祭阵（段德示警）`）。旧节点保留历史“无节点级任务门”行为（地图解锁与任务目标追认双重约束），以免回锁既有引用；新增节点的任务前置按 FINAL 强制。

## 3. 三项主线深化

任务 ID、原目标、原奖励与道痕来源不变，仅在末尾追加新目标：

- `q_v12_ch2_01_burial_waste`：无追加。
- `q_v12_ch2_02_emperor_mausoleum`：追加 `explore node_v12_m05_three_coffin_seal ×1`。
- `q_v12_ch2_03_coffin_cavern`：追加 `explore node_v12_m06_revival_altar_hub ×1`。

专项验证：未破阵时 `claimQuestReward(q_v12_ch2_02)` 被拒；未切断枢纽时 `claimQuestReward(q_v12_ch2_03)` 被拒；已领奖旧档不回滚、不重发道痕；古地府与支线均非前置。

## 4. 三项独立支线

| 任务 | 目标 | 遗物 | 奖励 |
|---|---|---|---|
| `q_v12_side_m04_nameless_emperor` | 无名葬碑 → 帝骨沉积区 → 古代帝战残痕 | XII-C04 `relic_xii_c04_nameless_emperor_rubbing` | 350 万 + 玄铁×4 |
| `q_v12_side_m05_last_voice_in_coffin` | 古棺祭文 → 封棺记录 | XII-C05 `relic_xii_c05_slumber_coffin_eulogy` | 400 万 + 玄铁×4 + L1×1 |
| `q_v12_side_m06_beyond_black_coffin` | 帝尸封禁遗迹 → 祭阵力量去向 | XII-C06 `relic_xii_c06_black_coffin_seal_shard` | 450 万 + 清源稳神丹×1 + `flag_v12_prep_tomb_coffin_ready` |

支线可“先探后接”，已满足目标按节点记录追认；`claimed` 后不重发。第三项支线的准备旗标实测产生 `dmgReductionMult ×0.65`，无永久属性。

## 5. 三个隐藏事件

`node_v12_m04_untainted_remains`（礼敬遗骸）、`node_v12_m05_sealed_emperor_will`（承接帝念）、`node_v12_m06_empty_coffin_outside`（查验空棺）均以正式节点旗标解锁，`requireMapABComplete = false`，不锁遗物、不锁主线；三分支/单回应首次结算后拒绝重复。

## 6. 三个重复节点

复用 IMPL-0 公共冷却引擎，`repeatableCooldowns[nodeId]` 独立计时；冷却内、取消、切图不结算；加速只缩读条不缩冷却；离线自然冷却支持单次结算。实测三节点首奖、复探、WDCS1 往返、冷却拦截、180 秒离线对照均只结算一次；道痕、研究、遗物、Boss 凭证、成就、L2 均无增量。

## 7. 三棺封印阵三阶段

`puz_v12_m05_three_coffin_seal` 注册于 `VOLUME12_PUZZLES`，绑定 `node_v12_m05_three_coffin_seal`，3 阶（寂灭/回生/黑祭），奖励为空，节点唯一支付 220 万 + 玄铁×3 + 削弱旗标。

专项实测：答错返回针对性提示、阶段不重置、可重试；跨图拒绝；离线结算上下文拒绝；每阶旗标持久化；WDCS1 往返后 `currentStage` 保留；`solved` 后幂等拒绝；无道痕/研究来源。

## 8. 守棺仙帝 S0–S3 战斗

Boss `v12_boss_tomb_coffin_emperor` 保持 Lv320 / HP 1.3e25 / ATK 4.4e23 / DEF 2.6e23 与既有基础属性；注册 `v12MechanismTag: 'v12_mech_tomb_coffin_revival'` 与三阶段：

| 阶段 | 名称 | 阈值 | 参数 |
|---|---|---|---|
| P1 | 葬灭帝躯 | 满血 | `dmgReductionBonus 0.24`；`periodicHeal cycle 10s / 2.5%` |
| P2 | 黑棺回生 | 1%（锁血） | `onEnterHealRatio 0.35 × reviveMult`；`invulnerableSec 0`；`atkMult 1.14`；单次 |
| P3 | 回生断绝 | 15%（锁血） | `atkMult 1.20`；真实归零才结算 |

削弱与复苏后生命：

| 样本 | 机关 | 枢纽 | 支线准备 | reviveMult | 复苏后生命 |
|---|---|---|---|---|---|
| S0 | — | — | — | 1.00 | 36% |
| S1 | ✓ | — | — | 0.65 | 23.75% |
| S2 | ✓ | ✓ | — | 0.52 | 19.2% |
| S3 | ✓ | ✓ | ✓ | 0.52 | 19.2% |

`evaluateV12ChannelBossAttenuation` 封底实测 `revive >= 0.45`、`periodic >= 0.40`、`dmgRed >= 0.50`。

## 9. 1e27 高伤锁血测试

以正式注册 Boss 定义、`initBossPhaseRuntimeState` + `applyDamageWithPhaseLocks` 执行：

- 满血受 1e27：停于 1% 阈值，进入【黑棺回生】，回血至 36%（S0），`revivals = 1`，`invulnerableSec = 0`。
- 复苏期再受 1e27：停于 15%，进入【回生断绝】。
- 再受 1e27：HP 归零；`revivals` 仍为 1。
- 周期回血 9.9s 不触发，满 10s 触发一次 3.25e23；进入 P2 后停止。
- 战斗重开 `channelTotals` 归零、阶段回到 P1，可再次触发单次复苏。

## 10. 单次复苏与奖励唯一性

触发锁血、进入 P2/P3 与真实归零的全过程未写入：击败记录、`flag_v12_ch2_boss_defeated`、任务完成、道痕来源、Boss 凭证、遗物账本、铜钱。仅在真实 `tickCombat` 击杀时一次性记录，`defeatedBosses` 与 `dao_boss_tomb_coffin` 各 1 条，任务奖励与掉落各 1 次。

## 11. 真实角色合法通关

**A 类（低成长对照，真实）**：XI-17 正常结局 → `enterVolume12` → XII-04 → XII-05 → XII-06 → 守棺战。装备为既有 6 件 +0（`eq_xiandi_dawn_halberd`、`eq_xiandi_eternal_robe`、`eq_jidao_origin_armor`、`eq_beyond_origin_warcloak/greaves/talisman`），无 +10、无后置功法、无 XII-10 装备、无 peak、无古地府前置。真实面板：

| 项目 | 数值 |
|---|---|
| ATK | 8.527e22 |
| DEF | 2.684e23 |
| MaxHP | 3.362e24 |

正式入口 `startCombatActivity` + `tickCombat` 结果：**未击杀**，阶段仅到 P1，21.5s 触发安全撤回；期间观察到周期回血，未发放任何击败奖励。该结果与 IMPL-A 的 A/B 差异一致，属冻结数值下的真实平衡事实，未调整 Boss 参数。

**隔离通关样本（非正常玩家声明）**：同一注册 Boss 与同一生产战斗入口，仅替换测试用高属性武器/护甲（`IMPL-B isolated sample`，不入正常玩家报告），用于验证阶段二/三、单次复苏、击杀奖励与通道完成。结果：进入 P1/P3（高伤单帧跨过 P2 显示窗口，`revivals = 1`）、击杀 1 次、掉落与任务奖励各 1 次、`flag_v12_ch2_channel_complete` 1 次、权限 `P0 → P1`、复活研究 5%。

## 12. 收藏及成就奖励到账

三件遗物均通过正式支线领奖取得，仅记 `volume12.xiiRelics`（code/channel/acquiredAt/sourceId），普通背包 0 件，拒售、拒重复。集齐后 `ach_v12_tomb_guardian` 自动到账 1,200 万铜 + 葬土玄铁×10 + 清源稳神丹×2，`rewarded: true`；重复同步、WDCS1 往返均零复领；未提前发放四极或三通道总收藏。

## 13. 旧档及六槽位

专项覆盖旧档：已 `claimed` 的 ch2 主线保持、`XII-06` 地图不回锁、未伪造机关进度/遗物/成就；旧档可回补三棺阵与枢纽并通过。坏结局只读锁沿用 `checkGlobalSaveWriteAccess`（IMPL-0 已覆盖，本阶段未新增旁路）。六槽位交错存读档由既有 `stage18_8_six_slot_saves` 与 C5/C6 回归覆盖，本次未改存档 Schema。

## 14. 配置生产对账

执行 `node --import tsx tools/audit-xii-channels.mjs`（未加 `--write`）：

- `IMPL-0A PASS 198 reachable`，FINAL 与机器清单逐字节一致，58 项奖励总额 165,500,000 不变。
- `IMPL-B PASS · 18 tomb nodes, 3 main + 3 side, 1 array, 3 relics, 1 collection, 3 phases`。
- 18 节点逐项字段、分组、奖励、旗标、耗时、重复语义、支线目标与奖励、遗物来源、成就、机关三阶题面/答案/反馈、Boss 三阶段与基础属性全部对齐。

## 15. 魂河全部回归

`IMPL-A PASS · 18 nodes, 3 main + 3 side, 2 arrays, 3 relics, 1 collection, 3 phases` 继续通过；魂河节点/任务/机关/遗物/成就零改动，赏金与冷却不变。

## 16. 第十二卷专项与全量

| 项目 | 结果 |
|---|---|
| `npm run lint`（tsc 7.0.2） | 退出 0 |
| `npm run build` | 退出 0（沙箱内 EIO，非沙箱通过；仅大块与 Vite 未来配置警告） |
| IMPL-B 专项（9 项） | **9/9** |
| 全部 `stage_xii_*.test.ts`（349） | **349/349** |
| `npm test`（405） | 377 通过 / 28 失败 / 0 跳过，失败名称集合与父版逐项一致（`diff` 为空） |
| 专项命令 | `node --import tsx --test src/game/stage_xii_content_02_impl_b.test.ts` |

## 17. 全量失败集合

父版基线 377/405 与实施版 377/405 完全一致；27 项历史功能失败名称不变，另 1 项为既有 B34 性能项在整轮并发下的波动。未修改阈值、未跳过、未删测。

## 18. B34 性能观察

单独执行 `stage18_3b3_4_pet_special_rewards.test.ts` 两轮：`B34-PERF` 分别 230.98 ms、224.92 ms（阈值 250 ms，通过）。整轮 `npm test` 与父版同样出现 1 项 B34 波动失败，失败名称一致；未观察到葬坑业务引入的稳定退化证据，不扩批性能重构。

## 19. 遗留问题

1. **守棺仙帝对常规 A 类样本不可击杀（P0 平衡事实）**：正式入口下 21.5s 安全撤回、仅进入 P1；未改数值，交由 GPT 裁决（可能需要 XII-03 后成长、宠物/功法完整配装或数值复核）。
2. 旧葬坑主线节点保留历史“无节点级任务门”，与 FINAL 文字前置存在形式差异；已在地图解锁与任务追认层满足，未改动以避免回锁历史测试与旧档。
3. 未执行浏览器人工点击验收；UI 以 React 服务端渲染检查支线面板、机关进度、阶段名、复苏与回血提示。
4. 构建需非沙箱环境执行，属测试机文件系统限制，与源码无关。

## 20. IMPL-C 接入依赖

四极三图（XII-07~09）可复用：公共多阶段机关引擎、战前削弱表、重复探索冷却、遗物/成就权威账本、阶段锁定与单次复苏模板。需单独注册 `puz_v12_m08_four_poles_coord_array`（4 阶）、四极 Boss 三阶段与 15 个新节点；`tools/audit-xii-channels.mjs` 的 IMPL-C 段可按本阶段模式追加断言。
