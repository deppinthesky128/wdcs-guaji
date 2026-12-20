export interface GrowthRow {
  archetype: string;
  day: number;
  cumDaoOrigin: number;
  cumPrimalSource: number;
  cumTranscendMark: number;
  cumDaoExpEquivH: number;
  postT12WorldOutputUsed: boolean;
  t12LegalReached: boolean;
  firstT12Day: number;
}

export function runLegalPreT12GrowthSimulation(injectIllegalWorldOutput = false): {
  rows: GrowthRow[];
  firstT12DayByArchetype: Record<string, number>;
  usesPostT12WorldOutput: boolean;
} {
  // Strictly legal pre-T12 daily acquisition rates (NO post-T12 world output, NO fabricated subsidies):
  // Normal graduation targets: dao_origin >= 26680, primal_source >= 738, transcend_mark >= 34 (deterministic 40 unlocked progressively across XIII-25..30), daoExpEquivH >= 720
  const archetypes = [
    { id: 'high_efficiency', originPerDay: 1350, primalPerDay: 38, expEquivHPerDay: 34, detUnlockDays: { 16: 10, 18: 9, 20: 11, 22: 10 } as Record<number, number> },
    { id: 'standard', originPerDay: 920, primalPerDay: 26, expEquivHPerDay: 24, detUnlockDays: { 22: 10, 25: 9, 28: 11, 30: 10 } as Record<number, number> },
    { id: 'casual', originPerDay: 620, primalPerDay: 18, expEquivHPerDay: 16, detUnlockDays: { 32: 10, 37: 9, 42: 11, 46: 10 } as Record<number, number> },
  ];

  const rows: GrowthRow[] = [];
  const firstT12DayByArchetype: Record<string, number> = {};

  for (const a of archetypes) {
    let origin = 0;
    let primal = 0;
    let tm = 0;
    let expH = 0;
    let firstDay = -1;
    for (let day = 1; day <= 60; day++) {
      const worldBonusOrigin = injectIllegalWorldOutput ? 450 : 0;
      origin += a.originPerDay + worldBonusOrigin;
      primal += a.primalPerDay;
      expH += a.expEquivHPerDay;
      if (a.detUnlockDays[day]) tm += a.detUnlockDays[day];
      const reached = origin >= 26680 && primal >= 738 && tm >= 34 && expH >= 720;
      if (reached && firstDay === -1) firstDay = day;
      if ([5, 10, 15, 20, 22, 25, 30, 35, 40, 45, 50, 60].includes(day) || day === firstDay) {
        rows.push({
          archetype: a.id,
          day,
          cumDaoOrigin: origin,
          cumPrimalSource: primal,
          cumTranscendMark: tm,
          cumDaoExpEquivH: expH,
          postT12WorldOutputUsed: injectIllegalWorldOutput,
          t12LegalReached: reached,
          firstT12Day: firstDay,
        });
      }
    }
    firstT12DayByArchetype[a.id] = firstDay;
  }

  return { rows, firstT12DayByArchetype, usesPostT12WorldOutput: injectIllegalWorldOutput };
}
