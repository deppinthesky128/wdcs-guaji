import React, { useState } from 'react';
import {
  Volume13State,
  V13UiViewModel,
  V13HostDomainAction,
  V13_NINE_DAOS,
  V13_DAO_TRIAL_DESCRIPTORS,
  V13_OFFICIAL_BUILD_PRESETS,
  V13_BASIC_FUSIONS,
  V13_ADVANCED_FUSIONS,
  evaluateCh4PresetAvailability,
  previewV13DaoBuildEffects,
} from '../../../game/volume13';

interface Props {
  readonly state: Volume13State;
  readonly vm: V13UiViewModel;
  readonly readOnlyPreview?: boolean;
  readonly onDispatchAction: (action: V13HostDomainAction) => void;
}

export const V13DaoHallPage: React.FC<Props> = ({ state, vm, readOnlyPreview, onDispatchAction }) => {
  const activeBuild = state.daosAndFusions.activeBuild ?? { primaryDaoId: null, secondaryDaoIds: [], fusionId: null };
  const preview = previewV13DaoBuildEffects(state);
  const [selectedPrimary, setSelectedPrimary] = useState<string>(activeBuild.primaryDaoId ?? 'DAO-01');
  const [selectedSec1, setSelectedSec1] = useState<string>(activeBuild.secondaryDaoIds[0] ?? 'DAO-03');
  const [selectedSec2, setSelectedSec2] = useState<string>(activeBuild.secondaryDaoIds[1] ?? 'DAO-05');
  const [selectedFusion, setSelectedFusion] = useState<string>(activeBuild.fusionId ?? '');

  return (
    <div className="v13-grid" data-testid="v13-page-dao-hall">
      <div className="v13-card" style={{ gridColumn: '1 / -1' }}>
        <h3>九大道演化与主副构筑（第四篇「大道尽头」· 1主100% + 2副35% + 1融合）</h3>
        <div style={{ fontSize: '0.86rem', lineHeight: 1.7 }}>
          <div>已激活大道数：{Object.values(state.daosAndFusions.daoLevels).filter((v) => v > 0).length} / 9 · 当前构筑加成：+{preview.totalPrimaryStatBonusPct}%</div>
          <div>当前主道：{activeBuild.primaryDaoId ?? '未装配'} (100%) · 副道：{activeBuild.secondaryDaoIds.join(' / ') || '未装配'} (35%×2) · 激活融合：{activeBuild.fusionId ?? '无'}</div>
          <div>已解锁基础融合：{state.daosAndFusions.unlockedBasicFusions.length} / {V13_BASIC_FUSIONS.length} · 已解锁高阶融合：{state.daosAndFusions.unlockedAdvancedFusions.length} / {V13_ADVANCED_FUSIONS.length}</div>
          <div>构筑预设数：{V13_OFFICIAL_BUILD_PRESETS.length}（六大官方流派） · 生道(DAO-02)无额外税负 · 死道(DAO-03)≤25%血+25%伤/30%抑疗上限</div>
          {readOnlyPreview && <div style={{ opacity: 0.78 }}>（只读预览：大道升级与融合研究需 Q6 权限）</div>}
        </div>
        <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <button
            type="button"
            className="v13-btn"
            data-testid="v13-btn-upgrade-dao"
            onClick={() =>
              onDispatchAction({
                type: 'UNLOCK_OR_UPGRADE_DAO',
                daoId: 'DAO-01',
                txId: `tx_ui_dao_${Date.now()}`,
                timestamp: Date.now(),
              })
            }
          >
            演化力之大道 (DAO-01)
          </button>
          <button
            type="button"
            className="v13-btn"
            data-testid="v13-btn-switch-preset"
            onClick={() =>
              onDispatchAction({
                type: 'SWITCH_BUILD_PRESET',
                presetId: 'BP-01',
                inCombat: false,
                txId: `tx_ui_bp_${Date.now()}`,
                timestamp: Date.now(),
              })
            }
          >
            切换预设 BP-01
          </button>
          <button
            type="button"
            className="v13-btn"
            data-testid="v13-btn-research-fusion"
            onClick={() =>
              onDispatchAction({
                type: 'RESEARCH_FUSION',
                kind: 'basic',
                daoA: 'DAO-01',
                daoB: 'DAO-03',
                targetTier: 1,
                txId: `tx_ui_fus_${Date.now()}`,
                timestamp: Date.now(),
              })
            }
          >
            研究基础融合 (力·死)
          </button>
        </div>
      </div>

      <div className="v13-card" style={{ gridColumn: '1 / -1' }} data-testid="v13-nine-daos-grid">
        <h3>九大道修习（D0～D10 · 仅9道）</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
          {V13_NINE_DAOS.map((d) => {
            const lv = state.daosAndFusions.daoLevels[d.daoId] ?? 0;
            return (
              <button
                key={d.daoId}
                type="button"
                className="v13-btn"
                data-testid={`v13-btn-ch4-dao-${d.daoId}`}
                onClick={() =>
                  onDispatchAction({
                    type: 'CH4_UPGRADE_DAO',
                    daoId: d.daoId,
                    txId: `tx_ui_ch4_dao_${d.daoId}_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                {d.daoId} {d.name} (D{lv})
              </button>
            );
          })}
        </div>
      </div>

      <div className="v13-card" style={{ gridColumn: '1 / -1' }} data-testid="v13-dao-trials-grid">
        <h3>九大道试炼（DT01～DT09 · 需对应大道 ≥ D8 · D9 晋升前置 · 仅在线实战结算）</h3>
        <div style={{ fontSize: '0.82rem', opacity: 0.85, marginTop: 4 }}>
          已通关试炼：{(state.daosAndFusions.clearedDaoTrials ?? []).length} / 9 · 首通奖励：360 大道本源 + 1 超脱印记（不可重复领取）· 复刷奖励：120 大道本源（按真实战斗时长防重放）
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
          {V13_DAO_TRIAL_DESCRIPTORS.map((t) => {
            const cleared = (state.daosAndFusions.clearedDaoTrials ?? []).includes(t.daoId);
            const daoLv = state.daosAndFusions.daoLevels?.[t.daoId] ?? 0;
            const d8Ready = daoLv >= 8;
            return (
              <button
                key={t.daoId}
                type="button"
                className="v13-btn"
                data-testid={`v13-btn-dao-trial-${t.daoId}`}
                onClick={() =>
                  onDispatchAction({
                    type: 'CHALLENGE_DAO_TRIAL',
                    daoId: t.daoId,
                    isOnlineRealRun: true,
                    txId: `tx_ui_dao_trial_${t.daoId}_${Date.now()}`,
                    timestamp: Date.now(),
                  })
                }
              >
                {t.bossId} {t.daoName}试炼 [{cleared ? '已通关·复刷' : d8Ready ? '挑战' : `需D8(当前D${daoLv})`}]
              </button>
            );
          })}
        </div>
      </div>

      <div className="v13-card" data-testid="v13-dao-build-editor">
        <h3>自定义三槽构筑（非战切换 · 禁止9道全叠）</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, fontSize: '0.82rem', marginTop: 6 }}>
          <label>
            主道：
            <select value={selectedPrimary} onChange={(e) => setSelectedPrimary(e.target.value)} data-testid="v13-select-primary-dao">
              {V13_NINE_DAOS.map((d) => (
                <option key={d.daoId} value={d.daoId}>{d.daoId} {d.name}</option>
              ))}
            </select>
          </label>
          <label>
            副道1：
            <select value={selectedSec1} onChange={(e) => setSelectedSec1(e.target.value)} data-testid="v13-select-sec1-dao">
              {V13_NINE_DAOS.map((d) => (
                <option key={d.daoId} value={d.daoId}>{d.daoId} {d.name}</option>
              ))}
            </select>
          </label>
          <label>
            副道2：
            <select value={selectedSec2} onChange={(e) => setSelectedSec2(e.target.value)} data-testid="v13-select-sec2-dao">
              {V13_NINE_DAOS.map((d) => (
                <option key={d.daoId} value={d.daoId}>{d.daoId} {d.name}</option>
              ))}
            </select>
          </label>
          <label>
            融合位：
            <select value={selectedFusion} onChange={(e) => setSelectedFusion(e.target.value)} data-testid="v13-select-fusion">
              <option value="">无融合</option>
              {state.daosAndFusions.unlockedBasicFusions.map((fid) => (
                <option key={fid} value={fid}>{fid}</option>
              ))}
              {state.daosAndFusions.unlockedAdvancedFusions.map((fid) => (
                <option key={fid} value={fid}>{fid} (进阶)</option>
              ))}
            </select>
          </label>
        </div>
        <div style={{ marginTop: 8 }}>
          <button
            type="button"
            className="v13-btn"
            data-testid="v13-btn-ch4-save-build"
            onClick={() =>
              onDispatchAction({
                type: 'CH4_CONFIGURE_DAO_BUILD',
                build: {
                  primaryDaoId: selectedPrimary,
                  secondaryDaoIds: [selectedSec1, selectedSec2].filter((x, i, a) => x && x !== selectedPrimary && a.indexOf(x) === i).slice(0, 2),
                  fusionId: selectedFusion || null,
                },
                inCombat: false,
                txId: `tx_ui_ch4_build_${Date.now()}`,
                timestamp: Date.now(),
              })
            }
          >
            保存大道构筑
          </button>
        </div>
      </div>

      <div className="v13-card" data-testid="v13-six-build-presets">
        <h3>六大官方构筑预设（BP-01～BP-06）</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6, fontSize: '0.82rem' }}>
          {V13_OFFICIAL_BUILD_PRESETS.map((p) => {
            const avail = evaluateCh4PresetAvailability(state, p.presetId);
            return (
              <div key={p.presetId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span>
                  {p.presetId}「{p.name}」({p.primaryDaoId} + {p.secondaryDaoIds.join('/')}) · [{avail.status}]
                </span>
                <button
                  type="button"
                  className="v13-btn"
                  data-testid={`v13-btn-ch4-preset-${p.presetId}`}
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH4_APPLY_BUILD_PRESET',
                      presetId: p.presetId,
                      equipFusionIfUnlocked: true,
                      inCombat: false,
                      txId: `tx_ui_ch4_preset_${p.presetId}_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  应用 {p.presetId}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="v13-card">
        <h3>宿主 19 槽位装备与双戒规则</h3>
        <div style={{ fontSize: '0.86rem', lineHeight: 1.7 }}>
          <div>宿主装备槽位：{vm.equipmentBridge.hostSlotCount} 槽（含 6 戒位）</div>
          <div>第十三卷主戒共鸣上限：{vm.equipmentBridge.maxActivePrimaryRings} 枚（6 戒全额基础属性）</div>
          <div>E072 实付大道本源：{vm.equipmentBridge.e072ActualPaidDaoOrigin}</div>
        </div>
      </div>
    </div>
  );
};
