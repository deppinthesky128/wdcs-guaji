import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  VOLUME12_ALL_MAP_IDS,
  VOLUME12_ALTAR_FINAL_MAP_ID,
  VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID,
  VOLUME12_GATHERING_ACTIONS,
  VOLUME12_MAPS,
} from './data/volume12WorldData';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { advanceGame, startGatheringActivity, tickGame } from './systems/engine';
import { addItemToInventory, getItemCount } from './systems/inventorySystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { syncUnlockedMaps } from './systems/questSystem';
import {
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
  isEncryptedSaveToken,
  parseSaveJson,
  serializeGameStateToJson,
} from './systems/saveSystem';
import { getGatheringSkillBonuses, getMasteryBonuses } from './systems/skillSystem';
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

const TEST_NOW = 1_701_100_000_000;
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

function createNoWatermarkV12GatherState(
  label: string,
  action: GatheringAction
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

  // 确保三个水位线均无效/为 0
  state.offlineMeta.lastSettledAt = 0;
  delete state.volume12!.v12GatherOnlineLastTickAt;
  delete state.volume12!.v12GatherResonanceLastSettledAt;
  return state;
}

describe('Stage XII-BATCH4-D-D-FIX-06｜冷启动采集预算与旧存档重放封堵', () => {
  const officialAction = VOLUME12_GATHERING_ACTIONS[6]; // gather_v12_core_black_gold (xii_m18)

  it('FIX06-A: 无水位线冷启动严格零预算（仅建立可信基准，不推进采集/不完成/不签发共鸣凭证）', () => {
    const state = createNoWatermarkV12GatherState('FIX06-A', officialAction);
    const coldNow = TEST_NOW + 10_000;
    activeTestWallClock = installTestWallClock(coldNow);

    const ev = advanceGame(state, 0.5, {
      now: coldNow,
      speedMultiplier: 10,
      timeMode: 'simulated',
      rng: () => 0.99,
    });

    assert.equal(ev.gathered, false);
    assert.equal(state.activity.type === 'gathering' ? state.activity.progressSec : -1, 0);
    assert.equal(state.statsTracker.totalGathered, 0);
    assert.equal(getItemCount(state, officialAction.outputItemId), 0);
    assert.equal(getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 0);
    assert.equal(state.volume12!.v12GatherResonanceProgress, 0);
    assert.equal(state.volume12!.v12GatherResonanceNextSeq, 0);
    assert.equal(state.volume12!.v12GatherResonanceLastSettledSeq, 0);
    assert.equal(state.volume12!.v12GatherOnlineLastTickAt, coldNow);

    // 紧接着同时间戳重放或时间回退同样零收益
    for (const replayNow of [coldNow, coldNow - 1, coldNow - 50_000]) {
      activeTestWallClock.setNow(replayNow);
      const evReplay = advanceGame(state, 0.5, {
        now: replayNow,
        speedMultiplier: 10,
        timeMode: 'simulated',
        rng: () => 0.99,
      });
      assert.equal(evReplay.gathered, false);
    }
    assert.equal(state.activity.type === 'gathering' ? state.activity.progressSec : -1, 0);
    assert.equal(state.statsTracker.totalGathered, 0);
    assert.equal(getItemCount(state, officialAction.outputItemId), 0);
    assert.equal(state.volume12!.v12GatherResonanceProgress, 0);
    assert.equal(state.volume12!.v12GatherResonanceNextSeq, 0);
    assert.equal(state.volume12!.v12GatherOnlineLastTickAt, coldNow);
  });

  it('FIX06-B: 旧存档原始 JSON 快照与 WDCS1 密文各自重复恢复 20 次攻击均零采集收益', () => {
    installMockLocalStorage();
    const baseState = createNoWatermarkV12GatherState('FIX06-B', officialAction);

    // 1. 同一无水位线原始 JSON 快照重复恢复 20 次
    const rawJsonSnapshot = serializeGameStateToJson(baseState);
    const attackNow = TEST_NOW + 50_000;
    activeTestWallClock = installTestWallClock(attackNow);
    for (let i = 0; i < 20; i += 1) {
      const restored = parseSaveJson(rawJsonSnapshot, attackNow);
      assert.ok(restored !== null);
      assert.equal(restored!.offlineMeta.lastSettledAt, 0);
      assert.equal(restored!.volume12!.v12GatherOnlineLastTickAt ?? 0, 0);
      assert.equal(restored!.volume12!.v12GatherResonanceLastSettledAt ?? 0, 0);

      // 即使跨恢复传递不同 now 或相同 now + simulated + 10x，每次首帧冷启动都必须严格 0 收益，且水位线只取可信墙钟 attackNow
      const callNow = i % 2 === 0 ? attackNow : attackNow + i * 5_000;
      const ev = advanceGame(restored!, 0.5, {
        now: callNow,
        speedMultiplier: 10,
        timeMode: 'simulated',
        rng: () => 0.99,
      });
      assert.equal(ev.gathered, false);
      assert.equal(restored!.activity.type === 'gathering' ? restored!.activity.progressSec : -1, 0);
      assert.equal(restored!.statsTracker.totalGathered, 0);
      assert.equal(getItemCount(restored!, officialAction.outputItemId), 0);
      assert.equal(restored!.volume12!.v12GatherResonanceProgress, 0);
      assert.equal(restored!.volume12!.v12GatherResonanceNextSeq, 0);
      assert.equal(restored!.volume12!.v12GatherOnlineLastTickAt, attackNow);
    }

    // 2. 同一 WDCS1 原始密文重复导入 20 次
    const wdcs1Token = exportEncryptedSave(baseState, TEST_NOW + 4_000);
    assert.equal(isEncryptedSaveToken(wdcs1Token), true);
    for (let i = 0; i < 20; i += 1) {
      const imported = importEncryptedSave(wdcs1Token, attackNow + i * 1_000);
      assert.equal(imported.ok, true);
      if (!imported.ok) continue;

      const s = imported.state;
      assert.equal(s.offlineMeta.lastSettledAt, 0);
      assert.equal(s.volume12!.v12GatherOnlineLastTickAt ?? 0, 0);
      assert.equal(s.volume12!.v12GatherResonanceLastSettledAt ?? 0, 0);

      const ev = advanceGame(s, 0.5, {
        now: attackNow,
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
      assert.equal(s.volume12!.v12GatherOnlineLastTickAt, attackNow);
    }
  });

  it('FIX06-C: 基准建立后墙钟推进可正常采集；mode 切换/非有限参数/未来时间/异常水位线/直调 tickGame 均受控', () => {
    // 1. 初始化基准后推进墙钟时间可正常完成采集与共鸣计数
    const state = createNoWatermarkV12GatherState('FIX06-C-Normal', officialAction);
    const t0 = TEST_NOW + 10_000;
    activeTestWallClock = installTestWallClock(t0);
    const initEv = advanceGame(state, 0.5, { now: t0, speedMultiplier: 1, rng: () => 0.99 });
    assert.equal(initEv.gathered, false);
    assert.equal(state.volume12!.v12GatherOnlineLastTickAt, t0);
    assert.equal(state.activity.type === 'gathering' ? state.activity.progressSec : -1, 0);

    let cursor = t0 + 500;
    let completions = 0;
    while (completions < 5) {
      activeTestWallClock.setNow(cursor);
      const ev = advanceGame(state, 0.5, { now: cursor, speedMultiplier: 1, rng: () => 0.99 });
      cursor += 500;
      if (ev.gathered) completions += 1;
    }
    assert.equal(state.statsTracker.totalGathered, 5);
    assert.ok(getItemCount(state, officialAction.outputItemId) >= 6); // 5次主产 + 1次共鸣析出
    assert.equal(state.volume12!.v12GatherResonanceProgress, 0);
    assert.equal(state.volume12!.v12GatherResonanceNextSeq, 5);
    assert.equal(state.volume12!.v12GatherOnlineLastTickAt, cursor - 500);

    // 2. wall_clock / simulated 来回切换两条等时序时间线结果完全一致
    const baseMode = createNoWatermarkV12GatherState('FIX06-C-Modes', officialAction);
    const sWall = parseSaveJson(serializeGameStateToJson(baseMode), TEST_NOW + 5_000)!;
    const sMix = parseSaveJson(serializeGameStateToJson(baseMode), TEST_NOW + 5_000)!;
    for (let i = 0; i < 10; i += 1) {
      const tickTs = TEST_NOW + 10_000 + i * 500;
      activeTestWallClock.setNow(tickTs);
      advanceGame(sWall, 0.5, { now: tickTs, timeMode: 'wall_clock', speedMultiplier: 2, rng: () => 0.99 });
      advanceGame(sMix, 0.5, {
        now: tickTs,
        timeMode: i % 2 === 0 ? 'simulated' : 'wall_clock',
        speedMultiplier: 2,
        rng: () => 0.99,
      });
    }
    assert.equal(sMix.statsTracker.totalGathered, sWall.statsTracker.totalGathered);
    assert.equal(getItemCount(sMix, officialAction.outputItemId), getItemCount(sWall, officialAction.outputItemId));
    assert.equal(sMix.volume12!.v12GatherResonanceProgress, sWall.volume12!.v12GatherResonanceProgress);
    assert.equal(sMix.volume12!.v12GatherResonanceNextSeq, sWall.volume12!.v12GatherResonanceNextSeq);
    assert.equal(sMix.volume12!.v12GatherOnlineLastTickAt, sWall.volume12!.v12GatherOnlineLastTickAt);

    // 3. 异常水位线（负值/NaN/超过上限）退化为冷启动零预算，未来水位线(> now)与未来时钟(> MAX)均 fail-closed
    activeTestWallClock.setNow(TEST_NOW + 12_000);
    for (const badFloor of [-100, Number.NaN, V12_WINDOW_MAX_CREDIBLE_CLOCK_MS + 100, 9e15]) {
      const badState = createNoWatermarkV12GatherState('FIX06-C-BadFloor', officialAction);
      (badState.volume12 as unknown as Record<string, unknown>).v12GatherOnlineLastTickAt = badFloor;
      const ev = advanceGame(badState, 0.5, {
        now: TEST_NOW + 12_000,
        speedMultiplier: 10,
        timeMode: 'simulated',
        rng: () => 0.99,
      });
      assert.equal(ev.gathered, false);
      assert.equal(badState.activity.type === 'gathering' ? badState.activity.progressSec : -1, 0);
      assert.equal(badState.statsTracker.totalGathered, 0);
      assert.equal(getItemCount(badState, officialAction.outputItemId), 0);
      assert.equal(badState.volume12!.v12GatherOnlineLastTickAt, TEST_NOW + 12_000);
    }

    // 合法未来水位线 (now < watermark <= MAX) 拦截为 0 预算且不回退水位线
    activeTestWallClock.setNow(TEST_NOW + 20_000);
    const aheadFloorState = createNoWatermarkV12GatherState('FIX06-C-AheadFloor', officialAction);
    aheadFloorState.volume12!.v12GatherOnlineLastTickAt = TEST_NOW + 60_000;
    const evAhead = advanceGame(aheadFloorState, 0.5, {
      now: TEST_NOW + 20_000,
      speedMultiplier: 10,
      timeMode: 'simulated',
      rng: () => 0.99,
    });
    assert.equal(evAhead.gathered, false);
    assert.equal(aheadFloorState.activity.type === 'gathering' ? aheadFloorState.activity.progressSec : -1, 0);
    assert.equal(aheadFloorState.volume12!.v12GatherOnlineLastTickAt, TEST_NOW + 60_000);

    // 未来时钟 > V12_WINDOW_MAX_CREDIBLE_CLOCK_MS 与非有限参数 fail-closed
    const futureCallState = createNoWatermarkV12GatherState('FIX06-C-FutureNow', officialAction);
    const evFuture = advanceGame(futureCallState, 0.5, {
      now: V12_WINDOW_MAX_CREDIBLE_CLOCK_MS + 1,
      speedMultiplier: 10,
      timeMode: 'simulated',
    });
    assert.equal(evFuture.gathered, false);
    assert.equal(futureCallState.volume12!.v12GatherOnlineLastTickAt ?? 0, 0);
    assert.equal(futureCallState.statsTracker.totalGathered, 0);

    // 存在有效 offlineMeta.lastSettledAt / v12GatherResonanceLastSettledAt 时不视为冷启动并按差值正常限流
    activeTestWallClock.setNow(TEST_NOW + 10_200);
    const offFloorState = createNoWatermarkV12GatherState('FIX06-C-OffFloor', officialAction);
    offFloorState.offlineMeta.lastSettledAt = TEST_NOW + 10_000;
    const evOffFloor = advanceGame(offFloorState, 0.5, {
      now: TEST_NOW + 10_200,
      speedMultiplier: 1,
      rng: () => 0.99,
    });
    assert.equal(evOffFloor.gathered, false);
    assert.equal(
      offFloorState.activity.type === 'gathering' ? Number(offFloorState.activity.progressSec.toFixed(4)) : -1,
      0.2
    );

    // 直接调用 tickGame 仍然无法推进 V12 官方采集
    const directTickState = createNoWatermarkV12GatherState('FIX06-C-DirectTick', officialAction);
    const evTick = tickGame(directTickState, 1.0, {
      now: TEST_NOW + 15_000,
      timeMode: 'simulated',
      rng: () => 0.99,
    });
    assert.equal(evTick.gathered, false);
    assert.equal(directTickState.activity.type, 'idle');
    assert.equal(getItemCount(directTickState, officialAction.outputItemId), 0);
    assert.equal(directTickState.volume12!.v12GatherResonanceProgress, 0);
    assert.equal(directTickState.volume12!.v12GatherOnlineLastTickAt ?? 0, 0);
  });

  it('FIX06-D: 在线/离线共鸣连续性、V12 侵蚀与 XII-24 破源窗口 simulated 模拟及 V11 危险区先采后撤不变', () => {
    // 1. 在线 3 次 + 离线 2 次共鸣连续性
    const contState = createNoWatermarkV12GatherState('FIX06-D-Cont', officialAction);
    contState.skills[officialAction.skillId] = { xp: 0, level: officialAction.reqLevel };
    contState.mastery[officialAction.id] = { xp: 0, level: 1 };
    let cursor = TEST_NOW + 10_000;
    activeTestWallClock = installTestWallClock(cursor);
    // 冷启动建基 + 推进至 3 次在线完成
    advanceGame(contState, 0.5, { now: cursor, rng: () => 0.99 });
    assert.equal(contState.statsTracker.totalGathered, 0);
    let onlineGathers = 0;
    while (onlineGathers < 3) {
      cursor += 500;
      activeTestWallClock.setNow(cursor);
      const ev = advanceGame(contState, 0.5, { now: cursor, rng: () => 0.99 });
      if (ev.gathered) onlineGathers += 1;
    }
    assert.equal(contState.volume12!.v12GatherResonanceProgress, 3);
    assert.equal(contState.volume12!.v12GatherResonanceNextSeq, 3);

    const effDur = Math.max(
      0.6,
      officialAction.durationSec /
        (getMasteryBonuses(1).speedMult * (1 + getGatheringSkillBonuses(officialAction.reqLevel).speedBonusPct))
    );
    const sec2 = Math.max(10, Math.floor(effDur * 2) + 1);
    const qtyBeforeOff = getItemCount(contState, officialAction.outputItemId);
    const offRep = calculateAndApplyOfflineProgress(contState, sec2, {
      now: cursor + sec2 * 1000,
    });
    assert.ok(offRep !== null);
    assert.equal(contState.volume12!.v12GatherResonanceProgress, 0);
    assert.ok(getItemCount(contState, officialAction.outputItemId) >= qtyBeforeOff + 3);

    // 2. V12 侵蚀模拟与 XII-24 破源窗口在 timeMode='simulated' 下仍正常推进
    const simState = createInitialGameState('FIX06-D-Sim', { now: TEST_NOW });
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

    // 3. V11 危险区离线采集先获合法主产物再执行危急撤退
    const v11Haz = createInitialGameState('FIX06-D-V11Haz', { now: TEST_NOW });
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
  });
});
