import React from 'react';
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
  readonly v13State: Volume13State | undefined;
  readonly v12Completed: boolean;
  readonly quarantineReadOnly?: boolean;
  readonly onCommitV13State: (nextState: Volume13State, feedback: V13UserFeedback) => void;
}

export const Volume13Root: React.FC<Volume13RootProps> = ({
  v13State,
  v12Completed,
  quarantineReadOnly = false,
  onCommitV13State,
}) => {
  const ctrl = useVolume13Controller({
    v13State,
    v12Completed,
    quarantineReadOnly,
    onCommitV13State,
  });

  return (
    <section className="v13-root" data-testid="volume13-root">
      <header className="v13-header">
        <div>
          <h2 className="v13-title">【超脱诸世】 · 第十三卷</h2>
          <div style={{ fontSize: '0.8rem', opacity: 0.78 }}>
            系统框架与宿主整合已就绪 · 章节剧情与地图内容待 CONTENT-01～08 实装
          </div>
        </div>
        <span className="v13-badge">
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
          v12Completed={v12Completed}
          onConfirmEntry={() =>
            ctrl.dispatchIntent({
              type: 'CONFIRM_MANUAL_ENTRY',
              v12Completed,
              playerConfirmedEntry: true,
              backupVerified: true,
            })
          }
        />
      ) : (
        <>
          <nav className="v13-subnav" aria-label="超脱诸世七大官方页面">
            {ctrl.viewModel.pages.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`v13-tab-btn ${ctrl.activePage === p.id ? 'active' : ''} ${!p.accessible ? 'locked' : ''}`}
                disabled={!p.accessible}
                title={p.lockReason ?? p.label}
                onClick={() => ctrl.setActivePage(p.id)}
              >
                {p.label} {!p.accessible ? `(${p.requiredPermission})` : ''}
              </button>
            ))}
          </nav>

          <V13Fb01Modal
            open={ctrl.showFb01Modal}
            snapshot={ctrl.fb01Modal}
            onClose={() => ctrl.setShowFb01Modal(false)}
          />

          {ctrl.activePage === 'overview' && (
            <V13OverviewPage
              vm={ctrl.viewModel}
              combatHud={ctrl.combatHud}
              onOpenFb01Modal={() => ctrl.setShowFb01Modal(true)}
            />
          )}
          {ctrl.activePage === 'worlds_atlas' && <V13WorldsAtlasPage vm={ctrl.viewModel} />}
          {ctrl.activePage === 'causal_tree' && <V13CausalTreePage state={ctrl.state} />}
          {ctrl.activePage === 'dao_hall' && <V13DaoHallPage state={ctrl.state} vm={ctrl.viewModel} />}
          {ctrl.activePage === 'authority_hall' && <V13AuthorityHallPage state={ctrl.state} />}
          {ctrl.activePage === 'true_self_hall' && <V13TrueSelfHallPage state={ctrl.state} vm={ctrl.viewModel} />}
          {ctrl.activePage === 'world_hub' && (
            <V13WorldHubPage vm={ctrl.viewModel} onDispatchIntent={ctrl.dispatchIntent} />
          )}
        </>
      )}
    </section>
  );
};

export default Volume13Root;
