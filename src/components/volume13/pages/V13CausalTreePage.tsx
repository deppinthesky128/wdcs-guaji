import React from 'react';
import { Volume13State, V13HostDomainAction } from '../../../game/volume13';

interface Props {
  readonly state: Volume13State;
  readonly readOnlyPreview?: boolean;
  readonly onDispatchAction: (action: V13HostDomainAction) => void;
}

export const V13CausalTreePage: React.FC<Props> = ({ state, readOnlyPreview, onDispatchAction }) => (
  <div className="v13-grid" data-testid="v13-page-causal-tree">
    <div className="v13-card">
      <h3>因果树与世界态</h3>
      <div style={{ fontSize: '0.86rem', lineHeight: 1.7 }}>
        <div>当前世界态：{state.worldExploration.currentWorldState}</div>
        <div>已解锁因果节点：{state.causalTree.unlockedNodeIds.length}</div>
        <div>正式因果抉择：{Object.keys(state.causalTree.formalChoices ?? {}).length}</div>
        <div>已领因果传承：{state.causalTree.claimedInheritances?.length ?? 0}</div>
        {readOnlyPreview && <div style={{ opacity: 0.78 }}>（只读预览：执行写入操作将由领域权限机校验）</div>}
      </div>
      <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        <button
          type="button"
          className="v13-btn"
          data-testid="v13-btn-switch-world-state"
          onClick={() =>
            onDispatchAction({
              type: 'SWITCH_WORLD_STATE',
              targetWorldState:
                state.worldExploration.currentWorldState === 'present' ? 'past' : 'present',
              txId: `tx_ui_ws_${Date.now()}`,
              timestamp: Date.now(),
            })
          }
        >
          切换世界态
        </button>
        <button
          type="button"
          className="v13-btn"
          data-testid="v13-btn-grow-anchor"
          onClick={() =>
            onDispatchAction({
              type: 'GROW_ANCHOR',
              anchorId: 'ANCHOR-01',
              txId: `tx_ui_anchor_${Date.now()}`,
              timestamp: Date.now(),
            })
          }
        >
          强化锚点 ANCHOR-01
        </button>
        <button
          type="button"
          className="v13-btn"
          data-testid="v13-btn-causal-branch"
          onClick={() =>
            onDispatchAction({
              type: 'CHOOSE_CAUSAL_BRANCH',
              branchId: 'BRANCH_A',
              nodeId: 'CN-01',
              txId: `tx_ui_causal_${Date.now()}`,
              timestamp: Date.now(),
            })
          }
        >
          解锁因果节点 CN-01
        </button>
      </div>
    </div>
  </div>
);
