import React from 'react';
import { Volume13State, V13UiViewModel } from '../../../game/volume13';

export const V13DaoHallPage: React.FC<{ readonly state: Volume13State; readonly vm: V13UiViewModel }> = ({ state, vm }) => (
  <div className="v13-grid" data-testid="v13-page-dao-hall">
    <div className="v13-card">
      <h3>九大道演化与融合研究</h3>
      <div style={{ fontSize: '0.86rem', lineHeight: 1.7 }}>
        <div>已激活大道数：{Object.values(state.daosAndFusions.daoLevels).filter((v) => v > 0).length} / 9</div>
        <div>已解锁基础融合：{state.daosAndFusions.unlockedBasicFusions.length}</div>
        <div>已解锁高阶融合：{state.daosAndFusions.unlockedAdvancedFusions.length}</div>
        <div>构筑预设数：{state.daosAndFusions.buildPresets.length}</div>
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
