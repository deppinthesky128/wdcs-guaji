import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ITEMS } from './data/items';
import { GATHERING_ACTIONS } from './data/skills';
import {
  VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID,
  VOLUME12_GATHERING_ACTIONS,
} from './data/volume12WorldData';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { advanceGame, startGatheringActivity } from './systems/engine';
import { addItemToInventory, getItemCount } from './systems/inventorySystem';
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
  reconcileV12AuthorityProgress,
  resolveUnifiedOfflineWindow,
  runWithV12OfflineSettlementContext,
  sanitizeV12GatherResonanceLastSettledAt,
  sanitizeV12GatherResonanceLastSettledSeq,
  sanitizeV12GatherResonanceNextSeq,
  settleV12GatherResonanceBonus,
  syncVolume12Progress,
} from './systems/volume12System';
import {
  installTestWallClock,
  testPrepareV12AuthorityEvidenceUpTo,
  TestWallClockController,
} from './testHelpers/v12TestHelpers';
import { GameState, GatheringAction, V12GatherCompletionCredential } from './types';

const TEST_NOW = 1_701_000_000_000;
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

describe('Stage XII-BATCH4-D-D-FIX-03｜可信采集签发与离线结算水位线修复', () => {
  const officialAction = VOLUME12_GATHERING_ACTIONS[6]; // gather_v12_core_black_gold (xii_m18)

  it('FIX03-A: 可信签发边界（移除公开铸造入口、拒绝伪造上下文/activity/参数、主副产原子绑定与全权限约束）', () => {
    activeTestWallClock = installTestWallClock(TEST_NOW + 3_000);
    const state = createPreparedV12GatherState('FIX03-A', officialAction);

    // 1. volume12System 不得对外导出公开凭证签发器、上下文 wrapper 或高权限采集执行器
    assert.equal('issueV12GatherCompletionCredential' in volume12System, false);
    assert.equal('runWithV12OnlineGatherContext' in volume12System, false);
    assert.equal('isV12OnlineGatherInProgress' in volume12System, false);
    assert.equal('executeOnlineGatheringStep' in volume12System, false);
    assert.equal('executeOfflineGatheringBatch' in volume12System, false);

    // 2. runWithV12OfflineSettlementContext 仅作禁用锁，不能铸造任何副产凭证
    state.activity = {
      type: 'gathering',
      actionId: officialAction.id,
      skillId: officialAction.skillId,
      progressSec: 0,
    };
    const forgedCred: V12GatherCompletionCredential = {
      credentialId: 'v12gc_offline_FIX03-A_1_1701000001000',
      saveId: state.saveId,
      saveVersion: state.version,
      modId: 'perfect_zhetian',
      modEnabled: true,
      actionId: officialAction.id,
      actionModId: 'perfect_zhetian',
      mapId: officialAction.reqMapId!,
      outputItemId: officialAction.outputItemId,
      source: 'offline',
      offlineBatchId: 'forged_batch',
      verifiedCompletions: 5,
      issuedAt: TEST_NOW + 3_000,
      consumed: false,
    };
    const insideOfflineDenial = runWithV12OfflineSettlementContext(state, () =>
      settleV12GatherResonanceBonus(state, officialAction, forgedCred, TEST_NOW + 3_000)
    );
    assert.equal(insideOfflineDenial.triggered, false);
    assert.equal(state.volume12!.v12GatherResonanceProgress, 0);

    // 3. 伪造 state/activity（progressSec=0 或 actionId/skillId 不匹配）不能通过 advanceGame 生成凭证
    activeTestWallClock.setNow(TEST_NOW + 3_100);
    assert.equal(
      advanceGame(state, 0.1, { now: TEST_NOW + 3_100, rng: () => 0.5 }).gathered,
      false
    );
    assert.equal(state.volume12!.v12GatherResonanceProgress, 0);
    assert.equal(getItemCount(state, officialAction.outputItemId), 0);

    const mismatchedActivity = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 3_200)!;
    mismatchedActivity.activity = {
      type: 'gathering',
      actionId: officialAction.id,
      skillId: 'fishing',
      progressSec: 999,
    };
    activeTestWallClock.setNow(TEST_NOW + 3_200);
    assert.equal(
      advanceGame(mismatchedActivity, 0.5, { now: TEST_NOW + 3_200 }).gathered,
      false
    );
    assert.equal(mismatchedActivity.activity.type, 'idle');
    assert.equal(mismatchedActivity.volume12!.v12GatherResonanceProgress, 0);

    // 4. calculateAndApplyOfflineProgress 严格拒绝不足 10s 或外部篡改参数且遵循统一水位线
    const beforeQty = getItemCount(state, officialAction.outputItemId);
    const badBatch = calculateAndApplyOfflineProgress(state, 5, {
      now: TEST_NOW + 5_000,
      ...({ verifiedCompletions: 999, offlineBatchId: 'hijacked_batch' } as Record<string, unknown>),
    });
    assert.equal(badBatch, null);
    assert.equal(getItemCount(state, officialAction.outputItemId), beforeQty);

    // 5. 正式在线 advanceGame 与正式离线 calculateAndApplyOfflineProgress 各自真实发放主产物 + 副产
    assert.equal(startGatheringActivity(state, officialAction.id, TEST_NOW + 4_000).ok, true);
    let t = TEST_NOW + 4_500;
    let onlineGathers = 0;
    while (onlineGathers < 5) {
      activeTestWallClock.setNow(t);
      const ev = advanceGame(state, 0.5, { now: t, rng: () => 0.99 });
      t += 500;
      if (ev.gathered) onlineGathers += 1;
    }
    const qtyAfterOnline = getItemCount(state, officialAction.outputItemId);
    assert.ok(qtyAfterOnline >= 6);
    assert.equal(state.volume12!.v12GatherResonanceProgress, 0);

    const offRep = calculateAndApplyOfflineProgress(state, 600, {
      now: t + 600_000,
      windowStartAt: t,
    });
    assert.ok(offRep !== null);
    assert.ok(getItemCount(state, officialAction.outputItemId) > qtyAfterOnline);
    assert.equal(getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 0);

    // 6. 非法动作、未解锁地图、未入 V12、关闭 Mod 均无副产且不污染库存
    for (const mutateInvalid of [
      (s: GameState) => {
        s.activity = { type: 'gathering', actionId: 'non_existent_gather', skillId: officialAction.skillId, progressSec: 0 };
      },
      (s: GameState) => {
        s.unlockedMaps = s.unlockedMaps.filter((m) => m !== officialAction.reqMapId);
      },
      (s: GameState) => {
        s.volume12!.enteredAt = null;
      },
      (s: GameState) => {
        toggleModPack(s, 'perfect_zhetian', false, { bypassRealmLock: true, now: t + 700_000 });
      },
    ]) {
      const invState = parseSaveJson(serializeGameStateToJson(state), t + 605_000)!;
      const startInvQty = getItemCount(invState, officialAction.outputItemId);
      const startResProg = invState.volume12!.v12GatherResonanceProgress;
      mutateInvalid(invState);
      calculateAndApplyOfflineProgress(invState, 600, { now: t + 1_300_000 });
      assert.equal(getItemCount(invState, officialAction.outputItemId), startInvQty);
      if (invState.volume12) {
        assert.equal(invState.volume12.v12GatherResonanceProgress, startResProg);
      }
    }
  });

  it('FIX03-B: 统一离线水位线（显式/隐式共享、微漂移防重、部分重叠裁剪、异常/零负时长、演示调用与在线/离线连续余数）', () => {
    // 1. 显式窗口首次结算推进水位线，再次同窗口与旧窗口晚到均返回 null
    const sExp = createPreparedV12GatherState('FIX03-B-Exp', officialAction);
    sExp.activity = { type: 'gathering', actionId: officialAction.id, skillId: officialAction.skillId, progressSec: 0 };
    const rExp1 = calculateAndApplyOfflineProgress(sExp, 120, {
      now: TEST_NOW + 120_000,
      windowStartAt: TEST_NOW + 20_000,
    });
    assert.ok(rExp1 !== null);
    assert.equal(rExp1.durationSec, 100);
    assert.equal(sExp.offlineMeta.lastSettledAt, TEST_NOW + 120_000);
    assert.equal(sExp.volume12!.v12GatherResonanceLastSettledAt, TEST_NOW + 120_000);

    const qtyAfterExp1 = getItemCount(sExp, officialAction.outputItemId);
    assert.equal(
      calculateAndApplyOfflineProgress(sExp, 120, {
        now: TEST_NOW + 120_000,
        windowStartAt: TEST_NOW + 20_000,
      }),
      null
    );
    // 旧窗口晚到（now < lastSettledAt）返回 null
    assert.equal(
      calculateAndApplyOfflineProgress(sExp, 60, {
        now: TEST_NOW + 80_000,
        windowStartAt: TEST_NOW + 20_000,
      }),
      null
    );
    assert.equal(getItemCount(sExp, officialAction.outputItemId), qtyAfterExp1);

    // 2. 无显式 windowStartAt（含 App.tsx 演示路径）：连续重叠调用即使 now 微小变化也禁止重复领取
    const sImp = createPreparedV12GatherState('FIX03-B-Imp', officialAction);
    sImp.offlineDemoUnlocked = true;
    sImp.activity = { type: 'gathering', actionId: officialAction.id, skillId: officialAction.skillId, progressSec: 0 };

    const demoNow1 = TEST_NOW + 3_600_000;
    const d1 = calculateAndApplyOfflineProgress(sImp, 3600, { now: demoNow1 });
    assert.ok(d1 !== null);
    assert.equal(d1.durationSec, 3600);
    assert.equal(sImp.offlineMeta.lastSettledAt, demoNow1);
    const qtyDemo1 = getItemCount(sImp, officialAction.outputItemId);

    // 微小时间戳漂移（+500ms、+5s）：重叠区间 <10s，直接拦截为 null
    assert.equal(calculateAndApplyOfflineProgress(sImp, 3600, { now: demoNow1 + 500 }), null);
    assert.equal(calculateAndApplyOfflineProgress(sImp, 3600, { now: demoNow1 + 5_000 }), null);
    assert.equal(getItemCount(sImp, officialAction.outputItemId), qtyDemo1);

    // 部分重叠窗口（前进 30s 再请求 3600s）：仅结算未消费的 [demoNow1, demoNow1 + 30s] = 30s！
    const dPartial = calculateAndApplyOfflineProgress(sImp, 3600, { now: demoNow1 + 30_000 });
    assert.ok(dPartial !== null);
    assert.equal(dPartial.durationSec, 30);
    assert.equal(sImp.offlineMeta.lastSettledAt, demoNow1 + 30_000);

    // 全新非重叠窗口（前进 120s 后结算 60s）正常推进
    const dFresh = calculateAndApplyOfflineProgress(sImp, 60, { now: demoNow1 + 150_000 });
    assert.ok(dFresh !== null);
    assert.equal(dFresh.durationSec, 60);

    // 3. 零时长与负时长返回 null 且不改水位线
    const wmBeforeZero = sImp.offlineMeta.lastSettledAt;
    assert.equal(calculateAndApplyOfflineProgress(sImp, 0, { now: demoNow1 + 200_000 }), null);
    assert.equal(calculateAndApplyOfflineProgress(sImp, -60, { now: demoNow1 + 200_000 }), null);
    assert.equal(
      resolveUnifiedOfflineWindow(sImp, 5, { now: demoNow1 + 200_000 }),
      null
    );
    assert.equal(sImp.offlineMeta.lastSettledAt, wmBeforeZero);

    // 4. 失败/被阻止后水位线不推进，条件恢复后可正常重试
    const sRetry = createPreparedV12GatherState('FIX03-B-Retry', officialAction);
    sRetry.activity = { type: 'gathering', actionId: officialAction.id, skillId: officialAction.skillId, progressSec: 0 };
    assert.equal(calculateAndApplyOfflineProgress(sRetry, 30, { now: Number.NaN }), null);
    assert.equal(sRetry.offlineMeta.lastSettledAt, 0);
    const retryOk = calculateAndApplyOfflineProgress(sRetry, 30, { now: TEST_NOW + 40_000 });
    assert.ok(retryOk !== null && retryOk.durationSec === 30);
    assert.equal(sRetry.offlineMeta.lastSettledAt, TEST_NOW + 40_000);

    // 5. 检查 App.tsx handleSimulateOfflineDemo 确实受统一水位线返回 null 拦截控制
    const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
    assert.match(appSrc, /handleSimulateOfflineDemo[\s\S]*calculateAndApplyOfflineProgress\(next,\s*seconds,\s*\{\s*now:\s*Date\.now\(\)\s*\}\)[\s\S]*if\s*\(!report\)\s*return\s*false/);

    // 6. 在线 3 次 + 离线 2 次连续采集余数一致性 (3 + 2 = 5 -> +1 副产 & 余数归 0)
    const sPar = createPreparedV12GatherState('FIX03-B-Par', officialAction);
    sPar.skills[officialAction.skillId] = { xp: 0, level: officialAction.reqLevel };
    sPar.mastery[officialAction.id] = { xp: 0, level: 1 };
    assert.equal(startGatheringActivity(sPar, officialAction.id, TEST_NOW + 5_000).ok, true);
    let tickNow = TEST_NOW + 6_000;
    let g3 = 0;
    activeTestWallClock = installTestWallClock(tickNow);
    while (g3 < 3) {
      activeTestWallClock.setNow(tickNow);
      const ev = advanceGame(sPar, 0.5, { now: tickNow, rng: () => 0.99 });
      tickNow += 500;
      if (ev.gathered) g3 += 1;
    }
    assert.equal(sPar.volume12!.v12GatherResonanceProgress, 3);
    const effDur = Math.max(
      0.6,
      officialAction.durationSec /
        (getMasteryBonuses(1).speedMult * (1 + getGatheringSkillBonuses(officialAction.reqLevel).speedBonusPct))
    );
    const sec2 = Math.max(10, Math.floor(effDur * 2) + 1);
    assert.equal(Math.floor(sec2 / effDur), 2);
    const qtyBeforeOff2 = getItemCount(sPar, officialAction.outputItemId);
    const parOff = calculateAndApplyOfflineProgress(sPar, sec2, {
      now: tickNow + sec2 * 1000,
    });
    assert.ok(parOff !== null);
    assert.equal(sPar.volume12!.v12GatherResonanceProgress, 0);
    assert.ok(getItemCount(sPar, officialAction.outputItemId) >= qtyBeforeOff2 + 3);
  });

  it('FIX03-C: 持久化、6槽/WDCS1 恢复与 200 条记录淘汰后的单向防重放及序列号防溢出', () => {
    installMockLocalStorage();
    const state = createPreparedV12GatherState('FIX03-C', officialAction);
    assert.equal(startGatheringActivity(state, officialAction.id, TEST_NOW + 1_000).ok, true);

    // 1. 连续执行 210 个互不重叠的离线采集批次（超过 200 条淘汰上限）
    let t = TEST_NOW + 20_000;
    const firstBatchNow = t + 20_000;
    const firstBatchStart = t;
    const firstBatch = calculateAndApplyOfflineProgress(state, 20, {
      now: firstBatchNow,
      windowStartAt: firstBatchStart,
    });
    assert.ok(firstBatch !== null);
    assert.equal(state.volume12!.v12GatherResonanceNextSeq, 1);
    assert.equal(state.volume12!.v12GatherResonanceLastSettledSeq, 1);
    assert.equal(state.volume12!.v12GatherResonanceLastSettledAt, firstBatchNow);
    const firstBatchMarker = state.volume12!.v12GatherResonanceSettledIds!.find((id) =>
      id.startsWith('batch:')
    )!;
    assert.ok(firstBatchMarker);

    t = firstBatchNow + 10_000;
    for (let i = 2; i <= 210; i += 1) {
      const bStart = t;
      const bNow = t + 20_000;
      const rep = calculateAndApplyOfflineProgress(state, 20, {
        now: bNow,
        windowStartAt: bStart,
      });
      assert.ok(rep !== null, `Batch ${i} failed`);
      t = bNow + 5_000;
    }

    assert.equal(state.volume12!.v12GatherResonanceSettledIds!.length, MAX_V12_GATHER_SETTLED_IDS);
    assert.equal(state.volume12!.v12GatherResonanceSettledIds!.includes(firstBatchMarker), false);
    assert.equal(state.volume12!.v12GatherResonanceNextSeq, 210);
    assert.equal(state.volume12!.v12GatherResonanceLastSettledSeq, 210);
    assert.ok(state.volume12!.v12GatherResonanceLastSettledAt! > firstBatchNow);

    // 2. 即便 200 条列表已淘汰最早批次，且假定 offlineMeta.lastSettledAt 被清零重放旧区间，仍由单向水位线彻底阻止
    const qtyBeforeEvictedReplay = getItemCount(state, officialAction.outputItemId);
    const progBeforeEvictedReplay = state.volume12!.v12GatherResonanceProgress;
    const replayState = parseSaveJson(serializeGameStateToJson(state), t + 1_000)!;
    replayState.offlineMeta.lastSettledAt = 0; // 模拟外部仅恢复较早离线元水位线
    const oldBatchRetry = calculateAndApplyOfflineProgress(replayState, 20, {
      now: firstBatchNow,
      windowStartAt: firstBatchStart,
    });
    assert.ok(oldBatchRetry !== null);
    assert.equal(getItemCount(replayState, officialAction.outputItemId), qtyBeforeEvictedReplay);
    assert.equal(replayState.volume12!.v12GatherResonanceProgress, progBeforeEvictedReplay);

    // 3. 6 槽保存读取 + WDCS1 加密导出导入完整保存所有序列与水位线字段
    assert.equal(trySaveGameToSlot('slot_1', state, { now: t + 2_000 }).ok, true);
    const loaded = loadSaveSlot('slot_1', t + 3_000);
    assert.equal(loaded.ok, true);
    if (loaded.ok) {
      assert.equal(loaded.state.volume12!.v12GatherResonanceNextSeq, 210);
      assert.equal(loaded.state.volume12!.v12GatherResonanceLastSettledSeq, 210);
      assert.equal(
        loaded.state.volume12!.v12GatherResonanceLastSettledAt,
        state.volume12!.v12GatherResonanceLastSettledAt
      );
      assert.equal(loaded.state.volume12!.v12GatherResonanceProgress, progBeforeEvictedReplay);
    }
    const token = exportEncryptedSave(state, t + 4_000);
    const imported = importEncryptedSave(token, t + 5_000);
    assert.equal(imported.ok, true);
    if (imported.ok) {
      assert.equal(imported.state.volume12!.v12GatherResonanceNextSeq, 210);
      assert.equal(imported.state.volume12!.v12GatherResonanceLastSettledSeq, 210);
      assert.equal(
        imported.state.volume12!.v12GatherResonanceLastSettledAt,
        state.volume12!.v12GatherResonanceLastSettledAt
      );
    }

    // 4. 即使反序列化中将 nextSeq 降级或篡改到 MAX_SAFE_INTEGER 以上，仍不得回退或安全整数溢出
    const downgraded = JSON.parse(serializeGameStateToJson(state));
    downgraded.volume12.v12GatherResonanceNextSeq = 5;
    const parsedDowngraded = parseSaveJson(JSON.stringify(downgraded), t + 6_000)!;
    assert.equal(parsedDowngraded.volume12!.v12GatherResonanceNextSeq, 210);
    assert.equal(parsedDowngraded.volume12!.v12GatherResonanceLastSettledSeq, 210);

    assert.equal(sanitizeV12GatherResonanceNextSeq(Number.MAX_SAFE_INTEGER), Number.MAX_SAFE_INTEGER);
    assert.equal(sanitizeV12GatherResonanceNextSeq(Number.MAX_SAFE_INTEGER + 500), Number.MAX_SAFE_INTEGER);
    assert.equal(sanitizeV12GatherResonanceLastSettledSeq(Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER), Number.MAX_SAFE_INTEGER);
    assert.equal(sanitizeV12GatherResonanceLastSettledAt(9e15), 0);

    // 当序列号触及 MAX_SAFE_INTEGER 时 fail-closed 拒绝签发并原子回滚主副产，且永不回绕为 0
    const seqCapState = parseSaveJson(serializeGameStateToJson(state), t + 7_000)!;
    seqCapState.volume12!.v12GatherResonanceNextSeq = Number.MAX_SAFE_INTEGER;
    seqCapState.volume12!.v12GatherResonanceLastSettledSeq = Number.MAX_SAFE_INTEGER;
    reconcileV12AuthorityProgress(seqCapState, t + 7_000);
    assert.equal(seqCapState.volume12!.v12GatherResonanceNextSeq, Number.MAX_SAFE_INTEGER);
    const qtyAtSeqCap = getItemCount(seqCapState, officialAction.outputItemId);
    const capRes = calculateAndApplyOfflineProgress(seqCapState, 80, {
      now: t + 100_000,
      windowStartAt: t + 20_000,
    });
    assert.ok(capRes !== null);
    assert.equal(getItemCount(seqCapState, officialAction.outputItemId), qtyAtSeqCap);
    assert.equal(seqCapState.volume12!.v12GatherResonanceNextSeq, Number.MAX_SAFE_INTEGER);
  });

  it('FIX03-D: P2-01 库存原子性（溢出或非法入库时库存、图鉴 codex.items、余数计数器均零修改）', () => {
    const state = createPreparedV12GatherState('FIX03-D', officialAction);
    const cleanTestItemId = 'mat_v12_primordial_l1_fragment';
    const freshItemId = 'mat_v12_core_black_gold';
    const gearId = 'eq_v12_t3_ancestor_crown_armor';

    // 1. 正常入库成功并注册图鉴
    assert.equal(state.codex.items.includes(cleanTestItemId), false);
    const okAdd = addItemToInventory(state, cleanTestItemId, 10);
    assert.ok(okAdd !== null);
    assert.equal(getItemCount(state, cleanTestItemId), 10);
    assert.equal(state.codex.items.includes(cleanTestItemId), true);

    // 2. 堆叠数量精确抵达 Number.MAX_SAFE_INTEGER 上界成功
    state.inventory = [
      {
        uid: 'st_near_max',
        itemId: cleanTestItemId,
        quantity: Number.MAX_SAFE_INTEGER - 10,
        rarity: 'primordial',
        locked: false,
      },
    ];
    const okBound = addItemToInventory(state, cleanTestItemId, 10);
    assert.ok(okBound !== null);
    assert.equal(getItemCount(state, cleanTestItemId), Number.MAX_SAFE_INTEGER);

    // 3. 超出 MAX_SAFE_INTEGER 时返回 null，库存不变且全新未解锁物品不得被写入图鉴！
    assert.equal(state.codex.items.includes(freshItemId), false);
    state.inventory.push({
      uid: 'st_fresh_near_max',
      itemId: freshItemId,
      quantity: Number.MAX_SAFE_INTEGER - 3,
      rarity: 'primordial',
      locked: false,
    });
    const invBeforeOverflow = JSON.stringify(state.inventory);
    const codexBeforeOverflow = [...state.codex.items];
    assert.equal(addItemToInventory(state, freshItemId, 10), null);
    assert.equal(JSON.stringify(state.inventory), invBeforeOverflow);
    assert.deepEqual(state.codex.items, codexBeforeOverflow);
    assert.equal(state.codex.items.includes(freshItemId), false);

    // 4. 非法数量（0, -1, 1.5, NaN, Infinity）、不存在物品与超大批次非堆叠装备均不改图鉴与库存
    assert.equal(state.codex.items.includes(gearId), false);
    for (const badQty of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, 10_001]) {
      assert.equal(addItemToInventory(state, gearId, badQty), null);
    }
    assert.equal(addItemToInventory(state, 'nonexistent_item_id', 1), null);
    assert.equal(JSON.stringify(state.inventory), invBeforeOverflow);
    assert.deepEqual(state.codex.items, codexBeforeOverflow);

    // 5. 多物品/主副产采集原子回滚：主产物加 1 后触顶 MAX_SAFE_INTEGER，但触发 +1 副产会溢出时，整笔回滚！
    const atomicState = createPreparedV12GatherState('FIX03-D-Atomic', officialAction);
    assert.ok(ITEMS[officialAction.outputItemId]);
    atomicState.codex.items = atomicState.codex.items.filter(
      (id) => id !== officialAction.outputItemId
    );
    atomicState.volume12!.v12GatherResonanceProgress = 4;
    atomicState.inventory = [
      {
        uid: 'st_edge_one_below',
        itemId: officialAction.outputItemId,
        quantity: Number.MAX_SAFE_INTEGER - 1,
        rarity: 'primordial',
        locked: false,
      },
    ];
    atomicState.skills[officialAction.skillId] = { xp: 0, level: officialAction.reqLevel };
    atomicState.mastery[officialAction.id] = { xp: 0, level: 1 };
    assert.equal(startGatheringActivity(atomicState, officialAction.id, TEST_NOW + 10_000).ok, true);

    // 在线推进使主产物 +1 刚好到达 MAX_SAFE_INTEGER，但此时 progress=4+1=5 触发 +1 副产将溢出 -> 整笔回滚！
    let tStep = TEST_NOW + 11_000;
    let prevProgress = 0;
    activeTestWallClock = installTestWallClock(tStep);
    for (let i = 0; i < 40; i += 1) {
      activeTestWallClock.setNow(tStep);
      advanceGame(atomicState, 0.5, { now: tStep, rng: () => 0.0 });
      tStep += 500;
      prevProgress = atomicState.activity.type === 'gathering' ? atomicState.activity.progressSec : 0;
    }
    assert.equal(getItemCount(atomicState, officialAction.outputItemId), Number.MAX_SAFE_INTEGER - 1);
    assert.equal(atomicState.volume12!.v12GatherResonanceProgress, 4);
    assert.equal(atomicState.codex.items.includes(officialAction.outputItemId), false);
    assert.ok(prevProgress >= 0);
  });
});
