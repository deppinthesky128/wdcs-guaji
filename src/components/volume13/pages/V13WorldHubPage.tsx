import React from 'react';
import {
  V13UiViewModel,
  V13_SIX_RECONSTRUCTED_WORLDS,
  V13_WORLD_DEVELOPMENT_ACTIONS,
  V13_WL_OUTPUT_MULTIPLIERS,
  CH10_WORLD_MECHANICS,
  CH10_WORLD_BOSSES,
  CH10_WORLD_EXCLUSIVE_TECHNIQUES,
  buildV13CombatProfileForPreset,
  V13_FROZEN_SEVEN_TIER_BENCHMARKS,
  V13HostIntent,
  V13HostDomainAction,
  V13CanonicalEndingId,
} from '../../../game/volume13';

interface Props {
  readonly vm: V13UiViewModel;
  readonly readOnlyPreview?: boolean;
  readonly onDispatchAction: (action: V13HostDomainAction) => void;
  readonly onDispatchIntent?: (intent: V13HostIntent) => void;
}

const ENDINGS: readonly { id: V13CanonicalEndingId; label: string }[] = [
  { id: 'eternal_guardian', label: '永恒守望（普通结局）' },
  { id: 'transcend_all_worlds', label: '超脱诸世（真结局）' },
  { id: 'eternal_longevity', label: '万古长生（隐藏结局）' },
];

export const V13WorldHubPage: React.FC<Props> = ({
  vm,
  readOnlyPreview,
  onDispatchAction,
}) => {
  const pendingEntries = Object.entries(vm.worldsSummary.warehousePending ?? {}).filter(([, v]) => (v ?? 0) > 0);
  const completedCount = V13_SIX_RECONSTRUCTED_WORLDS.filter(
    (w) => (vm.worldsSummary.worldStages?.[w.worldId] ?? 'WS0') === 'WS5'
  ).length;

  return (
    <div className="v13-grid" data-testid="v13-page-world-hub">
      <div className="v13-card">
        <h3>六大独立重构世界（72h 独立离线）</h3>
        <div style={{ fontSize: '0.84rem', lineHeight: 1.65 }}>
          <div>当前主重构世界：{vm.worldsSummary.activeWorldId ?? '未选定'} · 已完成重构：{completedCount} / 6</div>
          <div>挂机产出槽位：{vm.worldsSummary.passiveWorldIds.length} / {vm.worldsSummary.maxPassiveWorlds}</div>
          <div>常规离线保持 {vm.worldsSummary.ordinaryOfflineCapHours}h · 独立世界离线 {vm.worldsSummary.worldOfflineCapHours}h</div>
          <div>
            仓库待领：{pendingEntries.length > 0 ? pendingEntries.map(([k, v]) => `${k}:${v}`).join(' · ') : '暂无待领产出'}
          </div>
          <div data-testid="v13-origin-reserve-status" style={{ marginTop: 4, opacity: 0.92 }}>
            原初新界稀缺储备保护（V13_ORIGIN_RECONSTRUCTION_RESERVE）：
            {vm.worldsSummary.originReserveActive
              ? '生效中（保护 RW06 启动稀缺资源：世界之心 4 / 超脱印记 8；RW06 启动支付完成后自动解除）'
              : '已解除（RW06 启动已支付或处于非 Q12 阶段）'}
          </div>
          {readOnlyPreview && <div style={{ opacity: 0.78 }}>（只读预览：世界建设、演化与终局抉择需对应权限）</div>}
        </div>

        <div
          style={{ marginTop: 10, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8 }}
          data-testid="v13-six-worlds-grid"
        >
          {V13_SIX_RECONSTRUCTED_WORLDS.map((w) => {
            const ws = vm.worldsSummary.worldStages?.[w.worldId] ?? 'WS0';
            const wl = vm.worldsSummary.worldEvolutionLevels?.[w.worldId] ?? 0;
            const mult = wl >= 1 ? (V13_WL_OUTPUT_MULTIPLIERS[wl as keyof typeof V13_WL_OUTPUT_MULTIPLIERS] ?? 1.0) : 0;
            const mech = CH10_WORLD_MECHANICS.find((m) => m.worldId === w.worldId);
            const boss = CH10_WORLD_BOSSES.find((b) => b.worldId === w.worldId);
            const tech = CH10_WORLD_EXCLUSIVE_TECHNIQUES.find((t) => t.worldId === w.worldId);
            const started = (vm.worldsSummary.worldStartupPaidIds ?? []).includes(w.worldId);
            const ind = vm.worldsSummary.worldIndicators?.[w.worldId] ?? {
              stability: 0,
              prosperity: 0,
              daoIntegrity: 0,
              causalOrder: 0,
              lifeEvolution: 0,
            };
            const nextAction =
              V13_WORLD_DEVELOPMENT_ACTIONS.find((a) => (ind[a.targetIndicator] ?? 0) < 100)?.actionType ??
              'WORLD_INVESTIGATION';
            const isPassive = vm.worldsSummary.passiveWorldIds.includes(w.worldId);
            const yieldText = Object.entries(w.baseDailyYield)
              .map(([k, v]) => `${k} ${v}${wl >= 1 ? `×${mult.toFixed(2)}` : ''}/日`)
              .join(' + ');

            return (
              <div
                key={w.worldId}
                data-testid={`v13-world-card-${w.worldId}`}
                style={{
                  border: '1px solid rgba(255,255,255,0.14)',
                  borderRadius: 8,
                  padding: 8,
                  fontSize: '0.78rem',
                  lineHeight: 1.55,
                }}
              >
                <div style={{ fontWeight: 600 }}>
                  {w.worldId} · {w.name} {started ? '（已启动）' : '（未启动）'}
                </div>
                <div>
                  阶段：{ws} · 演化：WL{wl} {wl >= 1 ? `(${mult.toFixed(2)}x)` : '(未激活)'}
                </div>
                <div>
                  五维：{ind.stability}/{ind.prosperity}/{ind.daoIntegrity}/{ind.causalOrder}/{ind.lifeEvolution}
                </div>
                {mech && <div>核心机制：{mech.corePillars.join(' / ')}</div>}
                {boss && <div>守界 Boss：{boss.bossId} {boss.name}</div>}
                <div>日产出：{yieldText}</div>
                {tech && <div>专属功法：{tech.displayName}（{tech.techniqueId}）</div>}
                <div style={{ marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  <button
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-start-${w.worldId}`}
                    onClick={() =>
                      onDispatchAction({
                        type: 'START_RECONSTRUCTED_WORLD',
                        worldId: w.worldId,
                        txId: `tx_ui_rw_start_${w.worldId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    启动
                  </button>
                  <button
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-develop-${w.worldId}`}
                    onClick={() =>
                      onDispatchAction({
                        type: 'DEVELOP_RECONSTRUCTED_WORLD',
                        worldId: w.worldId,
                        actionType: nextAction,
                        txId: `tx_ui_rw_dev_${w.worldId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                        timestamp: Date.now(),
                      })
                    }
                  >
                    建设
                  </button>
                  <button
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-boss-${w.worldId}`}
                    onClick={() => {
                      const g7 = V13_FROZEN_SEVEN_TIER_BENCHMARKS.find((b) => b.tier === 'G7')!;
                      const profile = buildV13CombatProfileForPreset('BP-01', {
                        realmStage: 'T12',
                        baseLegacyDps: g7.rawDps,
                        maxHp: g7.sheetHp,
                        def: g7.sheetDef,
                        daoLevel: 10,
                        fusionTier: 3,
                        authorityLevel: 5,
                      });
                      onDispatchAction({
                        type: 'CHALLENGE_WORLD_BOSS',
                        worldId: w.worldId,
                        profile,
                        txId: `tx_ui_rw_boss_${w.worldId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                        timestamp: Date.now(),
                      });
                    }}
                  >
                    守界Boss
                  </button>
                  <button
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-evolve-${w.worldId}`}
                    onClick={() =>
                      onDispatchAction({
                        type: 'EVOLVE_RECONSTRUCTED_WORLD',
                        worldId: w.worldId,
                        txId: `tx_ui_rw_evo_${w.worldId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                        nowMs: Date.now(),
                      })
                    }
                  >
                    演化
                  </button>
                  <button
                    type="button"
                    className="v13-btn"
                    data-testid={`v13-btn-passive-${w.worldId}`}
                    onClick={() => {
                      const nextSlots = isPassive
                        ? vm.worldsSummary.passiveWorldIds.filter((id) => id !== w.worldId)
                        : [...vm.worldsSummary.passiveWorldIds, w.worldId];
                      onDispatchAction({
                        type: 'SET_PASSIVE_WORLD_SLOTS',
                        worldIds: nextSlots,
                        nowMs: Date.now(),
                        txId: `tx_ui_rw_passive_${w.worldId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                      });
                    }}
                  >
                    {isPassive ? '移出挂机' : '加入挂机'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <button
            type="button"
            className="v13-btn"
            data-testid="v13-btn-develop-world"
            onClick={() =>
              onDispatchAction({
                type: 'DEVELOP_RECONSTRUCTED_WORLD',
                worldId: 'RW01',
                actionType: 'WORLD_INVESTIGATION',
                txId: `tx_ui_rw_dev_${Date.now()}`,
                timestamp: Date.now(),
              })
            }
          >
            建设 RW01
          </button>
          <button
            type="button"
            className="v13-btn"
            data-testid="v13-btn-evolve-world"
            onClick={() =>
              onDispatchAction({
                type: 'EVOLVE_RECONSTRUCTED_WORLD',
                worldId: 'RW01',
                txId: `tx_ui_rw_evo_${Date.now()}`,
                nowMs: Date.now(),
              })
            }
          >
            演化 RW01
          </button>
          <button
            type="button"
            className="v13-btn"
            data-testid="v13-btn-set-passive-worlds"
            onClick={() =>
              onDispatchAction({
                type: 'SET_PASSIVE_WORLD_SLOTS',
                worldIds: ['RW01'],
                nowMs: Date.now(),
                txId: `tx_ui_rw_slots_${Date.now()}`,
              })
            }
          >
            配置挂机槽位
          </button>
          <button
            type="button"
            className="v13-btn"
            data-testid="v13-btn-claim-warehouse"
            onClick={() =>
              onDispatchAction({
                type: 'CLAIM_WORLD_WAREHOUSE',
                nowMs: Date.now(),
                txId: `tx_ui_claim_${Date.now()}`,
              })
            }
          >
            领取独立世界仓库产出
          </button>
        </div>
      </div>

      <div className="v13-card">
        <h3>三大终局手动抉择 · 诸世中枢（XIII-32）</h3>
        <div style={{ fontSize: '0.84rem', lineHeight: 1.65 }}>
          <div>最高结局：{vm.endingsSummary.highestEnding ?? '未抉择'}</div>
          <div>中枢权限阶位：{vm.endingsSummary.hubXiii32Tier}</div>
          <div style={{ opacity: 0.8 }}>系统严禁自动选择结局，所有结局均需玩家手动点击确认。</div>
        </div>

        {vm.endingsSummary.eternalLongevityChecks && vm.endingsSummary.eternalLongevityChecks.length > 0 && (
          <div
            style={{ marginTop: 8, fontSize: '0.76rem', lineHeight: 1.5 }}
            data-testid="v13-eternal-longevity-checklist"
          >
            <div style={{ fontWeight: 600, marginBottom: 4 }}>万古长生前置核验清单（E01–E10）：</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              {vm.endingsSummary.eternalLongevityChecks.map((chk) => (
                <span key={chk.code} className="v13-badge" title={chk.reason}>
                  {chk.satisfied ? '✓' : '✗'} {chk.code}
                </span>
              ))}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
          {ENDINGS.map((e) => {
            const eligible =
              e.id === 'eternal_guardian'
                ? vm.endingsSummary.guardianEligible
                : e.id === 'transcend_all_worlds'
                ? vm.endingsSummary.trueEndingEligible
                : vm.endingsSummary.hiddenEndingEligible;
            return (
              <button
                key={e.id}
                type="button"
                className="v13-btn"
                data-testid={`v13-btn-ending-${e.id}`}
                disabled={!eligible}
                onClick={() =>
                  onDispatchAction({
                    type: 'SELECT_ENDING',
                    endingId: e.id,
                    playerConfirmedSelection: true,
                    txId: `tx_ui_ending_${e.id}_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                手动确认：{e.label} {eligible ? '（已达标）' : '（未达标）'}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
