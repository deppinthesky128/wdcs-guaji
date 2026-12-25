import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Volume13State,
  V13UiViewModel,
  V13HostDomainAction,
  V13_SIX_TRUE_SELF_TRIALS,
  V13_A02_LEGACY_WHITELIST_10_IDS,
  V13_A02_LEGACY_ITEM_TIER_COSTS,
  V13_MAIN_RESONANCE_SLOT_IDS,
  V13_A02_MAIN_RESONANCE_SLOT_COSTS,
  V13_A02_TECHNIQUE_LEVEL_COSTS,
  V13_A02_SKILL_LEVEL_COSTS,
  V13_WORLD_EXCLUSIVE_TECHNIQUE_IDS,
  V13_A02_EQUIPMENT_COSTS,
  V13_A02_ZERO_COST,
  V13_ALL9_RESOURCE_ORDER,
  V13_TECHNIQUE_MAP,
  V13_SKILL_MAP,
  getV13TechniqueLevel,
  getV13SkillLevel,
  getV13TechniqueEffectScale,
  getV13SkillEffectScale,
  resolveV13FormalBatchCost,
  isOriginReconstructionReserveActive,
} from '../../../game/volume13';
import { V13All9CostBadge, V13_RESOURCE_LABELS } from '../shared/V13All9CostBadge';

interface Props {
  readonly state: Volume13State;
  readonly vm: V13UiViewModel;
  readonly hostCopper?: number;
  readonly readOnlyPreview?: boolean;
  readonly onDispatchAction: (action: V13HostDomainAction) => void;
}

const LEGACY_TIERS = ['H1', 'H2', 'H3', 'H4'] as const;

export const V13TrueSelfHallPage: React.FC<Props> = ({
  state,
  vm,
  hostCopper = 0,
  readOnlyPreview,
  onDispatchAction,
}) => {
  const [selectedLegacyId, setSelectedLegacyId] = useState<string>(V13_A02_LEGACY_WHITELIST_10_IDS[0]);
  const [selectedTechId, setSelectedTechId] = useState<string>('TECH-01');
  const [selectedSkillId, setSelectedSkillId] = useState<string>('SK-01');
  const [techBatchTarget, setTechBatchTarget] = useState<number>(5);
  const [skillBatchTarget, setSkillBatchTarget] = useState<number>(10);
  const [confirmTechBatchOpen, setConfirmTechBatchOpen] = useState<boolean>(false);
  const [confirmSkillBatchOpen, setConfirmSkillBatchOpen] = useState<boolean>(false);
  const lastTechBatchSubmitKeyRef = useRef<string | null>(null);
  const lastSkillBatchSubmitKeyRef = useRef<string | null>(null);

  const curLegacyTier = state.ringPolicyAndLegacyAscension.ascensionTiers?.[selectedLegacyId];
  const nextLegacyTierIdx = curLegacyTier ? LEGACY_TIERS.indexOf(curLegacyTier) + 1 : 0;
  const nextLegacyTier = nextLegacyTierIdx < LEGACY_TIERS.length ? LEGACY_TIERS[nextLegacyTierIdx] : null;
  const nextLegacyCost = nextLegacyTier ? V13_A02_LEGACY_ITEM_TIER_COSTS[nextLegacyTier] : null;

  const unlockedSlots = state.ringPolicyAndLegacyAscension.unlockedMainResonanceSlotIds ?? [];
  const slotAssignments = state.ringPolicyAndLegacyAscension.mainResonanceSlotAssignments ?? {};

  const techLv = getV13TechniqueLevel(state, selectedTechId);
  const techSpec = V13_TECHNIQUE_MAP[selectedTechId];
  const techNextCost = techLv < 5 ? V13_A02_TECHNIQUE_LEVEL_COSTS[selectedTechId]?.[techLv + 1] : null;
  const isWorldExclusiveTech = V13_WORLD_EXCLUSIVE_TECHNIQUE_IDS.includes(selectedTechId);
  const techBatchMinTarget = techLv + 2;
  const techBatchOptions = useMemo(() => {
    const opts: number[] = [];
    for (let lv = techLv + 2; lv <= 5; lv++) opts.push(lv);
    return opts;
  }, [techLv]);
  const effectiveTechBatchTarget =
    techBatchOptions.length > 0
      ? techBatchOptions.includes(techBatchTarget)
        ? techBatchTarget
        : techBatchOptions[techBatchOptions.length - 1]
      : null;
  const techBatchCostRes = useMemo(() => {
    if (effectiveTechBatchTarget === null) return null;
    const ids: string[] = [];
    for (let lv = techLv + 1; lv <= effectiveTechBatchTarget; lv++) {
      ids.push(`TECHNIQUE:${selectedTechId}:L${lv}`);
    }
    return resolveV13FormalBatchCost(ids);
  }, [selectedTechId, techLv, effectiveTechBatchTarget]);
  const techBatchCost = techBatchCostRes?.ok ? techBatchCostRes.totalCost : null;

  const skillLv = getV13SkillLevel(state, selectedSkillId);
  const skillSpec = V13_SKILL_MAP[selectedSkillId];
  const skillNextCost = skillLv < 10 ? V13_A02_SKILL_LEVEL_COSTS[selectedSkillId]?.[skillLv + 1] : null;
  const skillBatchMinTarget = skillLv + 2;
  const skillBatchOptions = useMemo(() => {
    const opts: number[] = [];
    for (let lv = skillLv + 2; lv <= 10; lv++) opts.push(lv);
    return opts;
  }, [skillLv]);
  const effectiveSkillBatchTarget =
    skillBatchOptions.length > 0
      ? skillBatchOptions.includes(skillBatchTarget)
        ? skillBatchTarget
        : skillBatchOptions[skillBatchOptions.length - 1]
      : null;
  const skillBatchCostRes = useMemo(() => {
    if (effectiveSkillBatchTarget === null) return null;
    const ids: string[] = [];
    for (let lv = skillLv + 1; lv <= effectiveSkillBatchTarget; lv++) {
      ids.push(`SKILL:${selectedSkillId}:L${lv}`);
    }
    return resolveV13FormalBatchCost(ids);
  }, [selectedSkillId, skillLv, effectiveSkillBatchTarget]);
  const skillBatchCost = skillBatchCostRes?.ok ? skillBatchCostRes.totalCost : null;

  useEffect(() => {
    if (techBatchOptions.length > 0 && !techBatchOptions.includes(techBatchTarget)) {
      setTechBatchTarget(techBatchOptions[techBatchOptions.length - 1]);
    }
    setConfirmTechBatchOpen(false);
    lastTechBatchSubmitKeyRef.current = null;
  }, [selectedTechId, techLv, state.stateRevision]);

  useEffect(() => {
    if (skillBatchOptions.length > 0 && !skillBatchOptions.includes(skillBatchTarget)) {
      setSkillBatchTarget(skillBatchOptions[skillBatchOptions.length - 1]);
    }
    setConfirmSkillBatchOpen(false);
    lastSkillBatchSubmitKeyRef.current = null;
  }, [selectedSkillId, skillLv, state.stateRevision]);

  const reserveActive = isOriginReconstructionReserveActive(state);
  const formatScalePct = (scale: number): string => `${Math.round(scale * 100)}%`;
  const summarizeBalanceAndDeficit = (cost: typeof techBatchCost) => {
    if (!cost) return { canAfford: false, reserveBlocked: false, deficits: [] as string[], balances: [] as string[] };
    const deficits: string[] = [];
    const balances: string[] = [];
    for (const k of V13_ALL9_RESOURCE_ORDER) {
      const need = cost[k] ?? 0;
      if (need <= 0) continue;
      const have = k === 'copper' ? hostCopper : state.currencies[k];
      balances.push(`${V13_RESOURCE_LABELS[k]} ${have}`);
      if (have < need) {
        deficits.push(`${V13_RESOURCE_LABELS[k]}缺${need - have}`);
      }
    }
    const reserveBlocked =
      reserveActive &&
      ((cost.world_heart > 0 && state.currencies.world_heart - cost.world_heart < 4) ||
        (cost.transcend_mark > 0 && state.currencies.transcend_mark - cost.transcend_mark < 8));
    return {
      canAfford: deficits.length === 0 && !reserveBlocked,
      reserveBlocked,
      deficits,
      balances,
    };
  };
  const techBatchCheck = summarizeBalanceAndDeficit(techBatchCost);
  const skillBatchCheck = summarizeBalanceAndDeficit(skillBatchCost);

  return (
  <div className="v13-grid" data-testid="v13-page-true-self-hall">
    <div className="v13-card">
      <h3>真我试炼与十三长生碑</h3>
      <div style={{ fontSize: '0.86rem', lineHeight: 1.7 }}>
        <div>已通关真我试炼：{state.trueSelfAndSteles.clearedTrialIds.length}</div>
        <div>已点亮长生碑：{Object.values(state.trueSelfAndSteles.steleLevels ?? {}).filter((v) => v > 0).length} / 13</div>
        {readOnlyPreview && <div style={{ opacity: 0.78 }}>（只读预览：真我试炼与长生碑点亮需 Q6 权限）</div>}
      </div>
      <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        <button
          type="button"
          className="v13-btn"
          data-testid="v13-btn-true-self-trial"
          onClick={() =>
            onDispatchAction({
              type: 'CHALLENGE_TRUE_SELF_TRIAL',
              trialId: V13_SIX_TRUE_SELF_TRIALS[0].trialId,
              difficulty: '问道',
              profile: {
                realmStage: state.realmStage,
                baseLegacyDps: 100_000,
                maxHp: 1_000_000,
                def: 50_000,
                primaryDaoId: 'DAO_TIME',
                secondaryDaoIds: ['DAO_LIFE', 'DAO_SPACE'],
                daoLevels: {},
                equippedFusionIds: [],
                fusionResearchTiers: {},
                authorityLevels: {},
                autoAuthorityStrategyId: 'SMART_BALANCED',
                activeDomainId: null,
              },
              txId: `tx_ui_ts_${Date.now()}`,
              timestamp: Date.now(),
            })
          }
        >
          挑战真我试炼 TS-01
        </button>
        <button
          type="button"
          className="v13-btn"
          data-testid="v13-btn-upgrade-stele"
          onClick={() =>
            onDispatchAction({
              type: 'UPGRADE_LEGACY_STELE',
              steleId: 'STELE-01',
              evidenceInput: {
                trustedCompletedVolumes: [],
                verifiableAchievementIds: state.trueSelfAndSteles.clearedTrialIds,
              },
              txId: `tx_ui_stele_${Date.now()}`,
              timestamp: Date.now(),
            })
          }
        >
          点亮长生碑 STELE-01
        </button>
      </div>
    </div>

    <div className="v13-card" data-testid="v13-legacy-option4a-panel">
      <h3>历史装备升华（Option 4A · 统一基础升华 + 5主共鸣印记槽位）</h3>
      <div style={{ fontSize: '0.84rem', lineHeight: 1.7 }}>
        <div>已升华件数：{state.ringPolicyAndLegacyAscension.ascendedLegacyIds.length} / 10</div>
        <div>已解锁主共鸣槽位：{unlockedSlots.length} / 5 · 当前生效：{vm.equipmentBridge.activeLegacyAscensionCount} / {vm.equipmentBridge.maxActiveLegacyAscensions}</div>
        <div style={{ marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          <label htmlFor="v13-legacy-select">白名单历史装备：</label>
          <select
            id="v13-legacy-select"
            data-testid="v13-select-legacy-item"
            value={selectedLegacyId}
            onChange={(e) => setSelectedLegacyId(e.target.value)}
            style={{ fontSize: '0.8rem', padding: '2px 6px' }}
          >
            {V13_A02_LEGACY_WHITELIST_10_IDS.map((id) => (
              <option key={id} value={id}>
                {id} ({state.ringPolicyAndLegacyAscension.ascensionTiers?.[id] ?? 'H0'})
              </option>
            ))}
          </select>
        </div>
        {nextLegacyTier && nextLegacyCost ? (
          <div style={{ marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <span>升华至 {nextLegacyTier} 消耗：</span>
            <V13All9CostBadge cost={nextLegacyCost} state={state} hostCopper={hostCopper} testId="v13-legacy-next-cost" />
          </div>
        ) : (
          <div style={{ marginTop: 6, opacity: 0.8 }}>已达最高升华阶位 H4</div>
        )}
      </div>
      <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        <button
          type="button"
          className="v13-btn"
          data-testid="v13-btn-ascend-legacy"
          onClick={() =>
            onDispatchAction({
              type: 'ASCEND_OR_EQUIP_LEGACY_EQUIPMENT',
              mode: 'ascend',
              itemId: selectedLegacyId,
              txId: `tx_ui_leg_${Date.now()}`,
              timestamp: Date.now(),
            })
          }
        >
          升华历史装备 ({nextLegacyTier ?? 'MAX'})
        </button>
      </div>
      <div style={{ marginTop: 10, fontSize: '0.82rem' }} data-testid="v13-resonance-slots-panel">
        <div style={{ marginBottom: 4 }}>主共鸣印记槽位（每槽永久解锁，装备替换免费·零成本）：</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {V13_MAIN_RESONANCE_SLOT_IDS.map((slotId) => {
            const isUnlocked = unlockedSlots.includes(slotId);
            const assigned = slotAssignments[slotId] ?? null;
            return (
              <div key={slotId} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                {!isUnlocked ? (
                  <button
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-unlock-${slotId}`}
                    onClick={() =>
                      onDispatchAction({
                        type: 'UNLOCK_MAIN_RESONANCE_SLOT',
                        slotId,
                        txId: `tx_ui_slot_${slotId}_${Date.now()}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    解锁 {slotId}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-assign-${slotId}`}
                    onClick={() =>
                      onDispatchAction({
                        type: 'ASSIGN_MAIN_RESONANCE_SLOT',
                        slotId,
                        itemId: assigned === selectedLegacyId ? null : selectedLegacyId,
                      })
                    }
                  >
                    {slotId}: {assigned ? `已载入(${assigned.slice(0, 12)}) · 免费替换` : `免费载入所选装备`}
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <div style={{ marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          <span>单槽位解锁成本：</span>
          <V13All9CostBadge
            cost={V13_A02_MAIN_RESONANCE_SLOT_COSTS.RES_SLOT_1}
            state={state}
            hostCopper={hostCopper}
            testId="v13-resonance-slot-cost"
          />
          <span>槽位替换：</span>
          <V13All9CostBadge
            cost={V13_A02_ZERO_COST}
            state={state}
            hostCopper={hostCopper}
            freeLabel="免费替换（零成本）"
            testId="v13-resonance-swap-free"
          />
        </div>
      </div>
    </div>

    <div className="v13-card" style={{ gridColumn: '1 / -1' }} data-testid="v13-tech-skill-growth-panel">
      <h3>功法 5 级逐级修习（36 门）与技能 10 级逐级升级（27 门）</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12, fontSize: '0.84rem' }}>
        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', marginBottom: 6 }}>
            <label htmlFor="v13-tech-select">选择功法：</label>
            <select
              id="v13-tech-select"
              data-testid="v13-select-technique"
              value={selectedTechId}
              onChange={(e) => setSelectedTechId(e.target.value)}
              style={{ fontSize: '0.8rem', padding: '2px 6px' }}
            >
              {Object.keys(V13_A02_TECHNIQUE_LEVEL_COSTS).map((tid) => (
                <option key={tid} value={tid}>
                  {tid} (L{getV13TechniqueLevel(state, tid)}/5){V13_WORLD_EXCLUSIVE_TECHNIQUE_IDS.includes(tid) ? ' [世界专属·解锁免费/修炼付费]' : ''}
                </option>
              ))}
            </select>
          </div>
          <div>当前等级：L{techLv} / 5 {isWorldExclusiveTech ? '· 世界专属功法（解锁/装备/切换免费，L1–L5修炼按正式表付费）' : ''}</div>
          {techNextCost ? (
            <div style={{ marginTop: 4, display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
              <span>升至 L{techLv + 1}：</span>
              <V13All9CostBadge
                cost={techNextCost}
                state={state}
                hostCopper={hostCopper}
                freeLabel="免费（正式零成本）"
                testId="v13-tech-next-cost"
              />
            </div>
          ) : (
            <div style={{ marginTop: 4, opacity: 0.8 }}>已满级 L5</div>
          )}
          <button
            type="button"
            className="v13-btn"
            style={{ marginTop: 8 }}
            data-testid="v13-btn-upgrade-technique"
            disabled={techLv >= 5 || Boolean(readOnlyPreview)}
            onClick={() =>
              onDispatchAction({
                type: 'UPGRADE_V13_TECHNIQUE_LEVEL',
                techniqueId: selectedTechId,
                txId: `tx_ui_tech_${selectedTechId}_${Date.now()}`,
                timestamp: Date.now(),
              })
            }
          >
            升级功法 ({selectedTechId} L{techLv}→L{Math.min(5, techLv + 1)})
          </button>

          <div
            data-testid="v13-tech-batch-section"
            style={{
              marginTop: 10,
              padding: 8,
              borderRadius: 6,
              border: '1px solid rgba(226, 200, 150, 0.28)',
              background: 'rgba(226, 200, 150, 0.05)',
            }}
          >
            <div style={{ fontWeight: 600, marginBottom: 4 }}>
              功法批量修炼：{techSpec?.name ?? selectedTechId} ({selectedTechId})
            </div>
            {techLv >= 5 ? (
              <div style={{ opacity: 0.8 }}>已满级 L5（战斗效果 {formatScalePct(getV13TechniqueEffectScale(5))}）</div>
            ) : techLv === 4 ? (
              <div data-testid="v13-tech-batch-single-hint" style={{ opacity: 0.85 }}>
                当前 L4（效果 {formatScalePct(getV13TechniqueEffectScale(4))}），仅余 1 级，请使用上方单级升级入口升至 L5。
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', marginBottom: 4 }}>
                  <label htmlFor="v13-tech-batch-select">目标等级：</label>
                  <select
                    id="v13-tech-batch-select"
                    data-testid="v13-select-technique-batch-target"
                    value={effectiveTechBatchTarget ?? techBatchMinTarget}
                    onChange={(e) => {
                      setTechBatchTarget(Number(e.target.value));
                      setConfirmTechBatchOpen(false);
                    }}
                    style={{ fontSize: '0.8rem', padding: '2px 6px' }}
                  >
                    {techBatchOptions.map((lv) => (
                      <option key={lv} value={lv}>
                        L{lv}（效果 {formatScalePct(getV13TechniqueEffectScale(lv))}）
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="v13-btn"
                    data-testid="v13-tech-batch-max-btn"
                    style={{ padding: '2px 8px', fontSize: '0.76rem' }}
                    onClick={() => {
                      setTechBatchTarget(5);
                      setConfirmTechBatchOpen(false);
                    }}
                  >
                    直达 L5
                  </button>
                </div>
                <div style={{ fontSize: '0.78rem', opacity: 0.9, marginBottom: 4 }}>
                  等级变化：L{techLv} → L{effectiveTechBatchTarget} · 战斗效果：
                  {formatScalePct(getV13TechniqueEffectScale(techLv))} →{' '}
                  {formatScalePct(getV13TechniqueEffectScale(effectiveTechBatchTarget ?? techLv))}
                </div>
                {techBatchCost && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', marginBottom: 4 }}>
                    <span>累计9资源：</span>
                    <V13All9CostBadge
                      cost={techBatchCost}
                      state={state}
                      hostCopper={hostCopper}
                      freeLabel="免费（正式零成本）"
                      testId="v13-tech-batch-cost"
                    />
                  </div>
                )}
                {techBatchCheck.balances.length > 0 && (
                  <div style={{ fontSize: '0.75rem', opacity: 0.85, marginBottom: 4 }}>
                    当前余额：{techBatchCheck.balances.join(' · ')}
                    {techBatchCheck.deficits.length > 0 ? ` ｜ 不足：${techBatchCheck.deficits.join('、')}` : ''}
                  </div>
                )}
                <div style={{ fontSize: '0.74rem', opacity: 0.8, marginBottom: 6 }}>
                  {readOnlyPreview
                    ? '权限提示：当前为只读预览态，禁止提交正式批量修炼。'
                    : isWorldExclusiveTech
                      ? '权限提示：世界专属功法解锁/装备/切换免费，L1–L5批量修炼按正式表全额扣费。'
                      : '权限提示：按 AUTHORITY-02 正式逐级累计扣费（与单级逐次升级零差额）。'}
                  {reserveActive ? ' · D124留存保护生效中。' : ''}
                </div>
                <button
                  type="button"
                  className="v13-btn"
                  data-testid="v13-btn-upgrade-technique-batch"
                  disabled={Boolean(readOnlyPreview) || effectiveTechBatchTarget === null}
                  onClick={() => setConfirmTechBatchOpen(true)}
                >
                  批量修炼功法 ({selectedTechId} L{techLv}→L{effectiveTechBatchTarget})
                </button>
                {confirmTechBatchOpen && effectiveTechBatchTarget !== null && (
                  <div
                    data-testid="v13-tech-batch-confirm-panel"
                    style={{
                      marginTop: 6,
                      padding: 8,
                      borderRadius: 6,
                      border: '1px solid rgba(240, 190, 90, 0.55)',
                      background: 'rgba(240, 190, 90, 0.1)',
                      fontSize: '0.78rem',
                    }}
                  >
                    <div style={{ fontWeight: 600, marginBottom: 4 }}>
                      确认批量修炼：{techSpec?.name ?? selectedTechId} ({selectedTechId}) L{techLv}→L
                      {effectiveTechBatchTarget}
                    </div>
                    <div style={{ marginBottom: 4 }}>
                      战斗效果：{formatScalePct(getV13TechniqueEffectScale(techLv))} →{' '}
                      {formatScalePct(getV13TechniqueEffectScale(effectiveTechBatchTarget))}
                      {techBatchCheck.reserveBlocked ? ' · 触发 D124 留存底线拦截' : ''}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      <button
                        type="button"
                        className="v13-btn"
                        data-testid="v13-confirm-technique-batch"
                        disabled={Boolean(readOnlyPreview)}
                        onClick={() => {
                          const submitKey = `${selectedTechId}:${techLv}:${effectiveTechBatchTarget}:${state.stateRevision}`;
                          if (lastTechBatchSubmitKeyRef.current === submitKey) return;
                          lastTechBatchSubmitKeyRef.current = submitKey;
                          setConfirmTechBatchOpen(false);
                          onDispatchAction({
                            type: 'UPGRADE_V13_TECHNIQUE_BATCH',
                            techniqueId: selectedTechId,
                            targetLevel: effectiveTechBatchTarget,
                            expectedStateRevision: state.stateRevision,
                            txId: `tx_ui_tech_batch_${selectedTechId}_L${techLv}_L${effectiveTechBatchTarget}_${Date.now()}`,
                            timestamp: Date.now(),
                          });
                        }}
                      >
                        确认批量修炼 (L{techLv}→L{effectiveTechBatchTarget})
                      </button>
                      <button
                        type="button"
                        className="v13-btn"
                        onClick={() => setConfirmTechBatchOpen(false)}
                      >
                        取消
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', marginBottom: 6 }}>
            <label htmlFor="v13-skill-select">选择技能：</label>
            <select
              id="v13-skill-select"
              data-testid="v13-select-skill"
              value={selectedSkillId}
              onChange={(e) => setSelectedSkillId(e.target.value)}
              style={{ fontSize: '0.8rem', padding: '2px 6px' }}
            >
              {Object.keys(V13_A02_SKILL_LEVEL_COSTS).map((sid) => (
                <option key={sid} value={sid}>
                  {sid} (L{getV13SkillLevel(state, sid)}/10)
                </option>
              ))}
            </select>
          </div>
          <div>当前等级：L{skillLv} / 10</div>
          {skillNextCost ? (
            <div style={{ marginTop: 4, display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
              <span>升至 L{skillLv + 1}：</span>
              <V13All9CostBadge cost={skillNextCost} state={state} hostCopper={hostCopper} testId="v13-skill-next-cost" />
            </div>
          ) : (
            <div style={{ marginTop: 4, opacity: 0.8 }}>已满级 L10</div>
          )}
          <button
            type="button"
            className="v13-btn"
            style={{ marginTop: 8 }}
            data-testid="v13-btn-upgrade-skill"
            disabled={skillLv >= 10 || Boolean(readOnlyPreview)}
            onClick={() =>
              onDispatchAction({
                type: 'UPGRADE_V13_SKILL_LEVEL',
                skillId: selectedSkillId,
                txId: `tx_ui_skill_${selectedSkillId}_${Date.now()}`,
                timestamp: Date.now(),
              })
            }
          >
            升级技能 ({selectedSkillId} L{skillLv}→L{Math.min(10, skillLv + 1)})
          </button>

          <div
            data-testid="v13-skill-batch-section"
            style={{
              marginTop: 10,
              padding: 8,
              borderRadius: 6,
              border: '1px solid rgba(226, 200, 150, 0.28)',
              background: 'rgba(226, 200, 150, 0.05)',
            }}
          >
            <div style={{ fontWeight: 600, marginBottom: 4 }}>
              技能批量参悟：{skillSpec?.name ?? selectedSkillId} ({selectedSkillId})
            </div>
            {skillLv >= 10 ? (
              <div style={{ opacity: 0.8 }}>已满级 L10（战斗效果 {formatScalePct(getV13SkillEffectScale(10))}）</div>
            ) : skillLv === 9 ? (
              <div data-testid="v13-skill-batch-single-hint" style={{ opacity: 0.85 }}>
                当前 L9（效果 {formatScalePct(getV13SkillEffectScale(9))}），仅余 1 级，请使用上方单级升级入口升至 L10。
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', marginBottom: 4 }}>
                  <label htmlFor="v13-skill-batch-select">目标等级：</label>
                  <select
                    id="v13-skill-batch-select"
                    data-testid="v13-select-skill-batch-target"
                    value={effectiveSkillBatchTarget ?? skillBatchMinTarget}
                    onChange={(e) => {
                      setSkillBatchTarget(Number(e.target.value));
                      setConfirmSkillBatchOpen(false);
                    }}
                    style={{ fontSize: '0.8rem', padding: '2px 6px' }}
                  >
                    {skillBatchOptions.map((lv) => (
                      <option key={lv} value={lv}>
                        L{lv}（效果 {formatScalePct(getV13SkillEffectScale(lv))}）
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="v13-btn"
                    data-testid="v13-skill-batch-max-btn"
                    style={{ padding: '2px 8px', fontSize: '0.76rem' }}
                    onClick={() => {
                      setSkillBatchTarget(10);
                      setConfirmSkillBatchOpen(false);
                    }}
                  >
                    直达 L10
                  </button>
                </div>
                <div style={{ fontSize: '0.78rem', opacity: 0.9, marginBottom: 4 }}>
                  等级变化：L{skillLv} → L{effectiveSkillBatchTarget} · 战斗效果：
                  {formatScalePct(getV13SkillEffectScale(skillLv))} →{' '}
                  {formatScalePct(getV13SkillEffectScale(effectiveSkillBatchTarget ?? skillLv))}
                </div>
                {skillBatchCost && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', marginBottom: 4 }}>
                    <span>累计9资源：</span>
                    <V13All9CostBadge
                      cost={skillBatchCost}
                      state={state}
                      hostCopper={hostCopper}
                      freeLabel="免费（正式零成本）"
                      testId="v13-skill-batch-cost"
                    />
                  </div>
                )}
                {skillBatchCheck.balances.length > 0 && (
                  <div style={{ fontSize: '0.75rem', opacity: 0.85, marginBottom: 4 }}>
                    当前余额：{skillBatchCheck.balances.join(' · ')}
                    {skillBatchCheck.deficits.length > 0 ? ` ｜ 不足：${skillBatchCheck.deficits.join('、')}` : ''}
                  </div>
                )}
                <div style={{ fontSize: '0.74rem', opacity: 0.8, marginBottom: 6 }}>
                  {readOnlyPreview
                    ? '权限提示：当前为只读预览态，禁止提交正式批量参悟。'
                    : '权限提示：按 AUTHORITY-02 正式逐级累计扣费（与单级逐次升级零差额）。'}
                  {reserveActive ? ' · D124留存保护生效中。' : ''}
                </div>
                <button
                  type="button"
                  className="v13-btn"
                  data-testid="v13-btn-upgrade-skill-batch"
                  disabled={Boolean(readOnlyPreview) || effectiveSkillBatchTarget === null}
                  onClick={() => setConfirmSkillBatchOpen(true)}
                >
                  批量参悟技能 ({selectedSkillId} L{skillLv}→L{effectiveSkillBatchTarget})
                </button>
                {confirmSkillBatchOpen && effectiveSkillBatchTarget !== null && (
                  <div
                    data-testid="v13-skill-batch-confirm-panel"
                    style={{
                      marginTop: 6,
                      padding: 8,
                      borderRadius: 6,
                      border: '1px solid rgba(240, 190, 90, 0.55)',
                      background: 'rgba(240, 190, 90, 0.1)',
                      fontSize: '0.78rem',
                    }}
                  >
                    <div style={{ fontWeight: 600, marginBottom: 4 }}>
                      确认批量参悟：{skillSpec?.name ?? selectedSkillId} ({selectedSkillId}) L{skillLv}→L
                      {effectiveSkillBatchTarget}
                    </div>
                    <div style={{ marginBottom: 4 }}>
                      战斗效果：{formatScalePct(getV13SkillEffectScale(skillLv))} →{' '}
                      {formatScalePct(getV13SkillEffectScale(effectiveSkillBatchTarget))}
                      {skillBatchCheck.reserveBlocked ? ' · 触发 D124 留存底线拦截' : ''}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      <button
                        type="button"
                        className="v13-btn"
                        data-testid="v13-confirm-skill-batch"
                        disabled={Boolean(readOnlyPreview)}
                        onClick={() => {
                          const submitKey = `${selectedSkillId}:${skillLv}:${effectiveSkillBatchTarget}:${state.stateRevision}`;
                          if (lastSkillBatchSubmitKeyRef.current === submitKey) return;
                          lastSkillBatchSubmitKeyRef.current = submitKey;
                          setConfirmSkillBatchOpen(false);
                          onDispatchAction({
                            type: 'UPGRADE_V13_SKILL_BATCH',
                            skillId: selectedSkillId,
                            targetLevel: effectiveSkillBatchTarget,
                            expectedStateRevision: state.stateRevision,
                            txId: `tx_ui_skill_batch_${selectedSkillId}_L${skillLv}_L${effectiveSkillBatchTarget}_${Date.now()}`,
                            timestamp: Date.now(),
                          });
                        }}
                      >
                        确认批量参悟 (L{skillLv}→L{effectiveSkillBatchTarget})
                      </button>
                      <button
                        type="button"
                        className="v13-btn"
                        onClick={() => setConfirmSkillBatchOpen(false)}
                      >
                        取消
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
      <div style={{ marginTop: 10, fontSize: '0.8rem', display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
        <span>终局纪念装备 E072（EQ-CAND-A）：</span>
        <V13All9CostBadge
          cost={V13_A02_EQUIPMENT_COSTS['E072'] ?? V13_A02_ZERO_COST}
          state={state}
          hostCopper={hostCopper}
          freeLabel="终局纪念·零成本"
          testId="v13-e072-free-badge"
        />
      </div>
    </div>
  </div>
  );
};
