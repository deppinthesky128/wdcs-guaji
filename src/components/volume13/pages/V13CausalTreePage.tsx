import React from 'react';
import { Volume13State } from '../../../game/volume13';

export const V13CausalTreePage: React.FC<{ readonly state: Volume13State }> = ({ state }) => (
  <div className="v13-grid" data-testid="v13-page-causal-tree">
    <div className="v13-card">
      <h3>因果树与世界态</h3>
      <div style={{ fontSize: '0.86rem', lineHeight: 1.7 }}>
        <div>当前世界态：{state.worldExploration.currentWorldState}</div>
        <div>已解锁因果节点：{state.causalTree.unlockedNodeIds.length}</div>
        <div>正式因果抉择：{Object.keys(state.causalTree.formalChoices ?? {}).length}</div>
        <div>已领因果传承：{state.causalTree.claimedInheritances?.length ?? 0}</div>
      </div>
    </div>
  </div>
);
