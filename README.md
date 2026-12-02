# OrhanScan — Smart Arbitrage Scanner

OrhanScan is an odds-comparison project for SportMarket and eTopaz. The current repository contains a responsive React dashboard and a **manual demo calculator**.

## Current status

- Responsive dark dashboard with OrhanScan branding.
- Editable sample 1X2 odds for two bookmakers.
- Basic stake allocation and minimum-payout calculation for mutually exclusive 1X2 outcomes.
- Clear demo labels: no live bookmaker feed is connected.
- No automatic bet placement.

## Run locally

```bash
npm install
npm run dev
```

## Important calculation and safety notes

The demo calculator assumes the three 1X2 outcomes (home win, draw, away win) are mutually exclusive, exhaustive, and settled under identical rules. It selects the best entered price for each outcome and allocates stakes proportionally to inverse odds.

This is not sufficient for overlapping markets such as double chance, totals with different lines, or markets with differing push/void and extra-time rules. Those require explicit outcome-state enumeration and settlement modelling before an opportunity can be marked valid.

Live odds are not implemented. A future backend must use authorized, terms-compliant data access, record timestamps, flag stale/suspended/unverified prices, and never bypass CAPTCHA, MFA, anti-bot protections, or access controls. Manual odds import should remain available if automated access is not permitted.

A calculated arbitrage is not guaranteed profit: odds can move, bets can be limited or rejected, and both sides may not be accepted. The app is analysis-only and does not place bets.
