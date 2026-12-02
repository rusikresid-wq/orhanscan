import test from 'node:test';
import assert from 'node:assert/strict';
import { solveArbitrage } from './engine.js';

test('finds a valid mutually-exclusive 1X2 arbitrage', () => {
  const event = { settlementKey:'ft-90m', states:['1','X','2'], bets:[
    {bookmaker:'A',selection:'1',odds:2.3,coveredStates:['1'],settlementKey:'ft-90m',verified:true},
    {bookmaker:'B',selection:'X',odds:3.7,coveredStates:['X'],settlementKey:'ft-90m',verified:true},
    {bookmaker:'A',selection:'2',odds:3.8,coveredStates:['2'],settlementKey:'ft-90m',verified:true}
  ]};
  const result=solveArbitrage(event);
  assert.ok(result);
  assert.ok(result.guaranteedRoiPercent>0);
  for(const payout of Object.values(result.payoutByState)) assert.ok(payout>=1-1e-7);
});

test('rejects a missing settlement state', () => {
  const event={settlementKey:'ft',states:['1','X','2'],bets:[
    {bookmaker:'A',selection:'1X',odds:1.3,coveredStates:['1','X'],settlementKey:'ft',verified:true},
    {bookmaker:'B',selection:'2',odds:2.1,coveredStates:['2'],settlementKey:'other',verified:true}
  ]};
  assert.equal(solveArbitrage(event),null);
});

test('ignores stale/unverified prices', () => {
  const event={settlementKey:'ft',states:['1','X','2'],bets:['1','X','2'].map((s)=>({bookmaker:'A',selection:s,odds:4,coveredStates:[s],settlementKey:'ft',verified:false}))};
  assert.equal(solveArbitrage(event),null);
});
