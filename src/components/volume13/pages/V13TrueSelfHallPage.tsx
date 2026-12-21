import React from 'react';
import { Volume13State, V13UiViewModel, V13HostDomainAction, V13_SIX_TRUE_SELF_TRIALS } from '../../../game/volume13';

interface Props {
  readonly state: Volume13State;
  readonly vm: V13UiViewModel;
  readonly readOnlyPreview?: boolean;
  readonly onDispatchAction: (action: V13HostDomainAction) => void;
}

export const V13TrueSelfHallPage: React.FC<Props> = ({
  state,
  vm,
  readOnlyPreview,
  onDispatchAction,
}) => (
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

    <div className="v13-card">
      <h3>历史装备升华（上限 5 件同时生效）</h3>
      <div style={{ fontSize: '0.86rem', lineHeight: 1.7 }}>
        <div>已升华件数：{state.ringPolicyAndLegacyAscension.ascendedLegacyIds.length}</div>
        <div>当前生效：{vm.equipmentBridge.activeLegacyAscensionCount} / {vm.equipmentBridge.maxActiveLegacyAscensions}</div>
      </div>
      <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        <button
          type="button"
          className="v13-btn"
          data-testid="v13-btn-ascend-legacy"
          onClick={() =>
            onDispatchAction({
              type: 'ASCEND_OR_EQUIP_LEGACY_EQUIPMENT',
              mode: 'ascend',
              itemId: 'LEG_EQ_01',
              txId: `tx_ui_leg_${Date.now()}`,
              timestamp: Date.now(),
            })
          }
        >
          升华历史装备
        </button>
      </div>
    </div>
  </div>
);
