# Stage 18.3-B-1 验收补证：9 件核心后期装备来源链与依赖审计报告

> 审计基准提交：`1f0b0c9ef8554164c930244c528ebcda24a2de21`（只读源码审计）  
> 核验数据源：`src/game/data/items.ts`、`src/game/data/skills.ts`、`src/game/data/maps.ts`、`src/game/systems/engine.ts`、`src/game/systems/inventorySystem.ts`

---

## 一、9 件目标装备完整依赖链总表

| # | 装备 ID / 名称 | 槽位 | 品质 | 穿戴境界 (`reqRealmIndex`) | 锻造配方 ID & 炼器等级 | 所需材料与数量 | 材料合法来源（掉落 / 采集） | 直接掉落 | 循环依赖 |
|---:|---|---|---|---|---|---|---|---|---|
| 1 | `eq_quasidi_abyss_halberd`<br>渊海劫光战戟 | `weapon` | `immortal` | **R28 准仙帝** | `forge_quasidi_abyss_halberd`<br>`artifactForging Lv.42` (`12s`) | `mat_quasidi_origin_stone` ×8<br>`mat_xianwang_crown_jade` ×6<br>`mat_dark_origin` ×4 | ① `end_xianwang_1..10`（R27 首领 90%）或狩猎 `hunt_quasidi_origin_beast`（Lv.95）<br>② `end_xianzun_1..10`（R26 首领 90%）或采矿 `mine_xianwang_crown_jade`（Lv.92）<br>③ R23/R24 精英与首领（`purple_mountain_ancient_king` 65%、`sea_dark_creature` 75% 等） | 无 | **无** |
| 2 | `eq_quasidi_astral_armor`<br>渊海星穹道甲 *(B1-2 新增)* | `top` | `immortal` | **R28 准仙帝** | `forge_quasidi_astral_armor`<br>`artifactForging Lv.43` (`12.2s`) | `mat_quasidi_origin_stone` ×8<br>`mat_xianwang_crown_jade` ×8<br>`mat_dark_origin` ×4 | 同上（全部严格来自 R23–R27 怪物或采集，零 R28 首领依赖） | 无 | **无** |
| 3 | `eq_quasidi_void_greaves`<br>踏渊星纹战靴 *(B1-2 新增)* | `shoes` | `immortal` | **R28 准仙帝** | `forge_quasidi_void_greaves`<br>`artifactForging Lv.44` (`12.4s`) | `mat_quasidi_origin_stone` ×6<br>`mat_xianwang_crown_jade` ×6<br>`mat_dark_origin` ×4 | 同上（全部严格来自 R23–R27 怪物或采集，零 R28 首领依赖） | 无 | **无** |
| 4 | `eq_xiandi_warden_pauldrons`<br>映照巡天护肩 | `shoulder` | `immortal` | **R29 仙帝** | `forge_xiandi_warden_pauldrons`<br>`artifactForging Lv.48` (`13s`) | `mat_xiandi_eternal_seed` ×6<br>`mat_quasidi_origin_stone` ×6 | ① `end_quasidi_1..10`（R28 首领 90%）+ 黑暗四巨头或采药 `gather_xiandi_eternal_seed`（Lv.98）<br>② `end_xianwang_1..10`（R27）或狩猎 Lv.95 | 无 | **无** |
| 5 | `eq_xiandi_dawn_halberd`<br>永劫镇帝戟 | `weapon` | `immortal` | **R29 仙帝** | `forge_xiandi_dawn_halberd`<br>`artifactForging Lv.50` (`14s`) | `mat_xiandi_eternal_seed` ×10<br>`mat_quasidi_origin_stone` ×8 | 同上（源自 R27/R28 首领或高阶采集） | 无 | **无** |
| 6 | `eq_jidao_ash_spear`<br>祭道焚渊神矛 | `weapon` | `immortal` | **R29 仙帝** | `forge_jidao_ash_spear`<br>`artifactForging Lv.55` (`15s`) | `mat_jidao_ash` ×10<br>`mat_xiandi_eternal_seed` ×10 | ① `mat_jidao_ash` **无采集点**，仅由 R29 `end_xiandi_1..10`（90%）、R29 特别首领（100%）及 `special_boss_corpse_emperor`（`1.26e32 HP`，R29 强度）掉落<br>② `mat_xiandi_eternal_seed` 同上 | 无 | **无** |
| 7 | `eq_beyond_origin_warcloak`<br>超脱源海战氅 | `cloak` | `immortal` | **R29 仙帝** | `forge_beyond_origin_warcloak`<br>`artifactForging Lv.60` (`16s`) | `mat_beyond_jidao_spark` ×8<br>`mat_jidao_ash` ×8 | ① `mat_beyond_jidao_spark` **无采集点**，仅由祭道 `end_jidao_1..10`（需先破 `end_xiandi_10`，90%）与祭道之上 `beyond_dao_1..10`（需先破 `end_jidao_10`，85%）掉落<br>② `mat_jidao_ash` 同上 | 无 | **无** |
| 8 | `eq_beyond_origin_greaves`<br>超脱源海战靴 | `shoes` | `immortal` | **R29 仙帝** | `forge_beyond_origin_greaves`<br>`artifactForging Lv.62` (`16s`) | `mat_beyond_jidao_spark` ×10<br>`mat_jidao_ash` ×10 | 同上 | 无 | **无** |
| 9 | `eq_beyond_origin_talisman`<br>超脱因果佩 | `necklace` | `immortal` | **R29 仙帝** | `forge_beyond_origin_talisman`<br>`artifactForging Lv.65` (`18s`) | `mat_beyond_jidao_spark` ×12<br>`mat_jidao_ash` ×12 | 同上 | 无 | **无** |

---

## 二、核心风险与机制审计结论

### 2.1 是否存在循环依赖？
- **结论：完全不存在（0 循环依赖）。**
- 逐阶递进清晰：
  - **R28 开荒 3 件**（`abyss_halberd` / `astral_armor` / `void_greaves`）← 仅需 **R23–R27** 材料（`mat_dark_origin`、`mat_xianwang_crown_jade`、`mat_quasidi_origin_stone`），彻底独立于 R28 首领。
  - **R29 仙帝开荒 2 件**（`warden_pauldrons` / `dawn_halberd`）← 仅需 **R27–R28** 材料（`mat_quasidi_origin_stone`、`mat_xiandi_eternal_seed`），不依赖 R29 首领。
  - **祭道开荒武器 1 件**（`eq_jidao_ash_spear`）← 需 **R28–R29 仙帝首领**产出（`mat_jidao_ash`），用于叩开祭道序列，不依赖祭道首领。
  - **祭道之上前驱 3 件**（`beyond_origin_warcloak` / `greaves` / `talisman`）← 需 **祭道序列首领**产出（`mat_beyond_jidao_spark`，地图 `endgame_jidao_domain` 严格要求先击败 `end_xiandi_10`），不依赖祭道之上首领。

### 2.2 是否会“过早获得并穿戴”后续阶段装备？
经逐行核查 `src/game/systems/engine.ts` 与 `src/game/systems/inventorySystem.ts`：

1. **穿戴门控（严格生效，零提前穿戴风险）**：
   - `equipInventoryItem()`（`src/game/systems/inventorySystem.ts:222-224`）强制校验：
     ```ts
     if ((def.reqRealmIndex ?? 0) > state.realmIndex) {
       return { ok: false, reason: '当前境界不足，尚无法驾驭此件装备。' };
     }
     ```
   - 经新增独立自动化测试（`Supplement Test 9`）实测：处于 R28 的角色即便背包中已拥有全部 6 件 R29 装备（`warden_pauldrons` / `dawn_halberd` / `jidao_ash_spear` / `beyond_origin_*`），调用 `equipInventoryItem()` 均被严格拒绝（`ok: false`），**绝不可能在 R28 提前穿戴任何 R29/祭道/祭道之上装备**。
2. **制作/采集门控（只读风险记录，需知悉）**：
   - `startGatheringActivity()`（`src/game/systems/engine.ts:57-63`）与 `startCraftingActivity()`（`src/game/systems/engine.ts:88-100`）仅校验生活技能等级（`mining Lv.92`、`hunting Lv.95`、`herbalism Lv.98`、`artifactForging Lv.42–65`）与 `stage === 'immortal'`，**未校验 `state.realmIndex`**。
   - 因此，一名在 R28 就将采药练至 Lv.98、炼器练至 Lv.50 的玩家，可以在背包中**提前预锻造** `eq_xiandi_warden_pauldrons` / `eq_xiandi_dawn_halberd`（等突破 R29 当下即可穿戴）；但无法提前穿戴，也无法提前制作需要 `mat_jidao_ash`（仅 R29 级首领掉落）或 `mat_beyond_jidao_spark`（仅祭道/祭道之上首领掉落）的后 4 件装备。
   - 另记：`special_boss_corpse_emperor` 虽挂在 `endgame_quasidi_domain`（`minRealmIndex: 28`）并掉落 `mat_jidao_ash`，但其经 `SPECIAL_BOSS_CALIBRATION_TABLE` 校准后的生命值为 `1.26e32 HP`（超出 R28 合法上限约 8 个数量级），R28 玩家事实上无法击杀它提前刷取 `mat_jidao_ash`。

### 2.3 R28 开荒 3 件装备职责分工复核
- 武器 `eq_quasidi_abyss_halberd`：`ATK 3.0e19 / DEF 4.0e18 / HP 5.0e19`（聚焦破防与输出）。
- 新上衣 `eq_quasidi_astral_armor`：`DEF 1.4e20 / HP 2.4e20 / dmgReduction 24%`（主生存护甲）。
- 新战靴 `eq_quasidi_void_greaves`：`ATK 1.4e19 / DEF 8.0e19 / HP 1.3e20 / dodge 15% / atkSpd +22%`（副生存与攻速补齐）。
- 防具承接了开荒三件套 **`88.1%` 基础气血**与 **`98.2%` 基础防御**，未压扁 R29 仙帝装备（`eq_xiandi_eternal_robe` 仍高出新上衣 >30 倍，`eq_xiandi_dawn_halberd` 高出开荒战戟 >100 万倍）。
