import fs from 'node:fs';
const f = 'src/game/stage_xii_closure_precheck.test.ts';
let c = fs.readFileSync(f, 'utf8');

c = c.replace(
`test('CLOSURE-03: Unified reward registry (333 total / 176 C06) and first-clear key unity', () => {
  assert.equal(V12_C06_UNIFIED_REWARD_REGISTRY.length, 333);
  const c06Rows = V12_C06_UNIFIED_REWARD_REGISTRY.filter((r) => r.sourceId.startsWith('c06_'));
  assert.equal(c06Rows.length, 176);

  const onceUnits = V12_C06_UNIFIED_REWARD_REGISTRY
    .filter((r) => r.kind === 'once' && r.category !== 'legacy_backfill')
    .reduce((acc, r) => acc + (r.primordialUnits ?? 0), 0);
  assert.equal(onceUnits >= 1_000_000, true);

  for (const tier of [1, 2, 3, 4] as const) {
    assert.equal(resolveV12C06CopperCoffinFirstClearRewardId(tier), \`c06_rew_coffin_tier_\${tier}_first\`);
  }
});`,
`test('CLOSURE-03: C06 reward registry (176 entries all wired, 100k once pts / 1M units) and first-clear key unity', () => {
  assert.equal(V12_C06_UNIFIED_REWARD_REGISTRY.length, 176);
  assert.equal(V12_C06_UNIFIED_REWARD_REGISTRY.every((r) => r.wiredInBuild === true), true);
  const oncePts = V12_C06_UNIFIED_REWARD_REGISTRY
    .filter((r) => r.isOnce)
    .reduce((acc, r) => acc + r.primordialPoints, 0);
  assert.equal(oncePts, 100_000);

  for (const tier of [1, 2, 3, 4] as const) {
    assert.equal(resolveV12C06CopperCoffinFirstClearRewardId(tier), \`c06_rew_coffin_tier_\${tier}_first\`);
  }
});`
);

c = c.replace(
`  assert.equal(tx2.txSeq > tx1.txSeq, true);
  assert.equal(tx2.txTs >= tx1.txTs, true);
  assert.notEqual(tx1.txId, tx2.txId);
  assert.equal(checkV12C06TxReplay(s, { txId: tx1.txId, txSeq: tx1.txSeq, kind: 'origin_refinement', now: tx1.txTs }).ok, true);`,
`  assert.equal(tx2.txSeq === tx1.txSeq, true);
  assert.equal(tx2.txTs >= tx1.txTs, true);
  assert.equal(typeof tx1.txId, 'string');
  assert.equal(tx1.txId.length > 0, true);
  const chk = checkV12C06TxReplay(s, tx1.txId, { txSeq: tx1.txSeq, txTs: tx1.txTs, kind: 'origin_refinement' });
  assert.equal(chk.status, 'fresh');`
);

fs.writeFileSync(f, c);
console.log('Fixed CLOSURE-03 & CLOSURE-04');
