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
import {
  cloneVolume12State,
  enterVolume12,
  equipV12ResonanceInscription,
  issueV12GatherCompletionCredential,
  MAX_V12_OFFLINE_GATHER_COMPLETIONS,
  runWithV12OfflineSettlementContext,
  runWithV12OnlineGatherContext,
  settleV12GatherResonanceBonus,
  syncVolume12Progress,
} from './systems/volume12System';
import { testPrepareV12AuthorityEvidenceUpTo } from './testHelpers/v12TestHelpers';
import { GameState, GatheringAction, V12GatherCompletionCredential } from './types';

const TEST_NOW = 1_700_800_000_000;
const originalLocalStorageDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');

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

    // 2. 脱离在线/离线受信任执行上下文，无法签发凭证
    state.activity = {
      type: 'gathering',
      actionId: officialAction.id,
      skillId: officialAction.skillId,
      progressSec: 0,
    };
    assert.equal(
      issueV12GatherCompletionCredential(state, officialAction, {
        source: 'online',
        verifiedCompletions: 1,
        now: TEST_NOW + 1_100,
      }),
      null
    );
    assert.equal(
      issueV12GatherCompletionCredential(state, officialAction, {
        source: 'offline',
        verifiedCompletions: 5,
        offlineBatchId: 'outside_ctx_batch',
        now: TEST_NOW + 1_100,
      }),
      null
    );

    // 3. 在线受信任上下文中，online 凭证严格限定 verifiedCompletions === 1 且活动匹配
    const badOnlineMulti = runWithV12OnlineGatherContext(state, () =>
      issueV12GatherCompletionCredential(state, officialAction, {
        source: 'online',
        verifiedCompletions: 5,
        now: TEST_NOW + 1_200,
      })
    );
    assert.equal(badOnlineMulti, null);

    // 4. 构造字段完全逼真的伪造凭证对象，必须被 WeakMap 注册表拦截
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

    // 5. 签发真实凭证后，克隆篡改字段或跨档/跨版本/跨动作使用必须被拒绝
    const realCred = runWithV12OfflineSettlementContext(state, () =>
      issueV12GatherCompletionCredential(state, officialAction, {
        source: 'offline',
        verifiedCompletions: 5,
        offlineBatchId: 'real_batch_cross_check',
        now: TEST_NOW + 1_300,
      })
    );
    assert.ok(realCred !== null);

    const tamperedClone: V12GatherCompletionCredential = {
      ...realCred!,
      verifiedCompletions: 500,
    };
    assert.equal(
      settleV12GatherResonanceBonus(state, officialAction, tamperedClone, TEST_NOW + 1_300).triggered,
      false
    );

    // 跨存档 saveId 不匹配
    const otherSave = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 1_400)!;
    otherSave.saveId = 'FIX02-A-OTHER';
    assert.equal(
      settleV12GatherResonanceBonus(otherSave, officialAction, realCred, TEST_NOW + 1_400).triggered,
      false
    );

    // 跨版本号不匹配
    const otherVer = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 1_400)!;
    otherVer.version = state.version + 1;
    assert.equal(
      settleV12GatherResonanceBonus(otherVer, officialAction, realCred, TEST_NOW + 1_400).triggered,
      false
    );

    // 跨动作 / 篡改输出物品不匹配
    const otherV12Act = VOLUME12_GATHERING_ACTIONS[0];
    assert.notEqual(otherV12Act.id, officialAction.id);
    assert.equal(
      settleV12GatherResonanceBonus(state, otherV12Act, realCred, TEST_NOW + 1_400).triggered,
      false
    );
    assert.equal(
      settleV12GatherResonanceBonus(
        state,
        { ...officialAction, outputItemId: 'mat_v12_primordial_l2_sample' },
        realCred,
        TEST_NOW + 1_400
      ).triggered,
      false
    );

    // 原始凭证在未被消耗前仍可合法核销一次
    const validRes = settleV12GatherResonanceBonus(state, officialAction, realCred, TEST_NOW + 1_500);
    assert.equal(validRes.triggered, true);
    assert.equal(validRes.bonusCount, 1);
    assert.equal(getItemCount(state, officialAction.outputItemId), beforeQty + 1);

    // 6. 真实在线 advanceGame 5 次采集完整链路
    state.volume12!.v12GatherResonanceProgress = 0;
    const beforeOnlineQty = getItemCount(state, officialAction.outputItemId);
    assert.equal(startGatheringActivity(state, officialAction.id).ok, true);
    let t = TEST_NOW + 10_000;
    let gathered = 0;
    while (gathered < 5) {
      const ev = advanceGame(state, 0.5, { now: t, rng: () => 0.99 });
      t += 500;
      if (ev.gathered) gathered += 1;
    }
    assert.equal(state.volume12!.v12GatherResonanceProgress, 0);
    // 5 次主产出 + 1 次共鸣副产
    assert.ok(getItemCount(state, officialAction.outputItemId) >= beforeOnlineQty + 6);
  });

  it('FIX02-B: 严格数量边界与安全整数防溢出（拒绝 0/负/小数/NaN/Infinity/超上限/MAX_SAFE_INTEGER 溢出）', () => {
    const state = createPreparedV12GatherState('FIX02-B', officialAction);

    // 非法 completions 在签发期即被拦截
    const invalidCounts = [
      0,
      -1,
      -500,
      1.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      MAX_V12_OFFLINE_GATHER_COMPLETIONS + 1,
      500_000,
      Number.MAX_SAFE_INTEGER,
      Number.MAX_SAFE_INTEGER + 1,
      1e20,
    ];
    for (let i = 0; i < invalidCounts.length; i += 1) {
      const cred = runWithV12OfflineSettlementContext(state, () =>
        issueV12GatherCompletionCredential(state, officialAction, {
          source: 'offline',
          verifiedCompletions: invalidCounts[i],
          offlineBatchId: `bad_cnt_${i}`,
          now: TEST_NOW + 2_000 + i,
        })
      );
      assert.equal(cred, null);
    }

    // 合法上限 MAX_V12_OFFLINE_GATHER_COMPLETIONS 可签发；但若库存叠加将超出 MAX_SAFE_INTEGER，必须安全拒绝且不改进度
    state.volume12!.v12GatherResonanceProgress = 4;
    const capCred = runWithV12OfflineSettlementContext(state, () =>
      issueV12GatherCompletionCredential(state, officialAction, {
        source: 'offline',
        verifiedCompletions: MAX_V12_OFFLINE_GATHER_COMPLETIONS,
        offlineBatchId: 'overflow_guard_batch',
        now: TEST_NOW + 3_000,
      })
    );
    assert.ok(capCred !== null);

    // 直接置顶库存到 MAX_SAFE_INTEGER
    state.inventory = state.inventory.filter((x) => x.itemId !== officialAction.outputItemId);
    state.inventory.push({
      uid: 'st_max_safe',
      itemId: officialAction.outputItemId,
      quantity: Number.MAX_SAFE_INTEGER,
      rarity: 'primordial',
      locked: false,
    });
    const overflowRes = settleV12GatherResonanceBonus(
      state,
      officialAction,
      capCred,
      TEST_NOW + 3_000
    );
    assert.equal(overflowRes.triggered, false);
    assert.equal(overflowRes.bonusCount, 0);
    assert.equal(state.volume12!.v12GatherResonanceProgress, 4);
    assert.equal(getItemCount(state, officialAction.outputItemId), Number.MAX_SAFE_INTEGER);

    // addItemToInventory 本身也拒绝 NaN / Infinity / <=0 / 超出 MAX_SAFE_INTEGER
    assert.equal(addItemToInventory(state, officialAction.outputItemId, Number.NaN), null);
    assert.equal(addItemToInventory(state, officialAction.outputItemId, Number.POSITIVE_INFINITY), null);
    assert.equal(addItemToInventory(state, officialAction.outputItemId, 0), null);
    assert.equal(addItemToInventory(state, officialAction.outputItemId, 1), null);
    assert.equal(getItemCount(state, officialAction.outputItemId), Number.MAX_SAFE_INTEGER);
  });

  it('FIX02-C: 凭证幂等消费与跨存档/读档/导出导入/Mod开关防重放一致性', () => {
    installMockLocalStorage();
    const state = createPreparedV12GatherState('FIX02-C', officialAction);
    const startQty = getItemCount(state, officialAction.outputItemId);

    // 1. 同一凭证在内存中重复提交，第二次必须拒绝
    const cred = runWithV12OfflineSettlementContext(state, () =>
      issueV12GatherCompletionCredential(state, officialAction, {
        source: 'offline',
        verifiedCompletions: 7,
        offlineBatchId: 'idempotent_batch_1',
        now: TEST_NOW + 4_000,
      })
    );
    assert.ok(cred !== null);
    const r1 = settleV12GatherResonanceBonus(state, officialAction, cred, TEST_NOW + 4_000);
    assert.equal(r1.triggered, true);
    assert.equal(r1.bonusCount, 1);
    assert.equal(r1.nextProgress, 2);

    const r2 = settleV12GatherResonanceBonus(state, officialAction, cred, TEST_NOW + 4_100);
    assert.equal(r2.triggered, false);
    assert.equal(r2.bonusCount, 0);
    assert.equal(state.volume12!.v12GatherResonanceProgress, 2);
    assert.equal(getItemCount(state, officialAction.outputItemId), startQty + 1);

    // 2. 相同 offlineBatchId 在读档、6槽存取、WDCS1 导出导入、Mod OFF/ON 后均不可重复签发或重放
    assert.equal(trySaveGameToSlot('slot_1', state, { now: TEST_NOW + 4_200 }).ok, true);
    const loaded = loadSaveSlot('slot_1', TEST_NOW + 4_300);
    assert.equal(loaded.ok, true);
    if (loaded.ok) {
      assert.equal(loaded.state.volume12!.v12GatherResonanceProgress, 2);
      const replayBatch = runWithV12OfflineSettlementContext(loaded.state, () =>
        issueV12GatherCompletionCredential(loaded.state, officialAction, {
          source: 'offline',
          verifiedCompletions: 7,
          offlineBatchId: 'idempotent_batch_1',
          now: TEST_NOW + 4_400,
        })
      );
      assert.equal(replayBatch, null);
    }

    const exportedToken = exportEncryptedSave(state, TEST_NOW + 4_500);
    const imported = importEncryptedSave(exportedToken, TEST_NOW + 4_600);
    assert.equal(imported.ok, true);
    if (imported.ok) {
      assert.equal(imported.state.volume12!.v12GatherResonanceProgress, 2);
      assert.ok(
        imported.state.volume12!.v12GatherResonanceSettledIds?.includes('batch:idempotent_batch_1')
      );
    }

    // 3. Mod OFF -> ON 后防重放流水保留
    toggleModPack(state, 'perfect_zhetian', false, { bypassRealmLock: true, now: TEST_NOW + 4_800 });
    toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true, now: TEST_NOW + 4_900 });
    assert.equal(state.volume12!.v12GatherResonanceProgress, 2);
    assert.ok(state.volume12!.v12GatherResonanceSettledIds?.includes('batch:idempotent_batch_1'));

    // 4. 真实离线结算窗口防重放
    state.activity = {
      type: 'gathering',
      actionId: officialAction.id,
      skillId: officialAction.skillId,
      progressSec: 0,
    };
    const off1 = calculateAndApplyOfflineProgress(state, 60, {
      now: TEST_NOW + 70_000,
      windowStartAt: TEST_NOW + 10_000,
    });
    assert.ok(off1 !== null);
    const progAfterOff1 = state.volume12!.v12GatherResonanceProgress;
    const qtyAfterOff1 = getItemCount(state, officialAction.outputItemId);

    const off2 = calculateAndApplyOfflineProgress(state, 60, {
      now: TEST_NOW + 70_000,
      windowStartAt: TEST_NOW + 10_000,
    });
    assert.equal(off2, null);
    assert.equal(state.volume12!.v12GatherResonanceProgress, progAfterOff1);
    assert.equal(getItemCount(state, officialAction.outputItemId), qtyAfterOff1);

    // cloneVolume12State 完整保留防重放字段
    const cloned = cloneVolume12State(state.volume12, {
      completedNodes: state.exploration?.completedNodes,
      plotFlags: state.lore?.plotFlags,
      defeatedBosses: state.defeatedBosses,
    });
    assert.ok(
      cloned.v12GatherResonanceSettledIds?.includes('batch:idempotent_batch_1')
    );
  });

  it('FIX02-D: 入库失败原子性回滚（进度、凭证状态、已结算列表与背包完全回滚）', () => {
    const state = createPreparedV12GatherState('FIX02-D', officialAction);
    state.volume12!.v12GatherResonanceProgress = 3;
    const settledBefore = [...(state.volume12!.v12GatherResonanceSettledIds ?? [])];

    const cred = runWithV12OfflineSettlementContext(state, () =>
      issueV12GatherCompletionCredential(state, officialAction, {
        source: 'offline',
        verifiedCompletions: 2,
        offlineBatchId: 'atomic_rollback_batch',
        now: TEST_NOW + 5_000,
      })
    );
    assert.ok(cred !== null);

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
    const failRes = settleV12GatherResonanceBonus(state, officialAction, cred, TEST_NOW + 5_000);
    assert.equal(failRes.triggered, false);
    assert.equal(failRes.bonusCount, 0);
    assert.equal(failRes.prevProgress, 3);
    assert.equal(failRes.nextProgress, 3);
    assert.equal(state.volume12!.v12GatherResonanceProgress, 3);
    assert.deepEqual(state.volume12!.v12GatherResonanceSettledIds, settledBefore);
    assert.equal(cred!.consumed, false);

    // 清理阻塞后，原未消耗凭证可正常一次性完成结算
    state.inventory = [];
    const retryRes = settleV12GatherResonanceBonus(state, officialAction, cred, TEST_NOW + 5_100);
    assert.equal(retryRes.triggered, true);
    assert.equal(retryRes.bonusCount, 1);
    assert.equal(retryRes.nextProgress, 0);
    assert.equal(getItemCount(state, officialAction.outputItemId), 1);
    assert.ok(
      state.volume12!.v12GatherResonanceSettledIds?.includes('batch:atomic_rollback_batch')
    );
  });

  it('FIX02-E: 保留 FIX-01 全部权限校验（坏结局只读、低境界、未入卷、未解锁地图、非V12动作、未装印刻）', () => {
    const state = createPreparedV12GatherState('FIX02-E', officialAction);
    const validCred = runWithV12OfflineSettlementContext(state, () =>
      issueV12GatherCompletionCredential(state, officialAction, {
        source: 'offline',
        verifiedCompletions: 5,
        offlineBatchId: 'perm_checks_batch',
        now: TEST_NOW + 6_000,
      })
    );
    assert.ok(validCred !== null);

    // 坏结局只读存档
    const sBadEnd = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 6_100)!;
    sBadEnd.volume12!.endingReached = 'corruption_ending';
    assert.equal(
      settleV12GatherResonanceBonus(sBadEnd, officialAction, validCred, TEST_NOW + 6_100).triggered,
      false
    );

    // 未达 R29
    const sLowRealm = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 6_100)!;
    sLowRealm.realmIndex = 28;
    assert.equal(
      settleV12GatherResonanceBonus(sLowRealm, officialAction, validCred, TEST_NOW + 6_100).triggered,
      false
    );

    // 未进入十二卷
    const sNoEnter = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 6_100)!;
    sNoEnter.volume12!.enteredAt = null;
    assert.equal(
      settleV12GatherResonanceBonus(sNoEnter, officialAction, validCred, TEST_NOW + 6_100).triggered,
      false
    );

    // 地图未解锁
    const sNoMap = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 6_100)!;
    sNoMap.unlockedMaps = sNoMap.unlockedMaps.filter((m) => m !== officialAction.reqMapId);
    assert.equal(
      settleV12GatherResonanceBonus(sNoMap, officialAction, validCred, TEST_NOW + 6_100).triggered,
      false
    );

    // 未装备玄渊析矿印
    const sNoMiner = parseSaveJson(serializeGameStateToJson(state), TEST_NOW + 6_100)!;
    assert.equal(equipV12ResonanceInscription(sNoMiner, 'slot_explore', 'insc_exp_veil_step').ok, true);
    assert.equal(
      settleV12GatherResonanceBonus(sNoMiner, officialAction, validCred, TEST_NOW + 6_100).triggered,
      false
    );

    // 非 V12 采集动作
    const nonV12 = GATHERING_ACTIONS.find((a) => !a.modId)!;
    assert.equal(
      settleV12GatherResonanceBonus(state, nonV12, validCred, TEST_NOW + 6_100).triggered,
      false
    );
    assert.equal(getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), 0);
  });
});
