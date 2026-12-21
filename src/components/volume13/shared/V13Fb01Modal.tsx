import React from 'react';
import { V13Fb01ModalSnapshot } from '../../../game/volume13';

interface Props {
  readonly open: boolean;
  readonly snapshot: V13Fb01ModalSnapshot;
  readonly onClose: () => void;
}

export const V13Fb01Modal: React.FC<Props> = ({ open, snapshot, onClose }) => {
  if (!open) return null;
  return (
    <div className="v13-card" style={{ borderColor: '#e2c896' }} data-testid="v13-fb01-modal">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3>三世铜棺之主（FB01）· 五阶段终极证道</h3>
        <button type="button" className="v13-btn" onClick={onClose}>关闭</button>
      </div>
      <div style={{ fontSize: '0.85rem', lineHeight: 1.7, marginTop: 8 }}>
        <div>当前阶段：P{snapshot.currentPhase} / P5</div>
        <div>P5 能量兜底：{snapshot.p5SafeguardUsed ? '已触发（本场仅限1次）' : '待命'}</div>
        <div>在线真实首通校验：{snapshot.isOnlineRealRun ? '已启用（离线/模拟禁止发奖）' : '离线阻断'}</div>
        <div>首通奖励：Q12 权限 + D14 凭证 + E072（实付大道本源：{snapshot.e072PaidCost}）</div>
        <div>结局自动选择：严格禁止（必须由玩家在【诸世中枢】手动确认）</div>
      </div>
    </div>
  );
};
