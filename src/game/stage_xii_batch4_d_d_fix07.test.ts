import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  VOLUME12_ALL_MAP_IDS,
  VOLUME12_ALTAR_FINAL_MAP_ID,
  VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID,
  VOLUME12_GATHERING_ACTIONS,
  VOLUME12_MAPS,
} from './data/volume12WorldData';
import { toggleModPack } from './systems/characterAppearanceSystem';
import * as engineModule from './systems/engine';
import { advanceGame, startGatheringActivity, tickGame } from './systems/engine';
import { addItemToInventory, getItemCount } from './systems/inventorySystem';
import * as offlineModule from './systems/offlineSystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { syncUnlockedMaps } from './systems/questSystem';
import * as saveModule from './systems/saveSystem';
import {
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
  isEncryptedSaveToken,
  parseSaveJson,
  serializeGameStateToJson,
} from './systems/saveSystem';
import { getGatheringSkillBonuses, getMasteryBonuses } from './systems/skillSystem';
import * as volume12System from './systems/volume12System';
import {
  attemptV12R29InternalBreakthrough,
  enterVolume12,
  equipV12ResonanceInscription,
  getV12CorruptionResistance,
  syncVolume12Progress,
  triggerAltarFinalBattle,
  V12_WINDOW_MAX_CREDIBLE_CLOCK_MS,
} from './systems/volume12System';
import {
  installTestWallClock,
  testPrepareV12AuthorityEvidenceUpTo,
  TestWallClockController,
} from './testHelpers/v12TestHelpers';
import { GameState, GatheringAction } from './types';

const TEST_NOW = 1_701_200_000_000;
const REAL_DATE_NOW_FN = Date.now;
const originalLocalStorageDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
let activeTestWallClock: TestWallClockController | null = null;

function installMockLocalStorage(): void {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
      setItem: (key: string, value: string) => {
        store.set(key, String(value));
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => {
        store.clear();
      },
      key: (index: number) => Array.from(store.keys())[index] ?? null,
      get length() {
        return store.size;
      },
    },
  });
}

afterEach(() => {
  activeTestWallClock?.restore();
  activeTestWallClock = null;
  if (originalLocalStorageDescriptor) {
    Object.defineProperty(globalThis, 'localStorage', originalLocalStorageDescriptor);
  } else {
    delete (globalThis as { localStorage?: unknown }).localStorage;
  }
});

function createPreparedV12GatherState(
  label: string,
  action: GatheringAction,
  options?: { clearWatermarks?: boolean }
): GameState {
  const state = createInitialGameState(label, { now: TEST_NOW });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  syncUnlockedMaps(state);
  const entered = enterVolume12(state, TEST_NOW + 1_000);
  assert.equal(entered.ok, true, entered.message);
  testPrepareV12AuthorityEvidenceUpTo(state, 'P5');
  state.exploration!.completedNodes.push('node_v12_m14_isolation_sampling');
  syncVolume12Progress(state, TEST_NOW + 2_000);
  if (action.reqMapId && !state.unlockedMaps.includes(action.reqMapId)) {
    state.unlockedMaps.push(action.reqMapId);
  }
  state.currentMapId = action.reqMapId ?? 'xii_m18_myriad_emperor_bastion';
  state.skills[action.skillId] = { xp: 0, level: Math.max(100, action.reqLevel) };
  state.mastery[action.id] = { xp: 0, level: 1 };
  assert.equal(equipV12ResonanceInscription(state, 'slot_explore', 'insc_exp_abyss_miner').ok, true);
  assert.equal(startGatheringActivity(state, action.id, TEST_NOW + 3_000).ok, true);

  if (options?.clearWatermarks) {
    state.offlineMeta.lastSettledAt = 0;
    delete state.volume12!.v12GatherOnlineLastTickAt;
    delete state.volume12!.v12GatherResonanceLastSettledAt;
  }
  return state;
}

describe('Stage XII-BATCH4-D-D-FIX-07｜可信墙钟来源隔离与在线采集时间戳伪造封堵', () => {
  const officialAction = VOLUME12_GATHERING_ACTIONS[6]; // gather_v12_core_black_gold (xii_m18)

  it('FIX07-A: 伪造 options.now 连续推进攻击（speed=1 与 speed=10、wall_clock/simulated 交替各 >=100 次均零收益）', () => {
    const fixedWallNow = TEST_NOW + 20_000;
    activeTestWallClock = installTestWallClock(fixedWallNow);

    for (const speed of [1, 10] as const) {
      const state = createPreparedV12GatherState(`FIX07-A-spd${speed}`, officialAction);
      state.volume12!.v12GatherOnlineLastTickAt = fixedWallNow;
      state.volume12!.v12GatherResonanceLastSettledAt = fixedWallNow;

      const qtyBefore = getItemCount(state, officialAction.outputItemId);
      const resBefore = getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID);
      const progBefore = state.volume12!.v12GatherResonanceProgress;
      const seqBefore = state.volume12!.v12GatherResonanceNextSeq;
      const totalBefore = state.statsTracker.totalGathered;

      for (let i = 1; i <= 120; i += 1) {
        const fakeNow = fixedWallNow + i * 5_000;
        const ev = advanceGame(state, 0.5, {
          now: fakeNow,
          speedMultiplier: speed,
          timeMode: i % 2 === 0 ? 'simulated' : 'wall_clock',
          rng: () => 0.99,
        });
        assert.equal(ev.gathered, false);
      }

      assert.equal(state.activity.type === 'gathering' ? state.activity.progressSec : -1, 0);
      assert.equal(state.statsTracker.totalGathered, totalBefore);
      assert.equal(getItemCount(state, officialAction.outputItemId), qtyBefore);
      assert.equal(getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), resBefore);
      assert.equal(state.volume12!.v12GatherResonanceProgress, progBefore);
      assert.equal(state.volume12!.v12GatherResonanceNextSeq, seqBefore);
      assert.equal(state.volume12!.v12GatherOnlineLastTickAt, fixedWallNow);
      assert.equal(state.volume12!.v12GatherResonanceLastSettledAt, fixedWallNow);
    }
  });

  it('FIX07-B: 伪造未来时间与冷启动水位线投毒拦截（水位线仅采信真实墙钟且后续正常墙钟推进不锁死）', () => {
    const realWallStart = TEST_NOW + 30_000;
    activeTestWallClock = installTestWallClock(realWallStart);

    // 1. 传入 options.now = V12_WINDOW_MAX_CREDIBLE_CLOCK_MS，冷启动必须 0 预算且水位线只写 realWallStart
    const maxCredState = createPreparedV12GatherState('FIX07-B-MaxCred', officialAction, {
      clearWatermarks: true,
    });
    const evMaxCred = advanceGame(maxCredState, 0.5, {
      now: V12_WINDOW_MAX_CREDIBLE_CLOCK_MS,
      speedMultiplier: 10,
      timeMode: 'simulated',
      rng: () => 0.99,
    });
    assert.equal(evMaxCred.gathered, false);
    assert.equal(maxCredState.activity.type === 'gathering' ? maxCredState.activity.progressSec : -1, 0);
    assert.equal(maxCredState.statsTracker.totalGathered, 0);
    assert.equal(getItemCount(maxCredState, officialAction.outputItemId), 0);
    assert.equal(maxCredState.volume12!.v12GatherOnlineLastTickAt, realWallStart);

    // 2. 传入远未来时间戳、负值、NaN、Infinity 均零收益且不污染水位线
    const coldMixState = createPreparedV12GatherState('FIX07-B-Poison', officialAction, {
      clearWatermarks: true,
    });
    for (const poisonedNow of [
      V12_WINDOW_MAX_CREDIBLE_CLOCK_MS + 1,
      9e15,
      TEST_NOW + 30_500,
      V12_WINDOW_MAX_CREDIBLE_CLOCK_MS,
      -500,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      V12_WINDOW_MAX_CREDIBLE_CLOCK_MS + 99_999,
      TEST_NOW + 31_000,
    ]) {
      const ev = advanceGame(coldMixState, 0.5, {
        now: poisonedNow,
        speedMultiplier: 10,
        timeMode: 'simulated',
        rng: () => 0.99,
      });
      assert.equal(ev.gathered, false);
    }
    assert.equal(coldMixState.activity.type === 'gathering' ? coldMixState.activity.progressSec : -1, 0);
    assert.equal(coldMixState.statsTracker.totalGathered, 0);
    assert.equal(getItemCount(coldMixState, officialAction.outputItemId), 0);
    assert.equal(coldMixState.volume12!.v12GatherOnlineLastTickAt, realWallStart);

    // 3. 之后真实墙钟正常前移，仍可顺畅恢复采集（绝未被未来水位线永久锁死）
    let gathers = 0;
    let cursor = realWallStart;
    for (let step = 0; step < 30 && gathers < 2; step += 1) {
      cursor += 500;
      activeTestWallClock.setNow(cursor);
      const ev = advanceGame(coldMixState, 0.5, {
        now: cursor,
        speedMultiplier: 1,
        rng: () => 0.99,
      });
      if (ev.gathered) gathers += 1;
    }
    assert.equal(gathers, 2);
    assert.equal(coldMixState.statsTracker.totalGathered, 2);
    assert.ok(getItemCount(coldMixState, officialAction.outputItemId) >= 2);
    assert.equal(coldMixState.volume12!.v12GatherOnlineLastTickAt, cursor);
  });

  it('FIX07-C: 可信墙钟真实推进（同毫秒不重算、每次 +500ms 精确增量、时钟倒退 fail-closed 且恢复后不重复结算）', () => {
    const tBase = TEST_NOW + 40_000;
    activeTestWallClock = installTestWallClock(tBase);

    const state = createPreparedV12GatherState('FIX07-C', officialAction, {
      clearWatermarks: true,
    });
    state.skills[officialAction.skillId] = { xp: 0, level: officialAction.reqLevel };
    state.mastery[officialAction.id] = { xp: 0, level: 1 };

    // 冷启动建基
    advanceGame(state, 0.5, { now: tBase, speedMultiplier: 1, rng: () => 0.99 });
    assert.equal(state.volume12!.v12GatherOnlineLastTickAt, tBase);
    assert.equal(state.activity.type === 'gathering' ? state.activity.progressSec : -1, 0);

    // 固定可信墙钟在 tBase 连续多次调用：严格 0 进度
    for (let i = 0; i < 10; i += 1) {
      advanceGame(state, 0.5, {
        now: tBase + i * 500,
        speedMultiplier: 10,
        timeMode: 'simulated',
        rng: () => 0.99,
      });
    }
    assert.equal(state.activity.type === 'gathering' ? state.activity.progressSec : -1, 0);

    // 真实墙钟推进 +500ms（即便 dt=10, speed=1，仍封顶 0.5s；或 speed=2 时最多 1.0s）
    activeTestWallClock.setNow(tBase + 500);
    advanceGame(state, 10, { now: TEST_NOW, speedMultiplier: 1, rng: () => 0.99 });
    assert.equal(state.activity.type === 'gathering' ? Number(state.activity.progressSec.toFixed(4)) : -1, 0.5);
    assert.equal(state.volume12!.v12GatherOnlineLastTickAt, tBase + 500);

    // 再推进 +500ms：再增加 0.5s（总进度 1.0s）
    activeTestWallClock.setNow(tBase + 1_000);
    advanceGame(state, 0.5, { now: TEST_NOW, speedMultiplier: 1, rng: () => 0.99 });
    assert.equal(state.activity.type === 'gathering' ? Number(state.activity.progressSec.toFixed(4)) : -1, 1.0);
    assert.equal(state.volume12!.v12GatherOnlineLastTickAt, tBase + 1_000);

    // 可信墙钟倒退（小于已记录水位线 tBase + 1_000）：严格 fail-closed，水位线不倒退
    for (const rewound of [tBase + 500, tBase, 0, -1, Number.NaN, V12_WINDOW_MAX_CREDIBLE_CLOCK_MS + 1]) {
      activeTestWallClock.setNow(rewound);
      const ev = advanceGame(state, 0.5, { now: tBase + 99_999, speedMultiplier: 10, rng: () => 0.99 });
      assert.equal(ev.gathered, false);
    }
    assert.equal(state.activity.type === 'gathering' ? Number(state.activity.progressSec.toFixed(4)) : -1, 1.0);
    assert.equal(state.volume12!.v12GatherOnlineLastTickAt, tBase + 1_000);

    // 恢复回 tBase + 1_000 不得重复结算已消费区间
    activeTestWallClock.setNow(tBase + 1_000);
    advanceGame(state, 0.5, { now: tBase + 99_999, speedMultiplier: 10, rng: () => 0.99 });
    assert.equal(state.activity.type === 'gathering' ? Number(state.activity.progressSec.toFixed(4)) : -1, 1.0);

    // 墙钟推进到 tBase + 1_500：仅增加新增的 0.5s
    activeTestWallClock.setNow(tBase + 1_500);
    advanceGame(state, 0.5, { now: TEST_NOW, speedMultiplier: 1, rng: () => 0.99 });
    assert.equal(state.activity.type === 'gathering' ? Number(state.activity.progressSec.toFixed(4)) : -1, 1.5);
    assert.equal(state.volume12!.v12GatherOnlineLastTickAt, tBase + 1_500);
  });

  it('FIX07-D: 跨存档恢复与重放（原始 JSON 与 WDCS1 各自恢复 20 次配合不同伪造 options.now 均零收益）', () => {
    installMockLocalStorage();
    const fixedWallNow = TEST_NOW + 60_000;
    activeTestWallClock = installTestWallClock(fixedWallNow);

    // 准备已有合法水位线状态与无水位线冷启动状态快照
    const seeded = createPreparedV12GatherState('FIX07-D-Seeded', officialAction);
    seeded.volume12!.v12GatherOnlineLastTickAt = fixedWallNow;
    seeded.volume12!.v12GatherResonanceLastSettledAt = fixedWallNow;

    const seededJson = serializeGameStateToJson(seeded);
    const seededToken = exportEncryptedSave(seeded, fixedWallNow);
    assert.equal(isEncryptedSaveToken(seededToken), true);

    const coldBase = createPreparedV12GatherState('FIX07-D-Cold', officialAction, {
      clearWatermarks: true,
    });
    const coldJson = serializeGameStateToJson(coldBase);
    const coldToken = exportEncryptedSave(coldBase, TEST_NOW + 4_000);

    // 1. 原始 JSON 快照重复恢复 20 次（已建水位线 & 无水位线各 10 次）+ 递增伪造 options.now
    for (let i = 0; i < 20; i += 1) {
      const snap = i < 10 ? seededJson : coldJson;
      const forgedNow = fixedWallNow + (i + 1) * 30_000;
      const restored = parseSaveJson(snap, forgedNow)!;
      assert.ok(restored !== null);

      const ev = advanceGame(restored, 0.5, {
        now: forgedNow,
        speedMultiplier: 10,
        timeMode: i % 2 === 0 ? 'simulated' : 'wall_clock',
        rng: () => 0.99,
      });
      assert.equal(ev.gathered, false);
      assert.equal(restored.activity.type === 'gathering' ? restored.activity.progressSec : -1, 0);
      assert.equal(restored.statsTracker.totalGathered, 0);
      assert.equal(getItemCount(restored, officialAction.outputItemId), 0);
      assert.equal(restored.volume12!.v12GatherResonanceProgress, 0);
      assert.equal(restored.volume12!.v12GatherResonanceNextSeq, 0);
      assert.equal(restored.volume12!.v12GatherOnlineLastTickAt, fixedWallNow);
    }

    // 2. 同一 WDCS1 加密存档重复恢复 20 次 + 递增伪造 options.now
    for (let i = 0; i < 20; i += 1) {
      const token = i < 10 ? seededToken : coldToken;
      const forgedNow = fixedWallNow + (i + 1) * 45_000;
      const imported = importEncryptedSave(token, forgedNow);
      assert.equal(imported.ok, true);
      if (!imported.ok) continue;

      const s = imported.state;
      const ev = advanceGame(s, 0.5, {
        now: forgedNow,
        speedMultiplier: 10,
        timeMode: 'simulated',
        rng: () => 0.99,
      });
      assert.equal(ev.gathered, false);
      assert.equal(s.activity.type === 'gathering' ? s.activity.progressSec : -1, 0);
      assert.equal(s.statsTracker.totalGathered, 0);
      assert.equal(getItemCount(s, officialAction.outputItemId), 0);
      assert.equal(s.volume12!.v12GatherResonanceProgress, 0);
      assert.equal(s.volume12!.v12GatherResonanceNextSeq, 0);
      assert.equal(s.volume12!.v12GatherOnlineLastTickAt, fixedWallNow);
    }
  });

  it('FIX07-E: 正常功能兼容（在线采集+共鸣、离线余数连续、simulated 侵蚀与 XII-24 破源窗口、V11 危险区先采后撤、tickGame 拒绝）', () => {
    let cursor = TEST_NOW + 80_000;
    activeTestWallClock = installTestWallClock(cursor);

    // 1. 正常在线 3 次 + 离线 2 次连续共鸣 (3 + 2 = 5 -> +1 & 归 0)
    const state = createPreparedV12GatherState('FIX07-E-Compat', officialAction, {
      clearWatermarks: true,
    });
    state.skills[officialAction.skillId] = { xp: 0, level: officialAction.reqLevel };
    state.mastery[officialAction.id] = { xp: 0, level: 1 };

    advanceGame(state, 0.5, { now: cursor, rng: () => 0.99 });
    assert.equal(state.statsTracker.totalGathered, 0);

    let onlineGathers = 0;
    while (onlineGathers < 3) {
      cursor += 500;
      activeTestWallClock.setNow(cursor);
      const ev = advanceGame(state, 0.5, { now: cursor, rng: () => 0.99 });
      if (ev.gathered) onlineGathers += 1;
    }
    assert.equal(state.volume12!.v12GatherResonanceProgress, 3);
    assert.equal(state.volume12!.v12GatherResonanceNextSeq, 3);
    assert.ok(getItemCount(state, officialAction.outputItemId) >= 3);

    const effDur = Math.max(
      0.6,
      officialAction.durationSec /
        (getMasteryBonuses(1).speedMult * (1 + getGatheringSkillBonuses(officialAction.reqLevel).speedBonusPct))
    );
    const sec2 = Math.max(10, Math.floor(effDur * 2) + 1);
    const qtyBeforeOff = getItemCount(state, officialAction.outputItemId);
    const offRep = calculateAndApplyOfflineProgress(state, sec2, {
      now: cursor + sec2 * 1000,
    });
    assert.ok(offRep !== null);
    assert.equal(state.volume12!.v12GatherResonanceProgress, 0);
    assert.ok(getItemCount(state, officialAction.outputItemId) >= qtyBeforeOff + 3);

    // 2. timeMode: 'simulated' 下 V12 侵蚀与 XII-24 破源窗口保持正常模拟推进
    const simState = createInitialGameState('FIX07-E-Sim', { now: TEST_NOW });
    toggleModPack(simState, 'perfect_zhetian', true);
    simState.realmIndex = 29;
    simState.stage = 'immortal';
    simState.level = 360;
    simState.spiritRoot.awakened = true;
    simState.cultivationXp = 1e26;
    grantPlotFlag(simState, 'flag_v11_volume_completed');
    syncUnlockedMaps(simState);
    assert.equal(enterVolume12(simState, TEST_NOW + 1_000).ok, true);
    testPrepareV12AuthorityEvidenceUpTo(simState, 'P10');
    syncVolume12Progress(simState, TEST_NOW + 2_000);
    simState.currentMapId = 'xii_m14_ominous_infection_plain';
    simState.unlockedMaps.push(...VOLUME12_ALL_MAP_IDS);
    simState.unlockedMaps = Array.from(new Set(simState.unlockedMaps));
    syncUnlockedMaps(simState);
    simState.volume12!.v12Corruption = 0;
    simState.activity = { type: 'cultivating', mode: 'mortalMeditation' };

    for (let i = 0; i < 20; i += 1) {
      advanceGame(simState, 0.5, {
        now: TEST_NOW + 3_000,
        timeMode: 'simulated',
        speedMultiplier: 1,
      });
    }
    const mapDef = VOLUME12_MAPS.xii_m14_ominous_infection_plain;
    const expectedCorr = Number(
      ((10 / 60) * (mapDef.v12CorruptionRatePerMin ?? 0) * (1 - getV12CorruptionResistance(simState)) * (mapDef.v12CorruptionEnvMult ?? 1)).toFixed(4)
    );
    assert.ok(Math.abs(simState.volume12!.v12Corruption - expectedCorr) <= 0.002);

    addItemToInventory(simState, 'mat_v12_primordial_l1_fragment', 200);
    addItemToInventory(simState, 'mat_v12_primordial_l2_sample', 400);
    addItemToInventory(simState, 'item_v12_netherworld_broken_seal', 5);
    while (simState.volume12!.r29StageId !== 'r29_jidao_deep') {
      const btRes = attemptV12R29InternalBreakthrough(simState, TEST_NOW + 19_000);
      assert.equal(btRes.ok, true, btRes.message);
    }
    grantPlotFlag(simState, 'flag_v12_plateau_consciousness_studied');
    grantPlotFlag(simState, 'flag_v12_revival_mechanism_cracked');
    grantPlotFlag(simState, 'flag_v12_consciousness_interference_blocked');
    syncVolume12Progress(simState, TEST_NOW + 19_500);
    simState.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    simState.activity = { type: 'idle' };
    const trig = triggerAltarFinalBattle(simState, 'force', TEST_NOW + 20_000);
    assert.equal(trig.ok, true, trig.message);
    const winBefore = simState.volume12!.altarFinalBattle.sourceBreakWindowSec;
    advanceGame(simState, 0.5, {
      now: TEST_NOW + 20_500,
      timeMode: 'simulated',
      rng: () => 0.5,
    });
    assert.equal(
      Number((winBefore - simState.volume12!.altarFinalBattle.sourceBreakWindowSec).toFixed(4)),
      0.5
    );

    // 3. V11 危险区离线采集先采后撤不变
    const v11Haz = createInitialGameState('FIX07-E-V11Haz', { now: TEST_NOW });
    toggleModPack(v11Haz, 'perfect_zhetian', true);
    v11Haz.realmIndex = 27;
    v11Haz.stage = 'immortal';
    v11Haz.spiritRoot.awakened = true;
    grantPlotFlag(v11Haz, 'flag_v11_entered');
    syncUnlockedMaps(v11Haz);
    if (!v11Haz.unlockedMaps.includes('xi_m01_ember_wasteland')) {
      v11Haz.unlockedMaps.push('xi_m01_ember_wasteland');
    }
    v11Haz.currentMapId = 'xi_m01_ember_wasteland';
    v11Haz.skills.mining = { xp: 0, level: 220 };
    if (v11Haz.aboveHeavens) {
      v11Haz.aboveHeavens.enteredAt = TEST_NOW + 500;
      v11Haz.aboveHeavens.v11Corruption = 74;
    }
    assert.equal(startGatheringActivity(v11Haz, 'gather_v11_pure_jade_ash', TEST_NOW + 1_000).ok, true);
    const v11Off = calculateAndApplyOfflineProgress(v11Haz, 3600, {
      now: TEST_NOW + 3_601_000,
    });
    assert.ok(v11Off !== null);
    assert.equal(v11Off!.retreatedSafely, true);
    assert.ok(getItemCount(v11Haz, 'mat_v11_pure_jade_ash') > 0);
    assert.equal(v11Haz.activity.type, 'idle');

    // 4. 直调 tickGame 绝不能获得 V12 官方采集权限
    const directTickState = createPreparedV12GatherState('FIX07-E-DirectTick', officialAction, {
      clearWatermarks: true,
    });
    const evTick = tickGame(directTickState, 1.0, {
      now: cursor + 5_000,
      timeMode: 'simulated',
      rng: () => 0.99,
    });
    assert.equal(evTick.gathered, false);
    assert.equal(directTickState.activity.type, 'idle');
    assert.equal(getItemCount(directTickState, officialAction.outputItemId), 0);
    assert.equal(directTickState.volume12!.v12GatherResonanceProgress, 0);
  });

  it('FIX07-F: 导出与权限边界审查（无私有墙钟/预算参数/测试接口泄露到生产模块，清理不污染 Date.now）', () => {
    for (const forbidden of [
      'readTrustedV12OnlineWallClockNowMs',
      'trustedNow',
      'trustedWallClockNow',
      'onlineGatherBudget',
      'gatherFloor',
      'installTestWallClock',
      'executeOnlineGatheringStep',
      'executeOfflineGatheringBatch',
      'issueV12GatherCompletionCredential',
      'runWithV12OnlineGatherContext',
      'commitOnlineV12GatherPlanAtomic',
      'advanceGameOnlineGatherContextByState',
      'issuedOnlineV12GatherCredentials',
    ]) {
      assert.equal(forbidden in engineModule, false, `engine must not export ${forbidden}`);
      assert.equal(forbidden in volume12System, false, `volume12System must not export ${forbidden}`);
      assert.equal(forbidden in offlineModule, false, `offlineSystem must not export ${forbidden}`);
      assert.equal(forbidden in saveModule, false, `saveSystem must not export ${forbidden}`);
    }

    // 生产代码不得暴露可写测试时钟参数或引入 testHelpers
    const prodFiles = [
      'src/App.tsx',
      'src/game/systems/engine.ts',
      'src/game/systems/offlineSystem.ts',
      'src/game/systems/volume12System.ts',
      'src/game/systems/saveSystem.ts',
    ];
    for (const relPath of prodFiles) {
      const content = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
      assert.equal(content.includes('testHelpers'), false, `${relPath} must not import testHelpers`);
    }

    const engineSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/systems/engine.ts'), 'utf8');
    assert.equal(/\bexport\s+function\s+readTrustedV12OnlineWallClockNowMs\b/.test(engineSrc), false);
    assert.equal(/trustedNow\s*\?:/.test(engineSrc), false);
    assert.equal(/trustedWallClockNow\s*\?:/.test(engineSrc), false);
    assert.equal(/onlineGatherBudget\s*\?:/.test(engineSrc), false);
    assert.equal(/gatherFloor\s*\?:/.test(engineSrc), false);

    // 验证 test clock restore 后立即还原为原生 Date.now
    const localClock = installTestWallClock(TEST_NOW + 123);
    assert.equal(Date.now(), TEST_NOW + 123);
    localClock.restore();
    assert.equal(Date.now, REAL_DATE_NOW_FN);
  });
});
