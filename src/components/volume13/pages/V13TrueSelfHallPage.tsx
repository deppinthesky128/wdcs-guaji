import React from 'react';
import { Volume13State, V13UiViewModel } from '../../../game/volume13';

export const V13TrueSelfHallPage: React.FC<{ readonly state: Volume13State; readonly vm: V13UiViewModel }> = ({ state, vm }) => (
  <div className="v13-grid" data-testid="v13-page-true-self-hall">
    <div className="v13-card">
      <h3>真我试炼与十三长生碑</h3>
      <div style={{ fontSize: '0.86rem', lineHeight: 1.7 }}>
        <div>已通关真我试炼：{state.trueSelfAndSteles.clearedTrialIds.length}</div>
        <div>已点亮长生碑：{Object.values(state.trueSelfAndSteles.steleLevels ?? {}).filter((v) => v > 0).length} / 13</div>
      </div>
    </div>
    <div className="v13-card">
      <h3>历史装备升华（上限 5 件同时生效）</h3>
      <div style={{ fontSize: '0.86rem', lineHeight: 1.7 }}>
        <div>已升华件数：{state.ringPolicyAndLegacyAscension.ascendedLegacyIds.length}</div>
        <div>当前生效：{vm.equipmentBridge.activeLegacyAscensionCount} / {vm.equipmentBridge.maxActiveLegacyAscensions}</div>
      </div>
    </div>
  </div>
);
