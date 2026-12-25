import React from 'react';
import type { GameState } from '../../game/types';
import { Volume13State, V13UserFeedback } from '../../game/volume13';
import { useVolume13Controller } from './hooks/useVolume13Controller';
import { V13FeedbackBanner } from './shared/V13FeedbackBanner';
import { V13EntryConfirmModal } from './shared/V13EntryConfirmModal';
import { V13Fb01Modal } from './shared/V13Fb01Modal';
import { V13OverviewPage } from './pages/V13OverviewPage';
import { V13WorldsAtlasPage } from './pages/V13WorldsAtlasPage';
import { V13CausalTreePage } from './pages/V13CausalTreePage';
import { V13DaoHallPage } from './pages/V13DaoHallPage';
import { V13AuthorityHallPage } from './pages/V13AuthorityHallPage';
import { V13TrueSelfHallPage } from './pages/V13TrueSelfHallPage';
import { V13WorldHubPage } from './pages/V13WorldHubPage';
import './v13Theme.css';

export interface Volume13RootProps {
  readonly hostState?: GameState;
  readonly slotId?: string | null;
  readonly v13State: Volume13State | undefined;
  readonly v12Completed?: boolean;
  readonly quarantineReadOnly?: boolean;
  readonly onCommitV13State: (nextState: Volume13State, feedback: V13UserFeedback) => void;
  readonly onCommitHostState?: (nextHost: GameState, feedback: V13UserFeedback) => void;
}

export const Volume13Root: React.FC<Volume13RootProps> = ({
  hostState,
  slotId,
  v13State,
  v12Completed,
  quarantineReadOnly = false,
  onCommitV13State,
  onCommitHostState,
}) => {
  const ctrl = useVolume13Controller({
    hostState,
    slotId,
    v13State,
    v12Completed,
    quarantineReadOnly,
    onCommitV13State,
    onCommitHostState,
  });

  const activePageMeta = ctrl.viewModel.pages.find((p) => p.id === ctrl.activePage);

  return (
    <section className="v13-root" data-testid="volume13-root">
      <header className="v13-header">
        <div>
          <h2 className="v13-title">【超脱诸世】 · 第十三卷</h2>
          <div style={{ fontSize: '0.8rem', opacity: 0.78 }}>
            宿主权威与 8 章 32 正式地图 / 8 隐藏地图 / 6 独立重构世界契约已就绪 · 章节剧情待 CONTENT-01～08 实装
          </div>
        </div>
        <span className="v13-badge" data-testid="v13-header-badge">
          {ctrl.viewModel.entryUnlocked ? `${ctrl.viewModel.realmStage} · ${ctrl.viewModel.authorityTier}` : '待手动入卷'}
        </span>
      </header>

      <V13FeedbackBanner
        feedback={ctrl.lastFeedback}
        hasPendingCommitUnknown={ctrl.viewModel.hasPendingCommitUnknown}
        onResolveCommitUnknown={ctrl.resolveCommitUnknown}
      />

      {!ctrl.viewModel.entryUnlocked ? (
        <V13EntryConfirmModal
          entryEligible={ctrl.viewModel.entryEligible}
          eligibilityReport={ctrl.viewModel.entryEligibilityReport}
          onConfirmEntry={() => ctrl.executeFormalEntry(true)}
        />
      ) : (
        <>
          <nav className="v13-subnav" aria-label="超脱诸世七大官方页面">
            {ctrl.viewModel.pages.map((p) => (
              <button
                key={p.id}
                type="button"
                data-testid={`v13-tab-${p.id}`}
                className={`v13-tab-btn ${ctrl.activePage === p.id ? 'active' : ''} ${!p.actionPermitted ? 'locked' : ''}`}
                disabled={!p.accessible && !p.readOnlyPreview}
                title={p.lockReason ?? p.label}
                onClick={() => ctrl.setActivePage(p.id)}
              >
                {p.label}{' '}
                {!p.actionPermitted ? `(${p.requiredPermission}·预览)` : ''}
              </button>
            ))}
          </nav>

          {activePageMeta?.readOnlyPreview && (
            <div
              data-testid="v13-readonly-preview-banner"
              className="v13-card"
              style={{
                marginBottom: 10,
                padding: '8px 12px',
                fontSize: '0.82rem',
                borderColor: 'rgba(226, 200, 150, 0.45)',
              }}
            >
              <strong>只读预览模式：</strong>
              {activePageMeta.lockReason ?? `当前权限 ${ctrl.viewModel.authorityTier}，需达到 ${activePageMeta.requiredPermission} 后解锁业务操作。`}
            </div>
          )}

          <V13Fb01Modal
            open={ctrl.showFb01Modal}
            snapshot={ctrl.fb01Modal}
            onClose={() => ctrl.setShowFb01Modal(false)}
          />

          {ctrl.activePage === 'overview' && (
            <V13OverviewPage
              vm={ctrl.viewModel}
              state={ctrl.state}
              hostCopper={hostState?.copper ?? 0}
              combatHud={ctrl.combatHud}
              automationConfig={ctrl.automationConfig}
              onOpenFb01Modal={() => ctrl.setShowFb01Modal(true)}
              onDispatchAction={ctrl.dispatchDomainAction}
              onToggleAutomation={ctrl.toggleAutomation}
            />
          )}
          {ctrl.activePage === 'worlds_atlas' && (
            <V13WorldsAtlasPage
              vm={ctrl.viewModel}
              v13State={ctrl.state}
              onDispatchAction={ctrl.dispatchDomainAction}
            />
          )}
          {ctrl.activePage === 'causal_tree' && (
            <V13CausalTreePage
              state={ctrl.state}
              readOnlyPreview={Boolean(activePageMeta?.readOnlyPreview)}
              onDispatchAction={ctrl.dispatchDomainAction}
            />
          )}
          {ctrl.activePage === 'dao_hall' && (
            <V13DaoHallPage
              state={ctrl.state}
              vm={ctrl.viewModel}
              readOnlyPreview={Boolean(activePageMeta?.readOnlyPreview)}
              onDispatchAction={ctrl.dispatchDomainAction}
            />
          )}
          {ctrl.activePage === 'authority_hall' && (
            <V13AuthorityHallPage
              state={ctrl.state}
              automationConfig={ctrl.automationConfig}
              readOnlyPreview={Boolean(activePageMeta?.readOnlyPreview)}
              onDispatchAction={ctrl.dispatchDomainAction}
              onToggleAutomation={ctrl.toggleAutomation}
            />
          )}
          {ctrl.activePage === 'true_self_hall' && (
            <V13TrueSelfHallPage
              state={ctrl.state}
              vm={ctrl.viewModel}
              hostCopper={hostState?.copper ?? 0}
              readOnlyPreview={Boolean(activePageMeta?.readOnlyPreview)}
              onDispatchAction={ctrl.dispatchDomainAction}
            />
          )}
          {ctrl.activePage === 'world_hub' && (
            <V13WorldHubPage
              vm={ctrl.viewModel}
              readOnlyPreview={Boolean(activePageMeta?.readOnlyPreview)}
              onDispatchAction={ctrl.dispatchDomainAction}
              onDispatchIntent={ctrl.dispatchIntent}
            />
          )}
        </>
      )}
    </section>
  );
};

export default Volume13Root;
