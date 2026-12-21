import React from 'react';
import { V13CombatHudSnapshot } from '../../../game/volume13';

interface Props {
  readonly hud: V13CombatHudSnapshot;
  readonly onOpenFb01Modal: () => void;
}

export const V13CombatHudPanel: React.FC<Props> = ({ hud, onOpenFb01Modal }) => (
  <div className="v13-card" data-testid="v13-combat-hud">
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
      <h3>超脱战斗 HUD</h3>
      <span className="v13-badge">境界 {hud.realmStage} · 权限 {hud.authorityTier}</span>
    </div>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: '0.84rem', marginTop: 6 }}>
      <span>面板攻倍：{hud.realmAtkMult.toFixed(2)}x</span>
      <span>激活大道：{hud.activeDaoCount}</span>
      <span>攻速增益：{(hud.hastePct * 100).toFixed(1)}%</span>
      <span>破招增伤：{(hud.counterAmplifyPct * 100).toFixed(1)}%</span>
      <span>超脱道域：{hud.activeDomainId ?? '未开启'}</span>
      <span>E072：{hud.e072Owned ? '已获得（实付 0）' : '未首通'}</span>
    </div>
    <div style={{ marginTop: 10 }}>
      <button type="button" className="v13-btn" onClick={onOpenFb01Modal}>
        查看三世铜棺之主（FB01）机制面板
      </button>
    </div>
  </div>
);
