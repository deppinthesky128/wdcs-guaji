import React from 'react';
import {
  Volume13State,
  V13HostDomainAction,
  V13_CAUSAL_BRANCHES,
  V13_CAUSAL_ALL_NODES,
  CH4_OPEN_CAUSAL_BRANCH_IDS,
} from '../../../game/volume13';

interface Props {
  readonly state: Volume13State;
  readonly readOnlyPreview?: boolean;
  readonly onDispatchAction: (action: V13HostDomainAction) => void;
}

export const V13CausalTreePage: React.FC<Props> = ({ state, readOnlyPreview, onDispatchAction }) => {
  const unlockedNodes = state.causalTree.unlockedNodeIds ?? [];
  const formalChoices = state.causalTree.formalChoices ?? {};
  const projections = Object.values(state.causalTree.projectionExploredChoices ?? {}).flat();

  return (
    <div className="v13-grid" data-testid="v13-page-causal-tree">
      <div className="v13-card" style={{ gridColumn: '1 / -1' }}>
        <h3>因果树与世界态（含虚无界态与 ANCHOR-03 · CT-B06/07 仍待后续章节解锁）</h3>
        <div style={{ fontSize: '0.86rem', lineHeight: 1.7 }}>
          <div>当前世界态：{state.worldExploration.currentWorldState} · 岁月锚点 ANCHOR-01：L{state.worldExploration.anchorLevels?.['ANCHOR-01'] ?? 0} · 因果锚点 ANCHOR-02：L{state.worldExploration.anchorLevels?.['ANCHOR-02'] ?? 0} · 虚无锚点 ANCHOR-03：L{state.worldExploration.anchorLevels?.['ANCHOR-03'] ?? 0}</div>
          <div>已解锁因果节点：{unlockedNodes.length} / 84 · 正式因果抉择：{Object.keys(formalChoices).length} · 已观替代投影：{projections.length} · 已领因果传承：{state.causalTree.claimedInheritances?.length ?? 0}</div>
          <div style={{ opacity: 0.82 }}>说明：因果树 84 个逻辑节点独立计入因果树进度，不计入正式探索节点预算；正式抉择仅限在线手动确认，首次抉择不可撤销，替代投影零重复永久奖励。</div>
          {readOnlyPreview && <div style={{ opacity: 0.78 }}>（只读预览：执行写入操作将由领域权限机校验）</div>}
        </div>
        <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          <button
            type="button"
            className="v13-btn"
            data-testid="v13-btn-switch-world-state"
            onClick={() =>
              onDispatchAction({
                type: 'SWITCH_WORLD_STATE',
                targetWorldState:
                  state.worldExploration.currentWorldState === 'present' ? 'past' : 'present',
                txId: `tx_ui_ws_${Date.now()}`,
                timestamp: Date.now(),
              })
            }
          >
            切换世界态
          </button>
          <button
            type="button"
            className="v13-btn"
            data-testid="v13-btn-grow-anchor"
            onClick={() =>
              onDispatchAction({
                type: 'GROW_ANCHOR',
                anchorId: 'ANCHOR-01',
                txId: `tx_ui_anchor_${Date.now()}`,
                timestamp: Date.now(),
              })
            }
          >
            强化锚点 ANCHOR-01
          </button>
          <button
            type="button"
            className="v13-btn"
            data-testid="v13-btn-grow-anchor-02"
            onClick={() =>
              onDispatchAction({
                type: 'GROW_ANCHOR',
                anchorId: 'ANCHOR-02',
                txId: `tx_ui_anchor02_${Date.now()}`,
                timestamp: Date.now(),
              })
            }
          >
            强化因果锚点 ANCHOR-02 (Q4 · 80道源+3因果碎片)
          </button>
          <button
            type="button"
            className="v13-btn"
            data-testid="v13-btn-grow-anchor-03"
            onClick={() =>
              onDispatchAction({
                type: 'GROW_ANCHOR',
                anchorId: 'ANCHOR-03',
                txId: `tx_ui_anchor03_${Date.now()}`,
                timestamp: Date.now(),
              })
            }
          >
            强化虚无锚点 ANCHOR-03 (Q8 · 120道源+5虚无精华)
          </button>
          <button
            type="button"
            className="v13-btn"
            data-testid="v13-btn-causal-branch"
            onClick={() =>
              onDispatchAction({
                type: 'CHOOSE_CAUSAL_BRANCH',
                branchId: 'CT-B01',
                nodeId: 'CT-B01-N01',
                txId: `tx_ui_causal_${Date.now()}`,
                timestamp: Date.now(),
              })
            }
          >
            解锁因果起点 CT-B01-N01
          </button>
        </div>
      </div>

      {V13_CAUSAL_BRANCHES.map((branch) => {
        const isOpenInCh4 = (CH4_OPEN_CAUSAL_BRANCH_IDS as readonly string[]).includes(branch.branchId);
        const branchNodes = V13_CAUSAL_ALL_NODES.filter((n) => n.branchId === branch.branchId);
        const doneCount = branchNodes.filter((n) => unlockedNodes.includes(n.nodeId)).length;
        const chosenId = formalChoices[branch.branchId];
        const nextNode = branchNodes.find((n) => {
          if (unlockedNodes.includes(n.nodeId)) return false;
          if (n.role === 'CHOICE' && chosenId && chosenId !== n.nodeId) return false;
          if (n.role === 'OUTCOME' && (!chosenId || n.pairedChoiceNodeId !== chosenId)) return false;
          return true;
        });
        const altChoiceNode = chosenId
          ? branchNodes.find((n) => n.role === 'CHOICE' && n.nodeId !== chosenId)
          : undefined;
        const altExplored = altChoiceNode ? projections.includes(altChoiceNode.nodeId) : false;

        return (
          <div
            key={branch.branchId}
            className="v13-card"
            data-testid={`v13-causal-branch-${branch.branchId}`}
          >
            <h4>
              {branch.branchId} · {branch.name} [{isOpenInCh4 ? `开放(${branch.requiredPermission})` : `待后续解锁(${branch.requiredPermission})`}]
            </h4>
            <div style={{ fontSize: '0.82rem', lineHeight: 1.6 }}>
              <div>节点进度：{doneCount} / {branchNodes.length}</div>
              <div>正式抉择：{chosenId ?? '尚未确认（首次抉择不可撤销）'}</div>
              <div>替代投影：{altExplored ? `已观(${altChoiceNode?.nodeId} · 零重复奖励)` : '未查看'}</div>
            </div>
            <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {nextNode && (
                <button
                  type="button"
                  className="v13-btn"
                  data-testid={`v13-btn-causal-advance-${branch.branchId}`}
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH3_ADVANCE_CAUSAL_NODE',
                      branchId: branch.branchId,
                      nodeId: nextNode.nodeId,
                      txId: `tx_ui_ct_${nextNode.nodeId}_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  {nextNode.role === 'CHOICE' ? `在线确认抉择 ${nextNode.nodeId}` : `推进 ${nextNode.nodeId} (${nextNode.role})`}
                </button>
              )}
              {altChoiceNode && (
                <button
                  type="button"
                  className="v13-btn"
                  data-testid={`v13-btn-causal-projection-${branch.branchId}`}
                  disabled={altExplored}
                  onClick={() =>
                    onDispatchAction({
                      type: 'CH3_EXPLORE_CAUSAL_PROJECTION',
                      branchId: branch.branchId,
                      alternativeChoiceNodeId: altChoiceNode.nodeId,
                      txId: `tx_ui_ct_proj_${altChoiceNode.nodeId}_${Date.now()}`,
                      timestamp: Date.now(),
                    })
                  }
                >
                  {altExplored ? '已观替代投影' : `查看替代投影 ${altChoiceNode.nodeId}`}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
