import React from 'react';
import {
  Volume13State,
  V13HostDomainAction,
  V13AutomationConfig,
  V13_HOST_AUTO_EXPLORE_STRATEGIES,
  V13_HOST_AUTO_AUTHORITY_STRATEGIES,
} from '../../../game/volume13';

interface Props {
  readonly state: Volume13State;
  readonly automationConfig: V13AutomationConfig;
  readonly readOnlyPreview?: boolean;
  readonly onDispatchAction: (action: V13HostDomainAction) => void;
  readonly onToggleAutomation: (patch: Partial<V13AutomationConfig>) => void;
}

export const V13AuthorityHallPage: React.FC<Props> = ({
  state,
  automationConfig,
  readOnlyPreview,
  onDispatchAction,
  onToggleAutomation,
}) => (
  <div className="v13-grid" data-testid="v13-page-authority-hall">
    <div className="v13-card">
      <h3>超脱权能与道域</h3>
      <div style={{ fontSize: '0.86rem', lineHeight: 1.7 }}>
        <div>已解锁权能：{state.authoritiesAndProofs.unlockedAuthorities?.length ?? 0}</div>
        <div>岁月证明 P03：{state.authoritiesAndProofs.proofStates?.P03 ?? 'S0'} · 因果证明 P02：{state.authoritiesAndProofs.proofStates?.P02 ?? 'S0'}</div>
        <div>
          权能资格与等级（D41 严格区分资格/解锁/等级/消费）：
          {(['AUTH-01', 'AUTH-02', 'AUTH-03', 'AUTH-04'] as const).map((id) => {
            const qual = state.authoritiesAndProofs.qualifiedAuthorityTiers?.[id] ?? 'NONE';
            const unlocked = state.authoritiesAndProofs.unlockedAuthorities?.includes(id);
            const lv = state.authoritiesAndProofs.authorityLevels?.[id] ?? 0;
            return ` ${id}[资格:${qual}/${unlocked ? `已解锁L${lv}` : '未解锁'}]`;
          }).join(' ·')}
        </div>
        <div>逆岁权能(AUTH-03)研究资格：{state.ch2Content?.auth03Qualified ? '已取得（可付费解锁/升级）' : '未取得（需 XIII-08 逆岁研究）'}</div>
        <div>当前激活超脱道域：{state.domainsState.activeDomainId ?? '未开启'}</div>
        <div>权能统一认证：{state.authoritiesAndProofs.unificationCertCompleted ? '已完成' : '未完成'}</div>
        {readOnlyPreview && <div style={{ opacity: 0.78 }}>（只读预览：权能养成与道域切换需对应权限）</div>}
      </div>
      <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        <button
          type="button"
          className="v13-btn"
          data-testid="v13-btn-grow-authority"
          onClick={() =>
            onDispatchAction({
              type: 'GROW_AUTHORITY',
              mode: 'unlock',
              authorityId: 'AUTH-03',
              txId: `tx_ui_auth_${Date.now()}`,
              timestamp: Date.now(),
            })
          }
        >
          解锁逆岁权能(AUTH-03)
        </button>
        {(['AUTH-01', 'AUTH-02', 'AUTH-03', 'AUTH-04', 'AUTH-05', 'AUTH-06', 'AUTH-07'] as const).map((authId) => {
          const unlocked = state.authoritiesAndProofs.unlockedAuthorities?.includes(authId);
          return (
            <button
              key={authId}
              type="button"
              className="v13-btn"
              data-testid={`v13-btn-ch3-auth-${authId}`}
              onClick={() =>
                onDispatchAction(
                  authId === 'AUTH-05' || authId === 'AUTH-06' || authId === 'AUTH-07'
                    ? {
                        type: 'GROW_AUTHORITY',
                        mode: unlocked ? 'upgrade' : 'unlock',
                        authorityId: authId,
                        txId: `tx_ui_grow_auth_${authId}_${Date.now()}`,
                        timestamp: Date.now(),
                      }
                    : {
                        type: unlocked ? 'CH3_UPGRADE_AUTHORITY' : 'CH3_UNLOCK_AUTHORITY',
                        authorityId: authId,
                        txId: `tx_ui_ch3_auth_${authId}_${Date.now()}`,
                        timestamp: Date.now(),
                      }
                )
              }
            >
              {unlocked ? `升级 ${authId}` : `解锁 ${authId}`}
            </button>
          );
        })}
        <button
          type="button"
          className="v13-btn"
          data-testid="v13-btn-certify-unification"
          onClick={() =>
            onDispatchAction({
              type: 'CERTIFY_SEVEN_AUTHORITY_UNIFICATION',
              txId: `tx_ui_unify_${Date.now()}`,
              timestamp: Date.now(),
            })
          }
        >
          七权能统一认证
        </button>
        <button
          type="button"
          className="v13-btn"
          data-testid="v13-btn-switch-domain"
          onClick={() =>
            onDispatchAction({
              type: 'GROW_OR_SWITCH_DOMAIN',
              mode: 'switch',
              domainId: 'DOM-01',
              inActiveCombat: false,
            })
          }
        >
          切换永恒道域
        </button>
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
      <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        <button
          type="button"
          className="v13-btn"
          data-testid="v13-btn-toggle-auto-authority"
          onClick={() =>
            onToggleAutomation({
              authorityStrategy:
                automationConfig.authorityStrategy === 'MANUAL_ONLY'
                  ? 'SURVIVAL_FIRST'
                  : 'MANUAL_ONLY',
            })
          }
        >
          自动权能策略：{automationConfig.authorityStrategy}
        </button>
      </div>
    </div>
  </div>
);
