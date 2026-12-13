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
import {
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
  loadSaveSlot,
  parseSaveJson,
  serializeGameStateToJson,
  trySaveGameToSlot,
} from './systems/saveSystem';
import { getGatheringSkillBonuses, getMasteryBonuses } from './systems/skillSystem';
import * as volume12System from './systems/volume12System';
import {
  attemptV12R29InternalBreakthrough,
  enterVolume12,
  equipV12ResonanceInscription,
  getV12CorruptionResistance,
  prepareV12GatherResonancePlan,
  settleV12GatherResonanceBonus,
  syncVolume12Progress,
  triggerAltarFinalBattle,
  V12_WINDOW_MAX_CREDIBLE_CLOCK_MS,
} from './systems/volume12System';
import {
  installTestWallClock,
  testPrepareV12AuthorityEvidenceUpTo,
  TestWallClockController,
} from './testHelpers/v12TestHelpers';
import { GameState, GatheringAction, V12GatherCompletionCredential } from './types';

const TEST_NOW = 1_703_000_000_000;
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

  const eqRes = equipV12ResonanceInscription(state, 'slot_explore', 'insc_exp_abyss_miner');
  assert.equal(eqRes.ok, true);
  return state;
}

describe('Stage XII-BATCH4-D-D-FIX-05｜模拟时间模式与在线采集权限隔离', () => {
  const officialAction = VOLUME12_GATHERING_ACTIONS[6]; // gather_v12_core_black_gold (xii_m18)

  it('FIX05-A: 原始漏洞复现与封闭验证（相同 now 重复调用 timeMode=simulated, dt=0.5, speedMultiplier=10 零额外 V12 采集推进）', () => {
    // 1. 已有时间水位线 T0：连续 25 次调用 simulated + 10x + dt=0.5 -> 0 完成、0 主产物、0 副产、水位线不变
    const stateSeeded = createPreparedV12GatherState('FIX05-A-Seeded', officialAction);
    assert.equal(startGatheringActivity(stateSeeded, officialAction.id, TEST_NOW + 3_000).ok, true);
    activeTestWallClock = installTestWallClock(TEST_NOW + 3_400);
    const coldSeedEv = advanceGame(stateSeeded, 0.1, {
      now: TEST_NOW + 3_400,
      speedMultiplier: 1,
      timeMode: 'wall_clock',
      rng: () => 0.99,
    });
    assert.equal(coldSeedEv.gathered, false);
    assert.equal(stateSeeded.volume12!.v12GatherOnlineLastTickAt, TEST_NOW + 3_400);
    assert.equal(stateSeeded.activity.type === 'gathering' ? stateSeeded.activity.progressSec : -1, 0);

    const T0 = TEST_NOW + 3_500;
    activeTestWallClock.setNow(T0);
    const initEv = advanceGame(stateSeeded, 0.1, {
      now: T0,
      speedMultiplier: 1,
      timeMode: 'wall_clock',
      rng: () => 0.99,
    });
    assert.equal(initEv.gathered, false);
    assert.equal(stateSeeded.volume12!.v12GatherOnlineLastTickAt, T0);
    const qtyAtT0 = getItemCount(stateSeeded, officialAction.outputItemId);
    const progAtT0 = stateSeeded.volume12!.v12GatherResonanceProgress;
    const gatheredTotalAtT0 = stateSeeded.statsTracker.totalGathered;
    const seqAtT0 = stateSeeded.volume12!.v12GatherResonanceNextSeq;

    let simCompletedEvents = 0;
    for (let i = 0; i < 25; i += 1) {
      const ev = advanceGame(stateSeeded, 0.5, {
        now: T0,
        speedMultiplier: 10,
        timeMode: 'simulated',
        rng: () => 0.99,
      });
      if (ev.gathered) simCompletedEvents += 1;
    }
    assert.equal(simCompletedEvents, 0);
    assert.equal(stateSeeded.statsTracker.totalGathered, gatheredTotalAtT0);
    assert.equal(getItemCount(stateSeeded, officialAction.outputItemId), qtyAtT0);
    assert.equal(stateSeeded.volume12!.v12GatherResonanceProgress, progAtT0);
    assert.equal(stateSeeded.volume12!.v12GatherResonanceNextSeq, seqAtT0);
    assert.equal(stateSeeded.volume12!.v12GatherOnlineLastTickAt, T0);
    assert.equal(
      stateSeeded.activity.type === 'gathering' ? stateSeeded.activity.progressSec : -1,
      0.1
    );

    // 2. 冷启动对比：相同初始态连续 20 次 simulated vs wall_clock（同 now, dt=0.5, 10x）完全一致，simulated 不多给 1 秒预算
    const coldWall = createPreparedV12GatherState('FIX05-A-Cold', officialAction);
    assert.equal(startGatheringActivity(coldWall, officialAction.id, TEST_NOW + 3_000).ok, true);
    const coldSim = parseSaveJson(serializeGameStateToJson(coldWall), TEST_NOW + 3_000)!;

    let wallGatherEvents = 0;
    let simGatherEvents = 0;
    for (let i = 0; i < 20; i += 1) {
      const evW = advanceGame(coldWall, 0.5, {
        now: T0,
        speedMultiplier: 10,
        timeMode: 'wall_clock',
        rng: () => 0.99,
      });
      const evS = advanceGame(coldSim, 0.5, {
        now: T0,
        speedMultiplier: 10,
        timeMode: 'simulated',
        rng: () => 0.99,
      });
      if (evW.gathered) wallGatherEvents += 1;
      if (evS.gathered) simGatherEvents += 1;
    }
    assert.equal(simGatherEvents, wallGatherEvents);
    assert.equal(coldSim.statsTracker.totalGathered, coldWall.statsTracker.totalGathered);
    assert.equal(
      getItemCount(coldSim, officialAction.outputItemId),
      getItemCount(coldWall, officialAction.outputItemId)
    );
    assert.equal(
      coldSim.volume12!.v12GatherResonanceProgress,
      coldWall.volume12!.v12GatherResonanceProgress
    );
    assert.equal(
      coldSim.volume12!.v12GatherOnlineLastTickAt,
      coldWall.volume12!.v12GatherOnlineLastTickAt
    );
    assert.equal(
      coldSim.volume12!.v12GatherResonanceNextSeq,
      coldWall.volume12!.v12GatherResonanceNextSeq
    );
    // 单帧封顶 5.0s（仅首帧生效，后续 19 帧为 0），绝不会出现 20×5s=100s 的暴刷
    assert.ok(coldSim.statsTracker.totalGathered <= 1);
  });

  it('FIX05-B: 时间攻击边界（未来时间、时间回退、同毫秒、mode切换、大时间差、变速、NaN/负dt、状态克隆及存档恢复后重放）', () => {
    installMockLocalStorage();
    const state = createPreparedV12GatherState('FIX05-B', officialAction);
    assert.equal(startGatheringActivity(state, officialAction.id, TEST_NOW + 3_000).ok, true);

    let t = TEST_NOW + 4_000;
    activeTestWallClock = installTestWallClock(t);
    advanceGame(state, 0.2, { now: t, speedMultiplier: 1, rng: () => 0.99 });
    assert.equal(state.volume12!.v12GatherOnlineLastTickAt, t);
    const qtySnap1 = getItemCount(state, officialAction.outputItemId);
    const progSnap1 = state.activity.type === 'gathering' ? state.activity.progressSec : -1;

    // 1. 未来时间 (> V12_WINDOW_MAX_CREDIBLE_CLOCK_MS, 9e15) 即使配合 simulated 均 fail-closed
    for (const futureNow of [V12_WINDOW_MAX_CREDIBLE_CLOCK_MS + 1, 9e15]) {
      const fEv = advanceGame(state, 0.5, {
        now: futureNow,
        speedMultiplier: 10,
        timeMode: 'simulated',
        rng: () => 0.99,
      });
      assert.equal(fEv.gathered, false);
    }
    assert.equal(getItemCount(state, officialAction.outputItemId), qtySnap1);
    assert.equal(state.volume12!.v12GatherOnlineLastTickAt, t);

    // 2. 时间回退 + 同毫秒重复 + wall_clock/simulated 频繁切换均零增长
    for (const [ts, mode, spd, dtVal] of [
      [t - 5_000, 'simulated', 10, 0.5],
      [t - 1, 'wall_clock', 5, 0.5],
      [t, 'simulated', 10, 0.5],
      [t, 'wall_clock', 2, 0.5],
      [t, 'simulated', 1, 0.5],
      [t + 500, 'simulated', 1, Number.NaN],
      [t + 500, 'simulated', 1, Number.POSITIVE_INFINITY],
      [t + 500, 'simulated', 1, -10],
      [t + 500, 'simulated', 1, 0],
    ] as const) {
      const ev = advanceGame(state, dtVal, {
        now: ts,
        speedMultiplier: spd,
        timeMode: mode,
        rng: () => 0.99,
      });
      assert.equal(ev.gathered, false);
    }
    assert.equal(getItemCount(state, officialAction.outputItemId), qtySnap1);
    assert.equal(
      state.activity.type === 'gathering' ? state.activity.progressSec : -1,
      progSnap1
    );

    // 3. 极大时间差 (+86400s) 搭配巨大 dt=1000 与 simulated，仍受单帧真实步长 0.5s * speedMultiplier 封顶
    const jumpState = parseSaveJson(serializeGameStateToJson(state), t + 100)!;
    activeTestWallClock.setNow(t + 86_400_000);
    advanceGame(jumpState, 1000, {
      now: t + 86_400_000,
      speedMultiplier: 1,
      timeMode: 'simulated',
      rng: () => 0.99,
    });
    assert.equal(
      jumpState.activity.type === 'gathering'
        ? Number(jumpState.activity.progressSec.toFixed(4))
        : -1,
      Number((progSnap1 + 0.5).toFixed(4))
    );
    assert.equal(getItemCount(jumpState, officialAction.outputItemId), qtySnap1);

    // 4. structuredClone 状态对象切换 + 6槽保存恢复 + WDCS1 加密导入恢复后，旧时间戳在 simulated 下仍被水位线拦截
    const cloned = structuredClone(jumpState);
    const evCloned = advanceGame(cloned, 0.5, {
      now: t + 86_400_000,
      speedMultiplier: 10,
      timeMode: 'simulated',
      rng: () => 0.99,
    });
    assert.equal(evCloned.gathered, false);

    const slotT = t + 86_400_000;
    assert.equal(trySaveGameToSlot('slot_1', cloned, { now: slotT }).ok, true);
    const loaded = loadSaveSlot('slot_1', slotT + 100);
    assert.equal(loaded.ok, true);
    if (loaded.ok) {
      assert.equal(loaded.state.volume12!.v12GatherOnlineLastTickAt, slotT);
      const evAfterLoad = advanceGame(loaded.state, 0.5, {
        now: slotT,
        speedMultiplier: 10,
        timeMode: 'simulated',
        rng: () => 0.99,
      });
      assert.equal(evAfterLoad.gathered, false);
      assert.equal(loaded.state.statsTracker.totalGathered, cloned.statsTracker.totalGathered);
    }

    const token = exportEncryptedSave(cloned, slotT + 200);
    const imported = importEncryptedSave(token, slotT + 300);
    assert.equal(imported.ok, true);
    if (imported.ok) {
      assert.equal(imported.state.volume12!.v12GatherOnlineLastTickAt, slotT);
      const evAfterImport = advanceGame(imported.state, 0.5, {
        now: slotT,
        speedMultiplier: 10,
        timeMode: 'simulated',
        rng: () => 0.99,
      });
      assert.equal(evAfterImport.gathered, false);
      assert.equal(imported.state.statsTracker.totalGathered, cloned.statsTracker.totalGathered);
    }
  });

  it('FIX05-C: 正常功能保持（wall-clock 在线+离线连续余数、simulated 合法模拟系统不受损、V11 危险区先采后撤）', () => {
    // 1. wall-clock 在线 3 次 + 离线 2 次正常结算主副产与 0..4 余数
    const gState = createPreparedV12GatherState('FIX05-C-Gather', officialAction);
    gState.skills[officialAction.skillId] = { xp: 0, level: officialAction.reqLevel };
    gState.mastery[officialAction.id] = { xp: 0, level: 1 };
    assert.equal(startGatheringActivity(gState, officialAction.id, TEST_NOW + 3_000).ok, true);
    let nowCursor = TEST_NOW + 4_000;
    let count3 = 0;
    activeTestWallClock = installTestWallClock(nowCursor);
    while (count3 < 3) {
      activeTestWallClock.setNow(nowCursor);
      const ev = advanceGame(gState, 0.5, { now: nowCursor, rng: () => 0.99 });
      nowCursor += 500;
      if (ev.gathered) count3 += 1;
    }
    assert.equal(gState.volume12!.v12GatherResonanceProgress, 3);
    const effDur = Math.max(
      0.6,
      officialAction.durationSec /
        (getMasteryBonuses(1).speedMult * (1 + getGatheringSkillBonuses(officialAction.reqLevel).speedBonusPct))
    );
    const sec2 = Math.max(10, Math.floor(effDur * 2) + 1);
    const qtyBeforeOff = getItemCount(gState, officialAction.outputItemId);
    const offRep = calculateAndApplyOfflineProgress(gState, sec2, {
      now: nowCursor + sec2 * 1000,
    });
    assert.ok(offRep !== null);
    assert.equal(gState.volume12!.v12GatherResonanceProgress, 0);
    assert.ok(getItemCount(gState, officialAction.outputItemId) >= qtyBeforeOff + 3);
    assert.equal(getItemCount(gState, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 0);

    // 2. timeMode: 'simulated' 下其他合法模拟系统（V12 侵蚀模拟 + XII-24 破源窗口倒计时）仍正常运作
    const simOther = createInitialGameState('FIX05-C-SimOther', { now: TEST_NOW });
    toggleModPack(simOther, 'perfect_zhetian', true);
    simOther.realmIndex = 29;
    simOther.stage = 'immortal';
    simOther.level = 360;
    simOther.spiritRoot.awakened = true;
    simOther.cultivationXp = 1e26;
    grantPlotFlag(simOther, 'flag_v11_volume_completed');
    syncUnlockedMaps(simOther);
    assert.equal(enterVolume12(simOther, TEST_NOW + 1_000).ok, true);
    testPrepareV12AuthorityEvidenceUpTo(simOther, 'P10');
    syncVolume12Progress(simOther, TEST_NOW + 2_000);
    simOther.currentMapId = 'xii_m14_ominous_infection_plain';
    simOther.unlockedMaps.push('xii_m14_ominous_infection_plain', VOLUME12_ALTAR_FINAL_MAP_ID);
    simOther.volume12!.v12Corruption = 0;
    simOther.activity = { type: 'cultivating', mode: 'mortalMeditation' };

    for (let i = 0; i < 20; i += 1) {
      advanceGame(simOther, 0.5, {
        now: TEST_NOW + 3_000,
        timeMode: 'simulated',
        speedMultiplier: 1,
      });
    }
    const mapDef = VOLUME12_MAPS.xii_m14_ominous_infection_plain;
    const expectedCorr = Number(
      ((10 / 60) * (mapDef.v12CorruptionRatePerMin ?? 0) * (1 - getV12CorruptionResistance(simOther)) * (mapDef.v12CorruptionEnvMult ?? 1)).toFixed(4)
    );
    assert.ok(Math.abs(simOther.volume12!.v12Corruption - expectedCorr) <= 0.002);

    // XII-24 破源窗口倒计时在 simulated 模式下亦保持精准推进
    addItemToInventory(simOther, 'mat_v12_primordial_l1_fragment', 200);
    addItemToInventory(simOther, 'mat_v12_primordial_l2_sample', 400);
    addItemToInventory(simOther, 'item_v12_netherworld_broken_seal', 5);
    simOther.unlockedMaps.push(...VOLUME12_ALL_MAP_IDS);
    simOther.unlockedMaps = Array.from(new Set(simOther.unlockedMaps));
    syncUnlockedMaps(simOther);
    while (simOther.volume12!.r29StageId !== 'r29_jidao_deep') {
      const btRes = attemptV12R29InternalBreakthrough(simOther, TEST_NOW + 19_000);
      assert.equal(btRes.ok, true, btRes.message);
    }
    grantPlotFlag(simOther, 'flag_v12_plateau_consciousness_studied');
    grantPlotFlag(simOther, 'flag_v12_revival_mechanism_cracked');
    grantPlotFlag(simOther, 'flag_v12_consciousness_interference_blocked');
    syncVolume12Progress(simOther, TEST_NOW + 19_500);
    simOther.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    simOther.activity = { type: 'idle' };
    const trig = triggerAltarFinalBattle(simOther, 'force', TEST_NOW + 20_000);
    assert.equal(trig.ok, true, trig.message);
    const winBefore = simOther.volume12!.altarFinalBattle.sourceBreakWindowSec;
    advanceGame(simOther, 0.5, {
      now: TEST_NOW + 20_500,
      timeMode: 'simulated',
      rng: () => 0.5,
    });
    assert.equal(
      Number((winBefore - simOther.volume12!.altarFinalBattle.sourceBreakWindowSec).toFixed(4)),
      0.5
    );

    // 3. V11 危险区离线采集与危急撤退顺序不变
    const v11HazState = createInitialGameState('FIX05-V11Haz', { now: TEST_NOW });
    toggleModPack(v11HazState, 'perfect_zhetian', true);
    v11HazState.realmIndex = 27;
    v11HazState.stage = 'immortal';
    v11HazState.spiritRoot.awakened = true;
    grantPlotFlag(v11HazState, 'flag_v11_entered');
    syncUnlockedMaps(v11HazState);
    if (!v11HazState.unlockedMaps.includes('xi_m01_ember_wasteland')) {
      v11HazState.unlockedMaps.push('xi_m01_ember_wasteland');
    }
    v11HazState.currentMapId = 'xi_m01_ember_wasteland';
    v11HazState.skills.mining = { xp: 0, level: 220 };
    if (v11HazState.aboveHeavens) {
      v11HazState.aboveHeavens.enteredAt = TEST_NOW + 500;
      v11HazState.aboveHeavens.v11Corruption = 74;
    }
    assert.equal(startGatheringActivity(v11HazState, 'gather_v11_pure_jade_ash', TEST_NOW + 1_000).ok, true);
    const v11Off = calculateAndApplyOfflineProgress(v11HazState, 3600, {
      now: TEST_NOW + 3_601_000,
    });
    assert.ok(v11Off !== null);
    assert.equal(v11Off!.retreatedSafely, true);
    assert.ok(getItemCount(v11HazState, 'mat_v11_pure_jade_ash') > 0);
    assert.equal(v11HazState.activity.type, 'idle');
  });

  it('FIX05-D: 安全边界证明（无公开预算参数/高权限函数导出、直调 tickGame 受阻、外部无法伪造或重复消费凭证）', () => {
    for (const forbidden of [
      'executeOnlineGatheringStep',
      'executeOfflineGatheringBatch',
      'issueV12GatherCompletionCredential',
      'runWithV12OnlineGatherContext',
      'isV12OnlineGatherInProgress',
      'commitOnlineV12GatherPlanAtomic',
      'commitOfflineV12GatherPlanAtomic',
      'advanceGameOnlineGatherContextByState',
      'issuedOnlineV12GatherCredentials',
    ]) {
      assert.equal(forbidden in volume12System, false);
      assert.equal(forbidden in engineModule, false);
      assert.equal(forbidden in offlineModule, false);
    }

    const engineSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/game/systems/engine.ts'),
      'utf8'
    );
    // tickGame 公开入参签名不得再暴露任何可信采集预算字段
    assert.equal(engineSrc.includes('_v12GatherFrameBudgetSec'), false);

    // 直接通过 tickGame 传入 timeMode='simulated' + 伪造上下文字段仍完全无法推进 V12 官方采集
    const state = createPreparedV12GatherState('FIX05-D', officialAction);
    assert.equal(startGatheringActivity(state, officialAction.id, TEST_NOW + 1_000).ok, true);
    const evTick = tickGame(state, 1.0, {
      now: TEST_NOW + 2_000,
      timeMode: 'simulated',
      ...({ _v12GatherFrameBudgetSec: 999 } as Record<string, unknown>),
    });
    assert.equal(evTick.gathered, false);
    assert.equal(state.activity.type, 'idle');
    assert.equal(getItemCount(state, officialAction.outputItemId), 0);
    assert.equal(state.volume12!.v12GatherResonanceProgress, 0);

    // prepareV12GatherResonancePlan 仅只读规划，产物对象与手工凭证均无法通过 settleV12GatherResonanceBonus 生效
    assert.equal(startGatheringActivity(state, officialAction.id, TEST_NOW + 3_000).ok, true);
    const plan = prepareV12GatherResonancePlan(state, officialAction, {
      source: 'online',
      verifiedCompletions: 1,
      offlineBatchId: null,
      batchEndAt: null,
      now: TEST_NOW + 4_000,
    });
    assert.ok(plan !== null);
    const craftedCred = {
      ...(plan as unknown as Record<string, unknown>),
      modId: 'perfect_zhetian',
      modEnabled: true,
      consumed: false,
    } as unknown as V12GatherCompletionCredential;
    assert.equal(
      settleV12GatherResonanceBonus(state, officialAction, craftedCred, TEST_NOW + 4_000).triggered,
      false
    );
    assert.equal(state.volume12!.v12GatherResonanceProgress, 0);
  });
});
