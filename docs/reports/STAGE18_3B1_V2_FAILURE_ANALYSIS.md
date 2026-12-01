# Stage 18.3-B-1-V2 问题与失败分析报告（Failure Analysis）

本阶段严格禁止篡改生产代码以迎合测试，凡遇到真实系统阻断、依赖断点或能力边界，均如实定位源码证据并分析如下。

---

## 一、阻塞项 FA-1：开局启用 Mod 时 R2->R3 数值墙

- **现象（Test 257 实证）**：新建角色自 `R00` 即开启 `perfect_zhetian` Mod 时，推演到 `R2->R3` 试炼首领 `bandit_chief` 时必然受阻，无法靠 R02 合法等级突破。
- **源码根因**：[`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts) 中的 `applyModGlobalMonsterCalibration` 与 `REALM_BALANCE_BENCHMARKS` 对 R00–R02 怪物/首领赋予了跨量级绝对数值（如 R2->R3 `bandit_chief` 经校准后约为 `7,325,500 HP / 3,507 ATK / 12,650 DEF`），远超原版前两境玩家在正常属性点预算内的攻击穿透与生存上限。
- **工程与审计处理**：保持原版数值零修改；采用 Test 257 单独固化该负向探针，并将 V2 主线 `P0` 合法R27基线建立在“原版完成 R00–R27 后于 R27 正式激活 Mod”的真实可达路径上。

---

## 二、卡点定位 FA-2：R26->R27 原版试炼首领 `sea_king_remnant` 对天赋感悟度的强依赖

- **现象**：在初期运行中，当玩家以 `P0`（原版推进到 R26 `仙尊`）直面试炼首领 `sea_king_remnant`（`85T HP / 1.05T ATK / 240B DEF`）时，若前置生活/战斗技能停留于 Lv.1 或天赋感悟度仅为 10%，R26 裸属性面板（约 `120B HP / 12.1B ATK / 7.4B DEF`）会在数秒内被秒杀，通关仅偶发依赖闪避随机波动。
- **源码实证**：在完整唤醒 R00–R26 合法原版技能（`qiBreathing`、`fiveElements`、`defense`、`footwork`）并将已解锁的 **266** 项原版天赋通过官方 `comprehendTalent` 感悟至 `100%` 后，R26 面板（即便未穿 R26 `eq_xianwang_crown_armor`）提升至约 **`4.16T HP / 437B ATK / 142B DEF`**，可在确定性种子（`20261130`）下稳定于 `0.35s` 内击杀 `sea_king_remnant`。
- **结论**：说明前 27 境并非不可通，而是强依赖玩家同步推进“吐纳/五行/防御技能等级 + 天赋 100% 感悟”；若玩家忽略这些系统直接硬冲突破，将在 R26 遇阻。

---

## 三、机制与顺序陷阱 FA-3：V1–V10 跨卷显隐性前置依赖汇总

在不绕过官方入口的前提下，V2 实证逐一暴露出多处跨系统硬依赖：
1. **V1 序章隐藏前提**：`stone_village` 需要剧情标记 `flag_v1_relic_resonance`，必须先在 `crimson_mountain` 探索后接取并交付 `q_mod_v1_0_relic`；`beihai_outer` 位于 `kunpeng_nest` 与 `kunpeng_outer_nest` 之间。
2. **V4 天神书院门槛**：`enrollCelestialAcademy` 校验 5 项条件（主线推进至罪州/外山、大乘期、竞争赛事 ≥ 2、人物/古史评价 ≥ 2、上界探索节点 ≥ 15），直接触发会失败，必须按图序完成 `upper_ascension_gate -> prov_sin_celestial -> xiangu_layer1..4` 与全节点探索后才可入学解锁 V5。
3. **V5/V6/V9 炼器与炼药阶梯断点**：`artifactForging` 在 Lv.1–3 阶段**没有任何全采集材料配方**（Lv.1 唯一配方 `forge_five_element_sword` 需怪物掉落 `mat_demon_core`），纯采矿循环会停死在 Lv.1；此外 `craft_v6_disguise_talisman` 需要 `alchemy` Lv.34，`GUIDING_PALACES` 修复需 `forging >= 40`、`artifactForging >= 50`、`pillRefining >= 45`，`DAM_STORM_STAGES` Stage 3 要求渡舟达到 **5 阶**。
4. **V6 跨越天渊与古器秘史**：步骤 4 要求先解 `v6_sky_abyss_rift` 谜题 `puz_v6_sky_abyss_seal`；古器秘史第 7 阶需完成安澜、俞陀各 6 阶段身份揭示与外围史档考据。
5. **V8 仙域与葬土秩序**：必须先通过 `advanceImmortalChapter` 推进至第 3 章后，`enterBurialGroundBranch` 才能开启葬土分支；且 `LONGEVITY_ROAD_STAGES` 第 5 段要求 6 大法则总等级达到 **10 级**（仅练前 3 条法则各 2 级=6 级会被拒）。
6. **V9/V10 渡舟稳度消耗**：九卷三阶段风暴观测（14+18+20）与十卷 7 步跨越堤坝（共 70 点）持续消耗 `boat.stability`，若未在渡口使用 `repairVoyageBoat(state, 'harbor_copper')` 修船，第 6–7 步会触发安全回返。

---

## 四、R28 生存门槛关键发现 FA-4：全探索天赋与吐纳技能缺失导致 Q1–Q5 断崖失败

- **实测对比**：
  - 在 V1–V4 仅跑主线节点（`includeSideHidden=false`）且 `qiBreathing` 停在 Lv.1 时，即便玩家穿齐 `B1-2` 准仙帝三件套，R28 `P2` 面板仅约 **`6.60e22 HP / 2.52e22 ATK / 4.75e22 DEF`**，进入 Q1（`end_quasidi_1`，`1.95e23 ATK`）在 `0.6s` 即遭秒杀。
  - 在补全 V1–V4 **全部支线与隐藏探索节点**（满足 `requiredMapAllExploration`）、将 `qiBreathing` 等战斗/修炼技能练至 Lv.90–95+ 并击败 R26/R27 终局首领后，同样仅穿 B1-2 三件套 + 前 28 境合法系统的 `P2` 面板跃升至 **`5.41e23 HP / 2.12e23 ATK / 5.09e23 DEF`**（战力提升约 **8.2 倍**），一举稳定单杀 Q1–Q10 全 10 尊准仙帝。
- **提示**：说明现行 R28 开荒余额虽然对“完整前 28 境系统毕业生”成立，但对仅做主线而漏掉支线/隐藏全探索与吐纳技能的玩家几乎没有容错余地。

---

## 五、一致性质审计发现 FA-5：`OfflineReport` 缺少战斗过程遥测（`OUTCOME_ONLY`）

- 依据 [`STAGE18_3B1_V2_COMBAT_PROCESS_PARITY.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B1_V2_COMBAT_PROCESS_PARITY.csv)，Q1–Q10 在线击杀 TTK 为 **`0.35s–1.40s`**，在线普攻/技能出手 `1–4` 次、承伤 `0–1.53e23`、耗药 `0`；而 `offlineSystem.calculateAndApplyOfflineProgress` 在 30s 聚合窗口中仅返回 `kills`、`durationSec=30`、`finalHp` 与 `retreatedSafely`。
- 两者在胜负结果与零死亡/零吃药上 **10/10 一致（`MATCH`）**，但因离线接口不吐出逐帧命中、闪避、暴击、治疗及伤害统计，过程级别严格归类为 **`OUTCOME_ONLY`**，不得虚标为 `EXACT_MATCH`。
