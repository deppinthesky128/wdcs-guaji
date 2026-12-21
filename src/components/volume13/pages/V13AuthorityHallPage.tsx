import React from 'react';
import {
  Volume13State,
  V13_HOST_AUTO_EXPLORE_STRATEGIES,
  V13_HOST_AUTO_AUTHORITY_STRATEGIES,
} from '../../../game/volume13';

export const V13AuthorityHallPage: React.FC<{ readonly state: Volume13State }> = ({ state }) => (
  <div className="v13-grid" data-testid="v13-page-authority-hall">
    <div className="v13-card">
      <h3>超脱权能与道域</h3>
      <div style={{ fontSize: '0.86rem', lineHeight: 1.7 }}>
        <div>已解锁权能：{state.authoritiesAndProofs.unlockedAuthorities?.length ?? 0}</div>
        <div>当前激活超脱道域：{state.domainsState.activeDomainId ?? '未开启'}</div>
        <div>权能统一认证：{state.authoritiesAndProofs.unificationCertCompleted ? '已完成' : '未完成'}</div>
      </div>
    </div>
    <div className="v13-card">
      <h3>自动化策略矩阵（5 探索 + 6 权能）</h3>
      <div style={{ fontSize: '0.82rem', lineHeight: 1.65 }}>
        <div>自动探索策略：{V13_HOST_AUTO_EXPLORE_STRATEGIES.map((s) => s.label).join(' / ')}</div>
        <div style={{ marginTop: 6 }}>自动权能策略：{V13_HOST_AUTO_AUTHORITY_STRATEGIES.map((s) => s.label).join(' / ')}</div>
        <div style={{ marginTop: 6, opacity: 0.8 }}>
          严禁自动入卷、自动突破、自动选结局或刷取 PENDING_CONTENT 奖励。
        </div>
      </div>
    </div>
  </div>
);
