import React from 'react';
import { Volume13State, V13UiViewModel, V13HostDomainAction } from '../../../game/volume13';

interface Props {
  readonly state: Volume13State;
  readonly vm: V13UiViewModel;
  readonly readOnlyPreview?: boolean;
  readonly onDispatchAction: (action: V13HostDomainAction) => void;
}

export const V13DaoHallPage: React.FC<Props> = ({ state, vm, readOnlyPreview, onDispatchAction }) => (
  <div className="v13-grid" data-testid="v13-page-dao-hall">
    <div className="v13-card">
      <h3>九大道演化与融合研究</h3>
      <div style={{ fontSize: '0.86rem', lineHeight: 1.7 }}>
        <div>已激活大道数：{Object.values(state.daosAndFusions.daoLevels).filter((v) => v > 0).length} / 9</div>
        <div>已解锁基础融合：{state.daosAndFusions.unlockedBasicFusions.length}</div>
        <div>已解锁高阶融合：{state.daosAndFusions.unlockedAdvancedFusions.length}</div>
        <div>构筑预设数：{state.daosAndFusions.buildPresets.length}</div>
        {readOnlyPreview && <div style={{ opacity: 0.78 }}>（只读预览：大道升级与融合研究需 Q2 权限）</div>}
      </div>
      <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        <button
          type="button"
          className="v13-btn"
          data-testid="v13-btn-upgrade-dao"
          onClick={() =>
            onDispatchAction({
              type: 'UNLOCK_OR_UPGRADE_DAO',
              daoId: 'DAO-01',
              txId: `tx_ui_dao_${Date.now()}`,
              timestamp: Date.now(),
            })
          }
        >
          演化时间大道
        </button>
        <button
          type="button"
          className="v13-btn"
          data-testid="v13-btn-switch-preset"
          onClick={() =>
            onDispatchAction({
              type: 'SWITCH_BUILD_PRESET',
              presetId: 'BP-01',
              inCombat: false,
              txId: `tx_ui_bp_${Date.now()}`,
              timestamp: Date.now(),
            })
          }
        >
          切换预设 BP-01
        </button>
        <button
          type="button"
          className="v13-btn"
          data-testid="v13-btn-research-fusion"
          onClick={() =>
            onDispatchAction({
              type: 'RESEARCH_FUSION',
              kind: 'basic',
              daoA: 'DAO-01',
              daoB: 'DAO-02',
              targetTier: 1,
              txId: `tx_ui_fus_${Date.now()}`,
              timestamp: Date.now(),
            })
          }
        >
          研究时空融合
        </button>
      </div>
    </div>

    <div className="v13-card">
      <h3>宿主 19 槽位装备与双戒规则</h3>
      <div style={{ fontSize: '0.86rem', lineHeight: 1.7 }}>
        <div>宿主装备槽位：{vm.equipmentBridge.hostSlotCount} 槽（含 6 戒位）</div>
        <div>第十三卷主戒共鸣上限：{vm.equipmentBridge.maxActivePrimaryRings} 枚（6 戒全额基础属性）</div>
        <div>E072 实付大道本源：{vm.equipmentBridge.e072ActualPaidDaoOrigin}</div>
      </div>
    </div>
  </div>
);
