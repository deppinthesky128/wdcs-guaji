import React from 'react';
import { V13UiViewModel, V13HostDomainAction } from '../../../game/volume13';

interface Props {
  readonly vm: V13UiViewModel;
  readonly onDispatchAction: (action: V13HostDomainAction) => void;
}

export const V13WorldsAtlasPage: React.FC<Props> = ({ vm, onDispatchAction }) => (
  <div className="v13-grid" data-testid="v13-page-worlds-atlas">
    <div className="v13-card" style={{ gridColumn: '1 / -1' }} data-testid="v13-atlas-authority-summary">
      <h3>第十三卷诸世图鉴权威口径（D27）</h3>
      <div style={{ fontSize: '0.84rem', lineHeight: 1.65 }}>
        <div>
          正式章节：{vm.contentContracts.length} 章（CONTENT-01～08） · 正式地图：{vm.mapAuthoritySummary.officialMapCount} 张（XIII-01～XIII-32）
        </div>
        <div>
          独立隐藏地图：{vm.mapAuthoritySummary.hiddenMapCount} 张（XIII-H01～XIII-H08） · 独立重构世界：{vm.mapAuthoritySummary.independentReconstructedWorldCount} 个（RW01～RW06，不计入 40 地图）
        </div>
        <div>
          终极 Boss 归属：FB01 位于 {vm.mapAuthoritySummary.fb01MapId} · RB24 位于 {vm.mapAuthoritySummary.rb24MapId}（选挑战）
        </div>
      </div>
    </div>

    {vm.contentContracts.map((c) => (
      <div key={c.stageId} className="v13-card" data-testid={`v13-chapter-card-${c.stageId}`}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
          <h3>{c.stageId} · {c.title}</h3>
          <span className="v13-badge v13-badge-pending">{c.status}</span>
        </div>
        <div style={{ fontSize: '0.83rem', opacity: 0.85, marginTop: 6 }}>
          正式地图（{c.mapIds.length} 张）：{c.mapIds.join('、')}
        </div>
        {c.associatedHiddenMapIds.length > 0 && (
          <div style={{ fontSize: '0.8rem', opacity: 0.8, marginTop: 3 }}>
            独立隐藏地图：{c.associatedHiddenMapIds.join('、')}
          </div>
        )}
        <div style={{ fontSize: '0.78rem', opacity: 0.72, marginTop: 4 }}>
          预算：探索点 {c.explorationNodeBudget} · 主线 {c.mainQuestBudget} · 支线 {c.sideQuestBudget} · 隐藏 {c.hiddenEventBudget} · 普通怪 {c.regularMonsterBudget} · Boss {c.bossIds.length}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
          <button
            type="button"
            className="v13-btn"
            data-testid={`v13-btn-enter-${c.mapIds[0]}`}
            onClick={() =>
              onDispatchAction({
                type: 'ENTER_MAP',
                mapId: c.mapIds[0],
                txId: `tx_ui_enter_${c.mapIds[0]}_${Date.now()}`,
                timestamp: Date.now(),
              })
            }
          >
            尝试进入 {c.mapIds[0]}
          </button>
          <button
            type="button"
            className="v13-btn"
            data-testid={`v13-btn-explore-${c.mapIds[0]}`}
            onClick={() =>
              onDispatchAction({
                type: 'EXPLORE_NODE',
                mapId: c.mapIds[0],
                nodeId: `N_${c.mapIds[0]}_01`,
                isOnline: true,
                txId: `tx_ui_exp_${c.mapIds[0]}_${Date.now()}`,
                timestamp: Date.now(),
              })
            }
          >
            探索节点
          </button>
          <button
            type="button"
            className="v13-btn"
            data-testid={`v13-btn-combat-${c.mapIds[0]}`}
            onClick={() =>
              onDispatchAction({
                type: 'COMBAT_COUNTER_OR_FB01',
                mode: 'enter_map_combat',
                mapId: c.mapIds[0],
              })
            }
          >
            切入战斗
          </button>
        </div>
      </div>
    ))}
  </div>
);
