import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID,
  VOLUME12_GATHERING_ACTIONS,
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
  enterVolume12,
  equipV12ResonanceInscription,
  MAX_V12_GATHER_SETTLED_IDS,
  prepareV12GatherResonancePlan,
  settleV12GatherResonanceBonus,
  syncVolume12Progress,
  V12_WINDOW_MAX_CREDIBLE_CLOCK_MS,
} from './systems/volume12System';
import {
  installTestWallClock,
  testPrepareV12AuthorityEvidenceUpTo,
  TestWallClockController,
} from './testHelpers/v12TestHelpers';
import { GameState, GatheringAction, V12GatherCompletionCredential } from './types';

const TEST_NOW = 1_702_000_000_000;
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
  state.currentMapId = action.reqMapId ?? 'xii_m14_abyss_rift';
  state.skills[action.skillId] = { xp: 0, level: Math.max(100, action.reqLevel) };
  state.mastery[action.id] = { xp: 0, level: 1 };

  const eqRes = equipV12ResonanceInscription(state, 'slot_explore', 'insc_exp_abyss_miner');
  assert.equal(eqRes.ok, true);
  return state;
}

describe('Stage XII-BATCH4-D-D-FIX-04｜在线与离线采集执行边界封闭', () => {
  const officialAction = VOLUME12_GATHERING_ACTIONS[6]; // gather_v12_core_black_gold (xii_m18)
  const altOfficialAction = VOLUME12_GATHERING_ACTIONS[0];

  it('FIX04-A: 在线执行边界（高权限执行器彻底封闭、tickGame 直调受限、巨大 dt 截断、同时间戳防刷、未来时钟拒绝与正式 advanceGame 闭环）', () => {
    // 1. 模块运行时导出 + 静态源码扫描验证：不存在高权限在线执行器导出
    for (const forbidden of [
      'executeOnlineGatheringStep',
      'issueV12GatherCompletionCredential',
      'runWithV12OnlineGatherContext',
      'isV12OnlineGatherInProgress',
      'commitOnlineV12GatherPlanAtomic',
    ]) {
      assert.equal(forbidden in volume12System, false, `volume12System must not export ${forbidden}`);
      assert.equal(forbidden in engineModule, false, `engine must not export ${forbidden}`);
    }

    const v12Src = fs.readFileSync(
      path.resolve(process.cwd(), 'src/game/systems/volume12System.ts'),
      'utf8'
    );
    const engineSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/game/systems/engine.ts'),
      'utf8'
    );
    assert.equal(
      /export\s+(?:function|const|class|type|interface)\s+(?:executeOnlineGatheringStep|issueV12GatherCompletionCredential|runWithV12OnlineGatherContext)\b/.test(
        v12Src
      ),
      false
    );
    assert.equal(/\bexport\s+function\s+executeOnlineGatheringStepInternal\b/.test(engineSrc), false);

    // 2. 纯规划器 prepareV12GatherResonancePlan 绝不写存档且产物无法直接用于 settleV12GatherResonanceBonus
    const state = createPreparedV12GatherState('FIX04-A', officialAction);
    assert.equal(startGatheringActivity(state, officialAction.id, TEST_NOW + 3_000).ok, true);
    const plan = prepareV12GatherResonancePlan(state, officialAction, {
      source: 'online',
      verifiedCompletions: 1,
      offlineBatchId: null,
      batchEndAt: null,
      now: TEST_NOW + 3_500,
    });
    assert.ok(plan !== null);
    assert.equal(getItemCount(state, officialAction.outputItemId), 0);
    assert.equal(state.volume12!.v12GatherResonanceProgress, 0);
    assert.equal(state.volume12!.v12GatherResonanceNextSeq, 0);

    const forgedFromPlan = {
      ...(plan as unknown as Record<string, unknown>),
      modId: 'perfect_zhetian',
      modEnabled: true,
      consumed: false,
    } as unknown as V12GatherCompletionCredential;
    assert.equal(
      settleV12GatherResonanceBonus(state, officialAction, forgedFromPlan, TEST_NOW + 3_500).triggered,
      false
    );
    assert.equal(state.volume12!.v12GatherResonanceProgress, 0);

    // 3. 绕过 advanceGame 直接调用 tickGame(..., dt=1000) 不能推进 V12 官方采集或签发凭证
    const directTickState = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 3_600)!;
    const directEv = tickGame(directTickState, 1000, { now: TEST_NOW + 3_600, rng: () => 0.99 });
    assert.equal(directEv.gathered, false);
    assert.equal(getItemCount(directTickState, officialAction.outputItemId), 0);
    assert.equal(directTickState.volume12!.v12GatherResonanceProgress, 0);
    assert.equal(directTickState.activity.type, 'idle');

    // 4. 先完成 FIX-06 冷启动基准建立，再通过 advanceGame 直接传入巨大 dt=1000 严格受限于 0.5s 上限（< 0.6s 最小周期 -> 0 次完成）
    const hugeDtState = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 3_200)!;
    activeTestWallClock = installTestWallClock(TEST_NOW + 3_200);
    const coldInitEv = advanceGame(hugeDtState, 0.5, { now: TEST_NOW + 3_200, rng: () => 0.99 });
    assert.equal(coldInitEv.gathered, false);
    assert.equal(hugeDtState.volume12!.v12GatherOnlineLastTickAt, TEST_NOW + 3_200);
    assert.equal(hugeDtState.activity.type === 'gathering' ? hugeDtState.activity.progressSec : -1, 0);

    activeTestWallClock.setNow(TEST_NOW + 3_700);
    const hugeEv = advanceGame(hugeDtState, 1000, { now: TEST_NOW + 3_700, rng: () => 0.99 });
    assert.equal(hugeEv.gathered, false);
    assert.equal(getItemCount(hugeDtState, officialAction.outputItemId), 0);
    assert.equal(
      hugeDtState.activity.type === 'gathering' ? hugeDtState.activity.progressSec : -1,
      0.5
    );

    // 5. 同一时间戳重复 wall_clock 调用不能继续推进采集或产生任何奖励
    for (let i = 0; i < 20; i += 1) {
      const dupEv = advanceGame(hugeDtState, 0.5, { now: TEST_NOW + 3_700, rng: () => 0.99 });
      assert.equal(dupEv.gathered, false);
    }
    assert.equal(getItemCount(hugeDtState, officialAction.outputItemId), 0);
    assert.equal(hugeDtState.volume12!.v12GatherResonanceProgress, 0);
    assert.equal(
      hugeDtState.activity.type === 'gathering' ? hugeDtState.activity.progressSec : -1,
      0.5
    );

    // 6. 伪造未来时间戳（> V12_WINDOW_MAX_CREDIBLE_CLOCK_MS 或 9e15）不能推进或奖励
    for (const futureTs of [V12_WINDOW_MAX_CREDIBLE_CLOCK_MS + 1, 9e15]) {
      const futureEv = advanceGame(hugeDtState, 0.5, { now: futureTs, rng: () => 0.99 });
      assert.equal(futureEv.gathered, false);
      assert.equal(getItemCount(hugeDtState, officialAction.outputItemId), 0);
      assert.equal(hugeDtState.volume12!.v12GatherResonanceProgress, 0);
    }

    // 7. 伪造 state/activity / 无权限 / 终局锁定状态不能通过 advanceGame 获取奖励
    const badActState = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 4_000)!;
    badActState.activity = {
      type: 'gathering',
      actionId: officialAction.id,
      skillId: 'herbalism',
      progressSec: 999,
    };
    assert.equal(advanceGame(badActState, 0.5, { now: TEST_NOW + 4_100 }).gathered, false);
    assert.equal(badActState.activity.type, 'idle');
    assert.equal(getItemCount(badActState, officialAction.outputItemId), 0);

    const lockedState = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 4_200)!;
    lockedState.volume12!.endingReached = 'corruption_ending';
    lockedState.volume12!.endingLocked = true;
    lockedState.volume12!.v12Corruption = 100;
    lockedState.volume12!.badEndingLockedReason = '在线侵蚀达到 100 坏结局锁定';
    assert.equal(advanceGame(lockedState, 0.5, { now: TEST_NOW + 4_700 }).gathered, false);
    assert.equal(getItemCount(lockedState, officialAction.outputItemId), 0);

    // 8. 正式 advanceGame（真实递进时间）完成 5 次采集，主产物与共鸣副产严格准确且余数推进
    let t = TEST_NOW + 5_000;
    let gathered = 0;
    while (gathered < 5) {
      activeTestWallClock.setNow(t);
      const ev = advanceGame(state, 0.5, { now: t, rng: () => 0.99 });
      t += 500;
      if (ev.gathered) gathered += 1;
    }
    assert.ok(getItemCount(state, officialAction.outputItemId) >= 6);
    assert.equal(state.volume12!.v12GatherResonanceProgress, 0);
    assert.equal(state.volume12!.v12GatherResonanceNextSeq, 5);
    assert.equal(getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 0);
  });

  it('FIX04-B: 离线执行边界（批处理器封闭、无法伪造窗口/完成数/未来时钟、24h封顶、水位线重叠裁剪、V11危险区不回退）', () => {
    // 1. 模块导出 + 静态源码扫描验证：不存在公开高权限离线批处理器
    for (const forbidden of [
      'executeOfflineGatheringBatch',
      'commitOfflineV12GatherPlanAtomic',
    ]) {
      assert.equal(forbidden in volume12System, false, `volume12System must not export ${forbidden}`);
      assert.equal(forbidden in offlineModule, false, `offlineSystem must not export ${forbidden}`);
    }
    const v12Src = fs.readFileSync(
      path.resolve(process.cwd(), 'src/game/systems/volume12System.ts'),
      'utf8'
    );
    const offlineSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/game/systems/offlineSystem.ts'),
      'utf8'
    );
    assert.equal(
      /export\s+(?:function|const|class|type|interface)\s+executeOfflineGatheringBatch\b/.test(v12Src),
      false
    );
    assert.equal(
      /\bexport\s+function\s+executeOfflineGatheringBatchInternal\b/.test(offlineSrc),
      false
    );

    // 2. 无法通过传入 verifiedCompletions / offlineBatchId 或未来时钟绕过正式离线结算
    const state = createPreparedV12GatherState('FIX04-B', officialAction);
    assert.equal(startGatheringActivity(state, officialAction.id, TEST_NOW + 1_000).ok, true);

    for (const badNow of [V12_WINDOW_MAX_CREDIBLE_CLOCK_MS + 1, 9e15]) {
      const futureRep = calculateAndApplyOfflineProgress(state, 3600, {
        now: badNow,
        windowStartAt: TEST_NOW + 2_000,
      });
      assert.equal(futureRep, null);
    }
    const futureWindowRep = calculateAndApplyOfflineProgress(state, 3600, {
      now: TEST_NOW + 100_000,
      windowStartAt: TEST_NOW + 200_000,
    });
    assert.equal(futureWindowRep, null);
    assert.equal(getItemCount(state, officialAction.outputItemId), 0);

    // 外部注入的 verifiedCompletions / offlineBatchId 不生效，且 1e9 秒巨大时长严格封顶 24h
    const hugeOff = calculateAndApplyOfflineProgress(state, 1e9, {
      now: TEST_NOW + 200_000_000,
      windowStartAt: TEST_NOW + 2_000,
      ...({ verifiedCompletions: 9999999, offlineBatchId: 'evil_batch' } as Record<string, unknown>),
    });
    assert.ok(hugeOff !== null);
    assert.equal(hugeOff!.cappedAt24h, true);
    assert.equal(hugeOff!.durationSec, 86400);
    assert.equal(
      state.volume12!.v12GatherResonanceSettledIds!.some((id) => id.includes('evil_batch')),
      false
    );
    assert.ok(
      state.volume12!.v12GatherResonanceSettledIds!.some((id) => id.startsWith('batch:v12_off_gather_'))
    );
    assert.equal(state.offlineMeta.lastSettledAt, TEST_NOW + 200_000_000);

    // 3. 同窗口重复调用返回 null，部分重叠窗口仅结算未消费增量
    const dupRep = calculateAndApplyOfflineProgress(state, 600, {
      now: TEST_NOW + 200_000_000,
      windowStartAt: TEST_NOW + 190_000_000,
    });
    assert.equal(dupRep, null);

    const qtyBeforeOverlap = getItemCount(state, officialAction.outputItemId);
    const overlapRep = calculateAndApplyOfflineProgress(state, 60, {
      now: TEST_NOW + 200_020_000, // 仅 +20s 超出水位线
      windowStartAt: TEST_NOW + 199_900_000,
    });
    assert.ok(overlapRep !== null);
    assert.equal(overlapRep!.durationSec, 20);
    assert.ok(getItemCount(state, officialAction.outputItemId) > qtyBeforeOverlap);

    // 4. 在线 + 离线余数保持严格连续 (3 + 2 = 5 -> +1 副产 & 归 0)
    const sParity = createPreparedV12GatherState('FIX04-B-Par', officialAction);
    sParity.skills[officialAction.skillId] = { xp: 0, level: officialAction.reqLevel };
    sParity.mastery[officialAction.id] = { xp: 0, level: 1 };
    assert.equal(startGatheringActivity(sParity, officialAction.id, TEST_NOW + 1_000).ok, true);
    let pNow = TEST_NOW + 2_000;
    let g3 = 0;
    activeTestWallClock = installTestWallClock(pNow);
    while (g3 < 3) {
      activeTestWallClock.setNow(pNow);
      const ev = advanceGame(sParity, 0.5, { now: pNow, rng: () => 0.99 });
      pNow += 500;
      if (ev.gathered) g3 += 1;
    }
    assert.equal(sParity.volume12!.v12GatherResonanceProgress, 3);
    const effDur = Math.max(
      0.6,
      officialAction.durationSec /
        (getMasteryBonuses(1).speedMult * (1 + getGatheringSkillBonuses(officialAction.reqLevel).speedBonusPct))
    );
    const secFor2 = Math.max(10, Math.floor(effDur * 2) + 1);
    const qtyBeforeParOff = getItemCount(sParity, officialAction.outputItemId);
    const parOff = calculateAndApplyOfflineProgress(sParity, secFor2, {
      now: pNow + secFor2 * 1000,
    });
    assert.ok(parOff !== null);
    assert.equal(sParity.volume12!.v12GatherResonanceProgress, 0);
    assert.ok(getItemCount(sParity, officialAction.outputItemId) >= qtyBeforeParOff + 3);

    // 5. V11 危险区离线采集触及危急撤退时，先收获合法撤退前时长主产物后再撤离为 idle（不回退 FIX-03 修复）
    const v11HazState = createInitialGameState('FIX04-V11Haz', { now: TEST_NOW });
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

  it('FIX04-C: 凭证跨档/跨版本/跨动作拒绝、6槽与 WDCS1 持久化及 200 条淘汰与安全整数上限闭环', () => {
    installMockLocalStorage();
    const state = createPreparedV12GatherState('FIX04-C', officialAction);
    assert.equal(startGatheringActivity(state, officialAction.id, TEST_NOW + 1_000).ok, true);

    // 1. 伪造跨存档/跨版本/跨动作/跨地图凭证均被拒绝
    const forgedVariants: V12GatherCompletionCredential[] = [
      {
        credentialId: 'v12gc_online_other_save_1_1702000002000',
        saveId: 'other_save',
        saveVersion: state.version,
        modId: 'perfect_zhetian',
        modEnabled: true,
        actionId: officialAction.id,
        actionModId: 'perfect_zhetian',
        mapId: officialAction.reqMapId!,
        outputItemId: officialAction.outputItemId,
        source: 'online',
        offlineBatchId: null,
        verifiedCompletions: 1,
        issuedAt: TEST_NOW + 2_000,
        consumed: false,
      },
      {
        credentialId: `v12gc_online_${state.saveId}_1_1702000002000`,
        saveId: state.saveId,
        saveVersion: state.version + 99,
        modId: 'perfect_zhetian',
        modEnabled: true,
        actionId: officialAction.id,
        actionModId: 'perfect_zhetian',
        mapId: officialAction.reqMapId!,
        outputItemId: officialAction.outputItemId,
        source: 'online',
        offlineBatchId: null,
        verifiedCompletions: 1,
        issuedAt: TEST_NOW + 2_000,
        consumed: false,
      },
      {
        credentialId: `v12gc_online_${state.saveId}_1_1702000002000`,
        saveId: state.saveId,
        saveVersion: state.version,
        modId: 'perfect_zhetian',
        modEnabled: true,
        actionId: altOfficialAction.id,
        actionModId: 'perfect_zhetian',
        mapId: altOfficialAction.reqMapId!,
        outputItemId: altOfficialAction.outputItemId,
        source: 'online',
        offlineBatchId: null,
        verifiedCompletions: 1,
        issuedAt: TEST_NOW + 2_000,
        consumed: false,
      },
    ];
    for (const badCred of forgedVariants) {
      assert.equal(
        settleV12GatherResonanceBonus(state, officialAction, badCred, TEST_NOW + 2_000).triggered,
        false
      );
    }
    assert.equal(state.volume12!.v12GatherResonanceProgress, 0);

    // 2. 连续 205 次离线结算淘汰最早记录后，存档保存/WDCS1 导入与回退水位线重放仍永久拒绝
    let cursor = TEST_NOW + 10_000;
    const firstNow = cursor + 20_000;
    const firstStart = cursor;
    assert.ok(calculateAndApplyOfflineProgress(state, 20, { now: firstNow, windowStartAt: firstStart }) !== null);
    cursor = firstNow + 5_000;
    for (let i = 2; i <= 205; i += 1) {
      const bStart = cursor;
      const bNow = cursor + 20_000;
      assert.ok(calculateAndApplyOfflineProgress(state, 20, { now: bNow, windowStartAt: bStart }) !== null);
      cursor = bNow + 5_000;
    }
    assert.equal(state.volume12!.v12GatherResonanceSettledIds!.length, MAX_V12_GATHER_SETTLED_IDS);
    assert.equal(state.volume12!.v12GatherResonanceNextSeq, 205);
    assert.equal(state.volume12!.v12GatherResonanceLastSettledSeq, 205);

    const qtyAfter205 = getItemCount(state, officialAction.outputItemId);
    const progAfter205 = state.volume12!.v12GatherResonanceProgress;

    assert.equal(trySaveGameToSlot('slot_1', state, { now: cursor + 1_000 }).ok, true);
    const loaded = loadSaveSlot('slot_1', cursor + 2_000);
    assert.equal(loaded.ok, true);
    if (loaded.ok) {
      const repOld = calculateAndApplyOfflineProgress(loaded.state, 20, {
        now: firstNow,
        windowStartAt: firstStart,
      });
      assert.equal(repOld, null);
      // 就算离线元水位线被归零，V12 持久化时间戳水位线仍永久拦截已被淘汰的最早批次
      loaded.state.offlineMeta.lastSettledAt = 0;
      const repOldBypassMeta = calculateAndApplyOfflineProgress(loaded.state, 20, {
        now: firstNow,
        windowStartAt: firstStart,
      });
      assert.ok(repOldBypassMeta !== null);
      assert.equal(getItemCount(loaded.state, officialAction.outputItemId), qtyAfter205);
      assert.equal(loaded.state.volume12!.v12GatherResonanceProgress, progAfter205);
    }

    const token = exportEncryptedSave(state, cursor + 3_000);
    const imported = importEncryptedSave(token, cursor + 4_000);
    assert.equal(imported.ok, true);
    if (imported.ok) {
      assert.equal(imported.state.volume12!.v12GatherResonanceNextSeq, 205);
      assert.equal(imported.state.volume12!.v12GatherResonanceLastSettledSeq, 205);

      // 3. 序列号触顶 MAX_SAFE_INTEGER 时通过 calculateAndApplyOfflineProgress fail-closed 原子回滚
      imported.state.volume12!.v12GatherResonanceNextSeq = Number.MAX_SAFE_INTEGER;
      imported.state.volume12!.v12GatherResonanceLastSettledSeq = Number.MAX_SAFE_INTEGER;
      const qtyBeforeCap = getItemCount(imported.state, officialAction.outputItemId);
      const progBeforeCap = imported.state.volume12!.v12GatherResonanceProgress;
      const capRep = calculateAndApplyOfflineProgress(imported.state, 60, {
        now: cursor + 80_000,
        windowStartAt: cursor + 10_000,
      });
      assert.ok(capRep !== null);
      assert.equal(getItemCount(imported.state, officialAction.outputItemId), qtyBeforeCap);
      assert.equal(imported.state.volume12!.v12GatherResonanceProgress, progBeforeCap);
      assert.equal(imported.state.volume12!.v12GatherResonanceNextSeq, Number.MAX_SAFE_INTEGER);
    }
  });
});
