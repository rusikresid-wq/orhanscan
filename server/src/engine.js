import solver from 'javascript-lp-solver';

/**
 * An event contains atomic settlement states, e.g. football 1X2: ["1","X","2"].
 * Each candidate bet has coveredStates, decimal odds and an exact settlementKey.
 * We minimize the total stake needed to guarantee one unit of payout in every
 * possible state. A candidate is rejected unless every state is covered.
 */
export function solveArbitrage(event) {
  const states = event.states ?? [];
  const bets = (event.bets ?? []).filter(b =>
    b.verified === true &&
    b.suspended !== true &&
    Number.isFinite(Number(b.odds)) &&
    Number(b.odds) > 1 &&
    Array.isArray(b.coveredStates) &&
    b.coveredStates.length > 0 &&
    b.settlementKey === event.settlementKey
  );
  if (!states.length || !bets.length) return null;

  const constraints = Object.fromEntries(states.map((s, i) => [`s${i}`, { min: 1 }]));
  const variables = {};
  bets.forEach((bet, i) => {
    const variable = { cost: 1 };
    for (const state of bet.coveredStates) {
      const stateIndex = states.indexOf(state);
      if (stateIndex >= 0) variable[`s${stateIndex}`] = Number(bet.odds);
    }
    variables[`b${i}`] = variable;
  });

  const result = solver.Solve({
    optimize: 'cost',
    opType: 'min',
    constraints,
    variables,
    ints: Object.fromEntries(bets.map((_, i) => [`b${i}`, 0]))
  });
  if (!result.feasible || !Number.isFinite(result.result) || result.result <= 0) return null;

  const allocations = [];
  bets.forEach((bet, i) => {
    const amount = Number(result[`b${i}`] ?? 0);
    if (amount > 0.000001) allocations.push({
      bookmaker: bet.bookmaker,
      selection: bet.selection,
      odds: Number(bet.odds),
      stakePerUnit: amount,
      coveredStates: bet.coveredStates
    });
  });
  if (!allocations.length) return null;

  const payoutByState = Object.fromEntries(states.map(state => [
    state,
    allocations.reduce((sum, a) => sum + (a.coveredStates.includes(state) ? a.stakePerUnit * a.odds : 0), 0)
  ]));
  const totalStakePerUnit = allocations.reduce((sum, a) => sum + a.stakePerUnit, 0);
  const minimumPayout = Math.min(...Object.values(payoutByState));
  const profitPerUnit = minimumPayout - totalStakePerUnit;
  const roi = profitPerUnit / totalStakePerUnit * 100;
  if (!(profitPerUnit > 0.000001) || !Number.isFinite(roi)) return null;

  return {
    allocations,
    payoutByState,
    totalStakePerUnit,
    minimumPayout,
    profitPerUnit,
    guaranteedRoiPercent: roi
  };
}

export function scanEvents(events) {
  return events.map(event => ({ event, opportunity: solveArbitrage(event) }))
    .filter(row => row.opportunity)
    .sort((a, b) => b.opportunity.guaranteedRoiPercent - a.opportunity.guaranteedRoiPercent);
}