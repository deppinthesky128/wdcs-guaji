import React from 'react';
import {
  V13UiViewModel,
  V13_SIX_RECONSTRUCTED_WORLDS,
  V13HostIntent,
  V13HostDomainAction,
  V13CanonicalEndingId,
} from '../../../game/volume13';

interface Props {
  readonly vm: V13UiViewModel;
  readonly readOnlyPreview?: boolean;
  readonly onDispatchAction: (action: V13HostDomainAction) => void;
  readonly onDispatchIntent?: (intent: V13HostIntent) => void;
}

const ENDINGS: readonly { id: V13CanonicalEndingId; label: string }[] = [
  { id: 'eternal_guardian', label: '永恒守望（普通结局）' },
  { id: 'transcend_all_worlds', label: '超脱诸世（真结局）' },
  { id: 'eternal_longevity', label: '万古长生（隐藏结局）' },
];

export const V13WorldHubPage: React.FC<Props> = ({
  vm,
  readOnlyPreview,
  onDispatchAction,
}) => (
  <div className="v13-grid" data-testid="v13-page-world-hub">
    <div className="v13-card">
      <h3>六大独立重构世界（72h 独立离线）</h3>
      <div style={{ fontSize: '0.84rem', lineHeight: 1.65 }}>
        <div>当前主重构世界：{vm.worldsSummary.activeWorldId ?? '未选定'}</div>
        <div>挂机产出槽位：{vm.worldsSummary.passiveWorldIds.length} / {vm.worldsSummary.maxPassiveWorlds}</div>
        <div>常规离线保持 {vm.worldsSummary.ordinaryOfflineCapHours}h · 独立世界离线 {vm.worldsSummary.worldOfflineCapHours}h</div>
        {readOnlyPreview && <div style={{ opacity: 0.78 }}>（只读预览：世界建设、演化与终局抉择需对应权限）</div>}
      </div>
      <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {V13_SIX_RECONSTRUCTED_WORLDS.map((w) => (
          <span key={w.worldId} className="v13-badge">{w.worldId} · {w.name}</span>
        ))}
      </div>
      <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        <button
          type="button"
          className="v13-btn"
          data-testid="v13-btn-develop-world"
          onClick={() =>
            onDispatchAction({
              type: 'DEVELOP_RECONSTRUCTED_WORLD',
              worldId: 'RW01',
              actionType: 'WORLD_INVESTIGATION',
              txId: `tx_ui_rw_dev_${Date.now()}`,
              timestamp: Date.now(),
            })
          }
        >
          建设 RW01
        </button>
        <button
          type="button"
          className="v13-btn"
          data-testid="v13-btn-evolve-world"
          onClick={() =>
            onDispatchAction({
              type: 'EVOLVE_RECONSTRUCTED_WORLD',
              worldId: 'RW01',
              txId: `tx_ui_rw_evo_${Date.now()}`,
              nowMs: Date.now(),
            })
          }
        >
          演化 RW01
        </button>
        <button
          type="button"
          className="v13-btn"
          data-testid="v13-btn-set-passive-worlds"
          onClick={() =>
            onDispatchAction({
              type: 'SET_PASSIVE_WORLD_SLOTS',
              worldIds: ['RW01'],
              nowMs: Date.now(),
              txId: `tx_ui_rw_slots_${Date.now()}`,
            })
          }
        >
          配置挂机槽位
        </button>
        <button
          type="button"
          className="v13-btn"
          data-testid="v13-btn-claim-warehouse"
          onClick={() =>
            onDispatchAction({
              type: 'CLAIM_WORLD_WAREHOUSE',
              nowMs: Date.now(),
              txId: `tx_ui_claim_${Date.now()}`,
            })
          }
        >
          领取独立世界仓库产出
        </button>
      </div>
    </div>

    <div className="v13-card">
      <h3>三大终局手动抉择 · 诸世中枢（XIII-32）</h3>
      <div style={{ fontSize: '0.84rem', lineHeight: 1.65 }}>
        <div>最高结局：{vm.endingsSummary.highestEnding ?? '未抉择'}</div>
        <div>中枢权限阶位：{vm.endingsSummary.hubXiii32Tier}</div>
        <div style={{ opacity: 0.8 }}>系统严禁自动选择结局，所有结局均需玩家手动点击确认。</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
        {ENDINGS.map((e) => {
          const eligible =
            e.id === 'eternal_guardian'
              ? vm.endingsSummary.guardianEligible
              : e.id === 'transcend_all_worlds'
              ? vm.endingsSummary.trueEndingEligible
              : vm.endingsSummary.hiddenEndingEligible;
          return (
            <button
              key={e.id}
              type="button"
              className="v13-btn"
              data-testid={`v13-btn-ending-${e.id}`}
              disabled={!eligible}
              onClick={() =>
                onDispatchAction({
                  type: 'SELECT_ENDING',
                  endingId: e.id,
                  playerConfirmedSelection: true,
                  txId: `tx_ui_ending_${e.id}_${Date.now()}`,
                  timestamp: Date.now(),
                })
              }
            >
              手动确认：{e.label} {eligible ? '（已达标）' : '（未达标）'}
            </button>
          );
        })}
      </div>
    </div>
  </div>
);
