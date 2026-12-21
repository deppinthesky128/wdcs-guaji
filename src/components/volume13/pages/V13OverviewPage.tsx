import React from 'react';
import { V13UiViewModel, V13CombatHudSnapshot } from '../../../game/volume13';
import { V13CombatHudPanel } from '../shared/V13CombatHudPanel';

interface Props {
  readonly vm: V13UiViewModel;
  readonly combatHud: V13CombatHudSnapshot;
  readonly onOpenFb01Modal: () => void;
}

export const V13OverviewPage: React.FC<Props> = ({ vm, combatHud, onOpenFb01Modal }) => (
  <div className="v13-grid" data-testid="v13-page-overview">
    <div className="v13-card">
      <h3>超脱境界与权限总览</h3>
      <div style={{ fontSize: '0.86rem', lineHeight: 1.7 }}>
        <div>当前境界：{vm.realmStage} · {vm.realmName}</div>
        <div>当前权限：{vm.authorityTier}</div>
        <div>超脱道验：{vm.daoExp}</div>
        <div>道果数量：{vm.daoFruit}</div>
        <div>最高结局：{vm.endingsSummary.highestEnding ?? '尚未抉择'}</div>
      </div>
    </div>
    <div className="v13-card">
      <h3>第十三卷资源与存档健康</h3>
      <div style={{ fontSize: '0.86rem', lineHeight: 1.7 }}>
        <div>大道本源：{vm.currencies.dao_origin} · 虚无精华：{vm.currencies.void_essence}</div>
        <div>因果碎片：{vm.currencies.karma_shard} · 岁月晶核：{vm.currencies.time_crystal}</div>
        <div>太初本源：{vm.currencies.primal_source} · 界心：{vm.currencies.world_heart}</div>
        <div>超脱印记：{vm.currencies.transcend_mark} · 真我印记：{vm.currencies.true_self_mark}</div>
        <div>
          存档体积：{vm.saveSizeReport.serializedBytes} B / 目标 {vm.saveSizeReport.candidateTargetBytes} B（上限 256KB）
        </div>
      </div>
    </div>
    <V13CombatHudPanel hud={combatHud} onOpenFb01Modal={onOpenFb01Modal} />
  </div>
);
