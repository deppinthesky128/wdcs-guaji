import React from 'react';
import { V13UiViewModel } from '../../../game/volume13';

export const V13WorldsAtlasPage: React.FC<{ readonly vm: V13UiViewModel }> = ({ vm }) => (
  <div className="v13-grid" data-testid="v13-page-worlds-atlas">
    {vm.contentContracts.map((c) => (
      <div key={c.stageId} className="v13-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
          <h3>{c.stageId} · {c.title}</h3>
          <span className="v13-badge v13-badge-pending">{c.status}</span>
        </div>
        <div style={{ fontSize: '0.83rem', opacity: 0.85, marginTop: 6 }}>
          覆盖地图：{c.mapIds.join('、')}
        </div>
        <div style={{ fontSize: '0.8rem', opacity: 0.72, marginTop: 4 }}>
          宿主接入契约已就绪；章节内容待后续实装，当前严禁产出任何奖励。
        </div>
      </div>
    ))}
  </div>
);
