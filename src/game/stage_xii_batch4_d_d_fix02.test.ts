import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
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
import * as volume12System from './systems/volume12System';
import {
  cloneVolume12State,
  enterVolume12,
  equipV12ResonanceInscription,
  MAX_V12_OFFLINE_GATHER_COMPLETIONS,
  settleV12GatherResonanceBonus,
  syncVolume12Progress,
} from './systems/volume12System';
import {
  installTestWallClock,
  testPrepareV12AuthorityEvidenceUpTo,
  TestWallClockController,
} from './testHelpers/v12TestHelpers';
import { GameState, GatheringAction, V12GatherCompletionCredential } from './types';

const TEST_NOW = 1_700_800_000_000;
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

describe('Stage XII-BATCH4-D-D-FIX-02｜采集副产完成凭证与数量边界加固', () => {
  const officialAction = VOLUME12_GATHERING_ACTIONS[6]; // gather_v12_core_black_gold (xii_m18)

  it('FIX02-A: 仅真实在线/离线完成可签发不可伪造凭证；拒绝伪造对象、篡改字段、旧数值直传与跨档/跨动作重放', () => {
    installMockLocalStorage();
    const state = createPreparedV12GatherState('FIX02-A', officialAction);
    const beforeQty = getItemCount(state, officialAction.outputItemId);

    // 0. 公开铸造接口已在 FIX-03 移除
    assert.equal('issueV12GatherCompletionCredential' in volume12System, false);
    assert.equal('runWithV12OnlineGatherContext' in volume12System, false);

    // 1. 拒绝缺少凭证、null/undefined、旧版纯数字 bypass（含大数与普通整数）
    for (const badArg of [undefined, null, 1, 5, 500_000, 'v12gc_fake', {}]) {
      const res = settleV12GatherResonanceBonus(
        state,
        officialAction,
        badArg as unknown as V12GatherCompletionCredential,
        TEST_NOW + 1_000
      );
      assert.equal(res.triggered, false);
      assert.equal(res.bonusCount, 0);
      assert.equal(res.prevProgress, 0);
      assert.equal(res.nextProgress, 0);
    }
    assert.equal(getItemCount(state, officialAction.outputItemId), beforeQty);
    assert.equal(state.volume12!.v12GatherResonanceProgress, 0);

    // 2. 构造字段完全逼真的伪造凭证对象，必须被 WeakMap 注册表拦截
    const forgedCred: V12GatherCompletionCredential = {
      credentialId: 'v12gc_offline_FIX02-A_999_1700800001200',
      saveId: state.saveId,
      saveVersion: state.version,
      modId: 'perfect_zhetian',
      modEnabled: true,
      actionId: officialAction.id,
      actionModId: 'perfect_zhetian',
      mapId: officialAction.reqMapId!,
      outputItemId: officialAction.outputItemId,
      source: 'offline',
      offlineBatchId: 'forged_batch_1',
      verifiedCompletions: 5,
      issuedAt: TEST_NOW + 1_200,
      consumed: false,
    };
    assert.equal(
      settleV12GatherResonanceBonus(state, officialAction, forgedCred, TEST_NOW + 1_200).triggered,
      false
    );
    assert.equal(getItemCount(state, officialAction.outputItemId), beforeQty);

    // 3. 真实在线 advanceGame 5 次采集完整链路
    state.volume12!.v12GatherResonanceProgress = 0;
    const beforeOnlineQty = getItemCount(state, officialAction.outputItemId);
    assert.equal(startGatheringActivity(state, officialAction.id).ok, true);
    let t = TEST_NOW + 10_000;
    let gathered = 0;
    activeTestWallClock = installTestWallClock(t);
    while (gathered < 5) {
      activeTestWallClock.setNow(t);
      const ev = advanceGame(state, 0.5, { now: t, rng: () => 0.99 });
      t += 500;
      if (ev.gathered) gathered += 1;
    }
    assert.equal(state.volume12!.v12GatherResonanceProgress, 0);
    // 5 次主产出 + 1 次共鸣副产
    assert.ok(getItemCount(state, officialAction.outputItemId) >= beforeOnlineQty + 6);

    // 4. 真实离线结算同样按配置周期正确产生主产出与共鸣副产并记录不可重放批次
    const qtyBeforeOff = getItemCount(state, officialAction.outputItemId);
    const offRes = calculateAndApplyOfflineProgress(state, 600, {
      now: t + 600_000,
      windowStartAt: t,
    });
    assert.ok(offRes !== null);
    assert.ok(getItemCount(state, officialAction.outputItemId) > qtyBeforeOff);
    assert.ok((state.volume12!.v12GatherResonanceSettledIds?.length ?? 0) >= 2);
  });

  it('FIX02-B: 严格数量边界与安全整数防溢出（拒绝 0/负/小数/NaN/Infinity/超上限/MAX_SAFE_INTEGER 溢出）', () => {
    const state = createPreparedV12GatherState('FIX02-B', officialAction);
    assert.equal(startGatheringActivity(state, officialAction.id).ok, true);

    // 直接置顶库存到 MAX_SAFE_INTEGER 后，离线采集（含上限内周期）与直接入库均安全拒绝且不改进度
    state.volume12!.v12GatherResonanceProgress = 4;
    state.inventory = state.inventory.filter((x) => x.itemId !== officialAction.outputItemId);
    state.inventory.push({
      uid: 'st_max_safe',
      itemId: officialAction.outputItemId,
      quantity: Number.MAX_SAFE_INTEGER,
      rarity: 'primordial',
      locked: false,
    });
    calculateAndApplyOfflineProgress(state, MAX_V12_OFFLINE_GATHER_COMPLETIONS * 2, {
      now: TEST_NOW + 86_400_000,
      windowStartAt: TEST_NOW + 3_000,
    });
    assert.equal(state.volume12!.v12GatherResonanceProgress, 4);
    assert.equal(getItemCount(state, officialAction.outputItemId), Number.MAX_SAFE_INTEGER);

    // addItemToInventory 本身也拒绝 NaN / Infinity / <=0 / 小数 / 超出 MAX_SAFE_INTEGER
    assert.equal(addItemToInventory(state, officialAction.outputItemId, Number.NaN), null);
    assert.equal(addItemToInventory(state, officialAction.outputItemId, Number.POSITIVE_INFINITY), null);
    assert.equal(addItemToInventory(state, officialAction.outputItemId, 1.5), null);
    assert.equal(addItemToInventory(state, officialAction.outputItemId, 0), null);
    assert.equal(addItemToInventory(state, officialAction.outputItemId, -5), null);
    assert.equal(addItemToInventory(state, officialAction.outputItemId, 1), null);
    assert.equal(getItemCount(state, officialAction.outputItemId), Number.MAX_SAFE_INTEGER);
  });

  it('FIX02-C: 凭证幂等消费与跨存档/读档/导出导入/Mod开关防重放一致性', () => {
    installMockLocalStorage();
    const state = createPreparedV12GatherState('FIX02-C', officialAction);
    assert.equal(startGatheringActivity(state, officialAction.id).ok, true);

    // 1. 真实离线结算窗口推进与防重放
    const off1 = calculateAndApplyOfflineProgress(state, 600, {
      now: TEST_NOW + 610_000,
      windowStartAt: TEST_NOW + 10_000,
    });
    assert.ok(off1 !== null);
    const progAfterOff1 = state.volume12!.v12GatherResonanceProgress;
    const qtyAfterOff1 = getItemCount(state, officialAction.outputItemId);
    const settledAfterOff1 = [...(state.volume12!.v12GatherResonanceSettledIds ?? [])];
    assert.ok(settledAfterOff1.some((id) => id.startsWith('batch:v12_off_gather_')));

    const off2 = calculateAndApplyOfflineProgress(state, 600, {
      now: TEST_NOW + 610_000,
      windowStartAt: TEST_NOW + 10_000,
    });
    assert.equal(off2, null);
    assert.equal(state.volume12!.v12GatherResonanceProgress, progAfterOff1);
    assert.equal(getItemCount(state, officialAction.outputItemId), qtyAfterOff1);

    // 2. 6槽存取、WDCS1 导出导入、Mod OFF/ON 后均保留防重放流水与水位线且不可重放旧窗口
    assert.equal(trySaveGameToSlot('slot_1', state, { now: TEST_NOW + 611_000 }).ok, true);
    const loaded = loadSaveSlot('slot_1', TEST_NOW + 612_000);
    assert.equal(loaded.ok, true);
    if (loaded.ok) {
      assert.equal(loaded.state.volume12!.v12GatherResonanceProgress, progAfterOff1);
      assert.deepEqual(loaded.state.volume12!.v12GatherResonanceSettledIds, settledAfterOff1);
      const replayLoaded = calculateAndApplyOfflineProgress(loaded.state, 600, {
        now: TEST_NOW + 610_000,
        windowStartAt: TEST_NOW + 10_000,
      });
      assert.equal(replayLoaded, null);
    }

    const exportedToken = exportEncryptedSave(state, TEST_NOW + 613_000);
    const imported = importEncryptedSave(exportedToken, TEST_NOW + 614_000);
    assert.equal(imported.ok, true);
    if (imported.ok) {
      assert.equal(imported.state.volume12!.v12GatherResonanceProgress, progAfterOff1);
      assert.deepEqual(imported.state.volume12!.v12GatherResonanceSettledIds, settledAfterOff1);
    }

    toggleModPack(state, 'perfect_zhetian', false, { bypassRealmLock: true, now: TEST_NOW + 615_000 });
    toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true, now: TEST_NOW + 616_000 });
    assert.equal(state.volume12!.v12GatherResonanceProgress, progAfterOff1);
    assert.deepEqual(state.volume12!.v12GatherResonanceSettledIds, settledAfterOff1);

    // cloneVolume12State 完整保留防重放字段
    const cloned = cloneVolume12State(state.volume12, {
      completedNodes: state.exploration?.completedNodes,
      plotFlags: state.lore?.plotFlags,
      defeatedBosses: state.defeatedBosses,
    });
    assert.deepEqual(cloned.v12GatherResonanceSettledIds, settledAfterOff1);
  });

  it('FIX02-D: 入库失败原子性回滚（进度、凭证状态、已结算列表与背包完全回滚）', () => {
    const state = createPreparedV12GatherState('FIX02-D', officialAction);
    state.volume12!.v12GatherResonanceProgress = 3;
    const settledBefore = [...(state.volume12!.v12GatherResonanceSettledIds ?? [])];
    assert.equal(startGatheringActivity(state, officialAction.id).ok, true);

    // 制造入库失败条件（已有库存量达到 MAX_SAFE_INTEGER）
    state.inventory = [
      {
        uid: 'st_full',
        itemId: officialAction.outputItemId,
        quantity: Number.MAX_SAFE_INTEGER,
        rarity: 'primordial',
        locked: false,
      },
    ];
    calculateAndApplyOfflineProgress(state, 600, {
      now: TEST_NOW + 610_000,
      windowStartAt: TEST_NOW + 10_000,
    });
    assert.equal(state.volume12!.v12GatherResonanceProgress, 3);
    assert.deepEqual(state.volume12!.v12GatherResonanceSettledIds, settledBefore);
    assert.equal(getItemCount(state, officialAction.outputItemId), Number.MAX_SAFE_INTEGER);

    // 清理阻塞后，后续新窗口可正常一次性完成结算
    state.inventory = [];
    calculateAndApplyOfflineProgress(state, 600, {
      now: TEST_NOW + 1_220_000,
      windowStartAt: TEST_NOW + 620_000,
    });
    assert.ok(getItemCount(state, officialAction.outputItemId) > 0);
    assert.ok((state.volume12!.v12GatherResonanceSettledIds?.length ?? 0) > settledBefore.length);
  });

  it('FIX02-E: 保留 FIX-01 全部权限校验（坏结局只读、低境界、未入卷、未解锁地图、非V12动作、未装印刻）', () => {
    const state = createPreparedV12GatherState('FIX02-E', officialAction);

    // 坏结局只读存档
    const sBadEnd = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 6_100)!;
    sBadEnd.activity = { type: 'gathering', actionId: officialAction.id, skillId: officialAction.skillId, progressSec: 0 };
    sBadEnd.volume12!.endingReached = 'corruption_ending';
    calculateAndApplyOfflineProgress(sBadEnd, 600, { now: TEST_NOW + 610_000 });
    assert.equal(getItemCount(sBadEnd, officialAction.outputItemId), 0);

    // 未达 R29
    const sLowRealm = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 6_100)!;
    sLowRealm.activity = { type: 'gathering', actionId: officialAction.id, skillId: officialAction.skillId, progressSec: 0 };
    sLowRealm.realmIndex = 28;
    calculateAndApplyOfflineProgress(sLowRealm, 600, { now: TEST_NOW + 610_000 });
    assert.equal(getItemCount(sLowRealm, officialAction.outputItemId), 0);

    // 未进入十二卷
    const sNoEnter = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 6_100)!;
    sNoEnter.activity = { type: 'gathering', actionId: officialAction.id, skillId: officialAction.skillId, progressSec: 0 };
    sNoEnter.volume12!.enteredAt = null;
    calculateAndApplyOfflineProgress(sNoEnter, 600, { now: TEST_NOW + 610_000 });
    assert.equal(getItemCount(sNoEnter, officialAction.outputItemId), 0);

    // 地图未解锁
    const sNoMap = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 6_100)!;
    sNoMap.activity = { type: 'gathering', actionId: officialAction.id, skillId: officialAction.skillId, progressSec: 0 };
    sNoMap.unlockedMaps = sNoMap.unlockedMaps.filter((m) => m !== officialAction.reqMapId);
    calculateAndApplyOfflineProgress(sNoMap, 600, { now: TEST_NOW + 610_000 });
    assert.equal(getItemCount(sNoMap, officialAction.outputItemId), 0);

    // 未装备玄渊析矿印
    const sNoMiner = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 6_100)!;
    assert.equal(equipV12ResonanceInscription(sNoMiner, 'slot_explore', 'insc_exp_veil_step').ok, true);
    sNoMiner.activity = { type: 'gathering', actionId: officialAction.id, skillId: officialAction.skillId, progressSec: 0 };
    sNoMiner.volume12!.v12GatherResonanceProgress = 2;
    calculateAndApplyOfflineProgress(sNoMiner, 600, { now: TEST_NOW + 610_000 });
    assert.equal(sNoMiner.volume12!.v12GatherResonanceProgress, 2);

    // 非 V12 采集动作
    const nonV12 = GATHERING_ACTIONS.find((a) => !a.modId)!;
    if (nonV12.reqMapId && !state.unlockedMaps.includes(nonV12.reqMapId)) {
      state.unlockedMaps.push(nonV12.reqMapId);
    }
    state.currentMapId = nonV12.reqMapId ?? state.currentMapId;
    state.skills[nonV12.skillId] = { xp: 0, level: Math.max(100, nonV12.reqLevel) };
    state.volume12!.v12GatherResonanceProgress = 2;
    state.activity = { type: 'gathering', actionId: nonV12.id, skillId: nonV12.skillId, progressSec: 0 };
    calculateAndApplyOfflineProgress(state, 600, { now: TEST_NOW + 610_000 });
    assert.equal(state.volume12!.v12GatherResonanceProgress, 2);
    assert.equal(getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 0);
  });
});
