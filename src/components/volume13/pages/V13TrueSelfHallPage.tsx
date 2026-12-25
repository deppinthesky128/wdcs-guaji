import React, { useState } from 'react';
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
  getV13TechniqueLevel,
  getV13SkillLevel,
} from '../../../game/volume13';
import { V13All9CostBadge } from '../shared/V13All9CostBadge';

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

  const curLegacyTier = state.ringPolicyAndLegacyAscension.ascensionTiers?.[selectedLegacyId];
  const nextLegacyTierIdx = curLegacyTier ? LEGACY_TIERS.indexOf(curLegacyTier) + 1 : 0;
  const nextLegacyTier = nextLegacyTierIdx < LEGACY_TIERS.length ? LEGACY_TIERS[nextLegacyTierIdx] : null;
  const nextLegacyCost = nextLegacyTier ? V13_A02_LEGACY_ITEM_TIER_COSTS[nextLegacyTier] : null;

  const unlockedSlots = state.ringPolicyAndLegacyAscension.unlockedMainResonanceSlotIds ?? [];
  const slotAssignments = state.ringPolicyAndLegacyAscension.mainResonanceSlotAssignments ?? {};

  const techLv = getV13TechniqueLevel(state, selectedTechId);
  const techNextCost = techLv < 5 ? V13_A02_TECHNIQUE_LEVEL_COSTS[selectedTechId]?.[techLv + 1] : null;
  const isWorldExclusiveTech = V13_WORLD_EXCLUSIVE_TECHNIQUE_IDS.includes(selectedTechId);

  const skillLv = getV13SkillLevel(state, selectedSkillId);
  const skillNextCost = skillLv < 10 ? V13_A02_SKILL_LEVEL_COSTS[selectedSkillId]?.[skillLv + 1] : null;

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
            disabled={techLv >= 5}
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
            disabled={skillLv >= 10}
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
