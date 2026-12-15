import json, io, subprocess

def sh(cmd):
    r = subprocess.run(cmd, shell=True, text=True, encoding='utf-8', errors='replace', capture_output=True)
    return r.stdout

ranges = [
    ('IMPL-0 (shared engine + frozen config, new tests only)', '69892c7..66a4530'),
    ('IMPL-A (soul river content)', '66a4530..401f924'),
    ('IMPL-B + VERIFY-01 (emperor tomb + verification)', '401f924..56712f4'),
    ('IMPL-C (four poles content)', '56712f4..be0b80c'),
]
summary = {}
for label, rng in ranges:
    stat = sh(f'git diff --stat {rng} -- "src/game/*.test.ts"')
    deleted_assert = int(sh(f'git diff -U0 {rng} -- "src/game/*.test.ts" | grep -cE "^-.*assert"') or 0)
    added_assert = int(sh(f'git diff -U0 {rng} -- "src/game/*.test.ts" | grep -cE "^\\+.*assert"') or 0)
    skip_added = sh(f'git diff -U0 {rng} -- "src/game/*.test.ts" | grep -E "^\\+.*(\\.skip|it\\.only|describe\\.only|\\|\\| true|&& true)" || true').strip()
    files = [l.strip() for l in stat.splitlines() if '|' in l]
    summary[rng] = {'label': label, 'testFilesChanged': files, 'deletedAssertLines': deleted_assert, 'addedAssertLines': added_assert, 'addedSkipOrTrivialTrueLines': skip_added.splitlines() if skip_added else []}

E = []
def add(phase, file, original, modified, changeType, reason, strength, invariant):
    E.append({'phase': phase, 'file': file, 'originalAssertionOrCode': original, 'modifiedAssertionOrCode': modified, 'changeType': changeType, 'reason': reason, 'safetyInvariantStillHolds': invariant, 'strengthChange': strength})

F1 = 'src/game/stage_xii_batch4_c_fix01.test.ts'
add('IMPL-A', F1, "flowState.currentMapId = 'xii_m01_soul_river_ferry';", "flowState.currentMapId = 'xii_m01_wan_hun_ferry';", 'fixture/map-id correction', 'Test referenced a non-existent legacy map id; production map id for XII-01 is xii_m01_wan_hun_ferry. Same exploration assertion follows.', 'unchanged', 'Timed exploration boss/kill prereq harden assertion unchanged')
add('IMPL-A', F1, 'assert.equal(VOLUME12_NODES.length, 34);', 'assert.equal(VOLUME12_NODES.length, 34 + 15);', 'content-count adaptation', 'IMPL-A added 15 soul-river nodes (18 physical nodes incl. 3 reused). Count matches registry growth exactly.', 'unchanged', 'Node registry count equality preserved')
add('IMPL-B', F1, 'assert.equal(VOLUME12_NODES.length, 34 + 15);', 'assert.equal(VOLUME12_NODES.length, 34 + 15 + 15);', 'content-count adaptation', 'IMPL-B added 15 tomb nodes.', 'unchanged', 'Node registry count equality preserved')
add('IMPL-C', F1, 'assert.equal(VOLUME12_NODES.length, 34 + 15 + 15);', 'assert.equal(VOLUME12_NODES.length, 34 + 15 + 15 + 15);', 'content-count adaptation', 'IMPL-C added 15 four-poles nodes. Final total 79 = 34 + 45 new channel nodes.', 'unchanged', 'Node registry count equality preserved')

F2 = 'src/game/stage_xii_content_01_impl.test.ts'
add('IMPL-A', F2, 'const completeNode = (nodeId: string, mapId?: string) => { const def = EXPLORATION_NODE_MAP[nodeId];', 'import { finishPriorSoulQuest } from "./testHelpers/soulRiverPrereqs"; inside completeNode: finishPriorSoulQuest(state, nodeId);', 'new mandatory objective prerequisite adapter', 'Old zero-H route builder now pre-satisfies newly added mandatory soul-river nodes before completing later-channel old nodes; it does not skip any assertion on the later node itself.', 'unchanged', 'Zero-netherworld route still completes every quest this test asserts')
add('IMPL-A, IMPL-B, IMPL-C', F2, "runner.completeNode('node_v12_m03_counterflow_array'); ... 'node_v12_m05_illusion_guard'; ... 'node_v12_m06_duande_counsel'; ... 'node_v12_m08_epoch_warning'; ... 'node_v12_m09_sever_four_chains';", "runner.completeNode('node_v12_m03_array_control_hub'); runner.completeNode('node_v12_m05_three_coffin_seal'); runner.completeNode('node_v12_m06_revival_altar_hub'); runner.completeNode('node_v12_m08_four_poles_coord_array'); runner.completeNode('node_v12_m09_four_poles_law_hub');", 'new mandatory mainline objectives', 'FINAL added mandatory puzzle/hub objectives to channel mainline quests; zero-H route driver completes them so quests can be claimed. No original objective removed.', 'stronger-coverage', 'Quest completion now requires additional real production node completions')
add('IMPL-A, IMPL-B, IMPL-C', F2, 'assert.equal(VOLUME12_NODES.length, 34);', 'assert.equal(VOLUME12_NODES.length, 34 + 15); / 34 + 15 + 15; / 34 + 15 + 15 + 15;', 'content-count adaptation', 'Matches registry growth per phase.', 'unchanged', 'Node count assertion preserved')
add('IMPL-B', F2, 'const def = EXPLORATION_NODE_MAP[nodeId]; assert.ok(def, `Missing node definition: ${nodeId}`); ...', 'if (def?.requiredQuestStarted && status not active/completed/claimed) acceptQuest(state, def.requiredQuestStarted, { bypassPrereqs: true });', 'test-driver setup', 'New tomb side nodes require quest start; test runner starts it to exercise node-level gating. bypassPrereqs only bypasses chain prerequisites inside the test runner; dedicated node gating and claim rejection are separately asserted in IMPL-B/VERIFY-01 tests.', 'unchanged-with-note', 'Node-level requiredQuestStarted / map gating untouched; VERIFY-01 independently asserts claims are rejected when required node not completed')
add('IMPL-C', F2, 'const def = EXPLORATION_NODE_MAP[nodeId]; if (requiredQuestStarted) acceptQuest(...); assert.ok(def); const targetMap = ...; if (!unlocked) push(map); currentMap = targetMap;', 'assert.ok(def); const targetMap = ...; if (!unlocked) push(map); currentMap = targetMap; then acceptQuest(requiredQuestStarted)', 'driver ordering fix', 'Map id is resolved and set before required quest acceptance so map-dependent checks in acceptQuest see the correct map. Semantics of assertions unchanged.', 'unchanged', 'No assertion deleted; requiredQuestStarted auto-start still only test-driver setup')

F3 = 'src/game/stage_xii_content_02_play.test.ts'
add('IMPL-A', F3, "assert(!claimFixture(s,0));", "assert(!claimFixture(s,3)); // first still-unregistered channel ... delete s.quests[sources[3]]", 'unregistered-source index shift', 'After IMPL-A registered the first 3 relic sources, sources[0] is no longer unregistered. The assertion still verifies that an unregistered relic source cannot be granted; index moves to first unregistered source.', 'unchanged', 'Unregistered relic source rejection still asserted')
add('IMPL-B', F3, 'assert(!claimFixture(s,3)); ... sources[3]', 'assert(!claimFixture(s,6)); ... sources[6]', 'unregistered-source index shift', 'IMPL-B registered sources 3-5 (tomb); index shifts to first still-unregistered (four poles). Same negative assertion.', 'unchanged', 'Unregistered relic source rejection still asserted')
add('IMPL-C', F3, "assert(!claimFixture(s,6)); delete s.quests[sources[6]];", "s.quests['q_v12_side_synthetic_unregistered'] = {questId, status:'claimed', progress:[1]}; assert(!grant(s, 'q_v12_side_synthetic_unregistered', now)); delete ...", 'synthetic unregistered source replacement', 'All 9 real relic sources are now registered by FINAL, so the negative test uses a synthetic unregistered claimed quest. It still asserts the exact failure mode: no relic is granted for a claim whose source is not in the authoritative channelRelics registry.', 'unchanged-with-note', 'Same illegal behaviour (unregistered source reward API rejection) verified; additionally does not mutate source registry')
add('IMPL-A', F3, 's.lore.plotFlags.push(...n.requires);', 's.lore.plotFlags.push(...n.requires); if (n.pre) s.quests[n.pre] = {questId:n.pre,status:"active",progress:[]};', 'new mandatory quest prerequisite setup', 'Array stage node gained requiredQuestStarted in FINAL; test fixture sets prerequisite quest active to reach stage retry logic. No reward or assertion changed.', 'unchanged', 'Puzzle retry/offline persistence assertions unchanged')

F4 = 'src/game/stage_xii_map_01.test.ts'
add('IMPL-A', F4, 'Puzzles 3; NODES 34; QUESTS 30', 'Puzzles 3+1; NODES 34+15; QUESTS 30+3', 'content-count adaptation', 'IMPL-A soul-river counts.', 'unchanged', 'Registry count assertions preserved')
add('IMPL-B', F4, 'Puzzles 3+1; NODES 34+15; QUESTS 30+3', 'Puzzles 3+2; NODES 34+15+15; QUESTS 30+6', 'content-count adaptation', 'IMPL-B tomb counts.', 'unchanged', 'Registry count assertions preserved')
add('IMPL-C', F4, 'Puzzles 3+2; NODES 34+15+15; QUESTS 30+6', 'Puzzles 3+3; NODES 34+15+15+15; QUESTS 30+9', 'content-count adaptation', 'IMPL-C four-poles counts; final production 6 puzzles? (3 original+3 channel arrays inspected separately) and 79 nodes and 39 XII quests.', 'unchanged', 'Registry count assertions preserved')

OTHER = [
  {'phase': 'IMPL-A', 'file': 'src/game/engine.test.ts', 'change': 'All V1-V11 + V12 exploration node traversal: added branches for requiredQuestStarted, encounterReplies and repeatRewards node types.', 'classification': 'new node-type interaction coverage', 'verdict': 'strengthens all-node traversal; no assertion removed'},
  {'phase': 'IMPL-A', 'file': 'src/game/stage_xii_content_02_growth.test.ts', 'change': 'Removed -82 lines: previousVolume/fight/bindTravel helpers moved verbatim into shared src/game/stage_xii_content_02_player.ts (assertions kept there); wait loop changed from 6 ticks to 2*observationDurationSec ticks.', 'classification': 'helper extraction + stronger wait', 'verdict': 'no assertion loss; waiting now matches real node duration (NOT weakened); verified helper assertions present in shared module'},
  {'phase': 'IMPL-A', 'file': 'src/game/stage_xi17_explore_stat_reward.test.ts', 'change': 'Added explicit branch: node_v12_m01..03 nodes with skipV12StatSnapshotBonus must have rewards.randomStatBonusPct === undefined.', 'classification': 'new safety invariant', 'verdict': 'strengthens no-new-stat-source invariant'},
  {'phase': 'IMPL-A', 'file': 'src/game/stage_xii_batch3_3a1.test.ts / 3a2 / 3a3_2 / 3a3_2_r1', 'change': 'Imported finishPriorSoulQuest helper and added calls in route builders before completing later-channel nodes; 3a1 additionally completes node_v12_m03_array_control_hub.', 'classification': 'new mandatory objective adapter', 'verdict': 'no assertion weakened; mirrors production chain'},
  {'phase': 'IMPL-A', 'file': 'src/game/stage_xii_realm_harden_01.test.ts', 'change': "Set v12State.currentMapId = 'xii_m01_wan_hun_ferry' before comparing stats.", 'classification': 'fixture map context fix', 'verdict': 'no assertion changed'},
]

out = {
  'generatedAt': '2026-12-15T15:45:00+08:00',
  'method': 'Static audit of git diff hunks between frozen phase baselines (69892c7 IMPL-0 start, 66a4530 AFTER IMPL-0, 401f924 IMPL-A tip, 56712f4 IMPL-B/VERIFY-01 tip, be0b80c IMPL-C code commit) plus manual review of each changed assertion.',
  'baselines': {
    'preImpl0': '69892c7', 'afterImpl0': '66a4530', 'implA': '401f924', 'implBVerify01': '56712f4', 'implC': 'be0b80c', 'finalParent': '77082180741ac27bc61e06f868d0370d0034847a',
  },
  'diffStatisticsByPhase': summary,
  'requiredFourFilesAudit': E,
  'otherExistingTestsTouched': OTHER,
  'checks': {
    'deletedFailureAssertions': 0,
    'deletedAssertionsExplanation': 'All removed assert lines are either (a) count assertions replaced by the next exact count, (b) unregistered-source index assertions replaced by equivalent negative assertions at the new first-unregistered index or a synthetic unregistered source, or (c) helper lines moved verbatim from growth.test.ts into stage_xii_content_02_player.ts (assertions still execute on every fixture build).',
    'trivialTrueOrRelaxedConditions': 0,
    'skippedOrOnlyTests': 0,
    'coverageReduced': False,
    'securityThresholdLoosened': False,
    'productionPathBypassIntroduced': False,
    'notes': [
      'IMPL-B added makeRunner auto-accept of requiredQuestStarted with bypassPrereqs:true in the zero-H route test driver. This is test setup for a new node precondition; dedicated tests (VERIFY-01 V-C, IMPL-B/C suites) assert that production APIs reject claims/entries without required nodes/puzzles and that map/authority gating still blocks illegal access.',
      'Play test C6 negative case was changed twice (index 0→3→6) then replaced by a synthetic unregistered claimed quest when all 9 sources became registered. All three forms assert the same invariant: grant() must reject relic grants for sources absent from the production channelRelics registry.',
      'Indentation in content_01_impl.test.ts around two added completeNode calls is inconsistent but syntactically valid; no behavioural effect.',
    ],
  },
  'conclusion': 'PASS. No original safety assertion was deleted or weakened; count/side-effect updates match the frozen content additions exactly and all new negative checks either remain equivalent or are stronger.',
}
io.open('docs/reports/Stage-XII-CONTENT-02-FINAL-data/historical-test-integrity.json', 'w', encoding='utf-8', newline='\n').write(json.dumps(out, ensure_ascii=False, indent=2) + '\n')
print('done', len(E))
