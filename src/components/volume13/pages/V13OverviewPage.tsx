import React from 'react';
import {
  V13UiViewModel,
  V13CombatHudSnapshot,
  V13HostDomainAction,
  V13AutomationConfig,
  V13RealmStage,
} from '../../../game/volume13';
import { V13CombatHudPanel } from '../shared/V13CombatHudPanel';

interface Props {
  readonly vm: V13UiViewModel;
  readonly combatHud: V13CombatHudSnapshot;
  readonly automationConfig: V13AutomationConfig;
  readonly onOpenFb01Modal: () => void;
  readonly onDispatchAction: (action: V13HostDomainAction) => void;
  readonly onToggleAutomation: (patch: Partial<V13AutomationConfig>) => void;
}

const NEXT_STAGE_MAP: Record<string, V13RealmStage> = {
  T00: 'T01',
  T01: 'T02',
  T02: 'T03',
  T03: 'T04',
  T04: 'T05',
  T05: 'T06',
  T06: 'T07',
  T07: 'T08',
  T08: 'T09',
  T09: 'T10',
  T10: 'T11',
  T11: 'T12',
};

export const V13OverviewPage: React.FC<Props> = ({
  vm,
  combatHud,
  automationConfig,
  onOpenFb01Modal,
  onDispatchAction,
  onToggleAutomation,
}) => {
  const nextStage = NEXT_STAGE_MAP[vm.realmStage];

  return (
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
        <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {nextStage && (
            <button
              type="button"
              className="v13-btn"
              data-testid="v13-btn-realm-breakthrough"
              onClick={() =>
                onDispatchAction({
                  type: 'REALM_BREAKTHROUGH',
                  targetStage: nextStage,
                  txId: `tx_ui_bt_${nextStage}_${Date.now()}`,
                  timestamp: Date.now(),
                })
              }
            >
              手动突破至 {nextStage}
            </button>
          )}
          <button
            type="button"
            className="v13-btn"
            data-testid="v13-btn-toggle-auto-explore"
            onClick={() =>
              onToggleAutomation({ enabled: !automationConfig.enabled })
            }
          >
            自动探索：{automationConfig.enabled ? '已开启' : '已关闭'}
          </button>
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
          <div>
            地图契约：{vm.mapAuthoritySummary.officialMapCount} 正式 + {vm.mapAuthoritySummary.hiddenMapCount} 隐藏 + {vm.mapAuthoritySummary.independentReconstructedWorldCount} 独立重构世界
          </div>
        </div>
      </div>

      <V13CombatHudPanel hud={combatHud} onOpenFb01Modal={onOpenFb01Modal} />
    </div>
  );
};
