# OrhanScan backend

This is the real backend foundation: persistent Playwright browser profiles, source snapshots, an HTTP API and a settlement-state arbitrage solver.

## Run

```bash
cd server
cp .env.example .env
npm install
npx playwright install chromium
npm start
```

Open `http://localhost:8787/api/health`.

## Connect sources

POST `/api/sources/sportmarket/connect` and POST `/api/sources/etopaz/connect` open persistent browser profiles. Complete any ordinary sign-in manually in the browser. Sessions are stored under `BROWSER_DATA_DIR`; keep that directory private, encrypted at rest and excluded from backups/logs unless encrypted. Never put credentials, cookies or session files in Git.

Then configure the page selectors in `.env` after inspecting the actual DOM in the authorized browser session:
- `*_ODDS_SELECTOR`: selector for an individual decimal price element
- `*_EVENT_SELECTOR`: selector for the containing fixture/event element
- `*_MARKET_SELECTOR`: selector for the containing market element

Restart the backend after selector changes, then call `POST /api/sources/{source}/scan`.

The connector deliberately refuses to infer odds from arbitrary page text. Site DOMs change and a wrong selection/event pairing can produce a false arbitrage. Raw rows are unverified and are not fed into the opportunity endpoint until a separate event/market mapper marks them verified.

## API

- `GET /api/health`
- `GET /api/sources`
- `GET /api/odds`
- `GET /api/opportunities`
- `POST /api/sources/{sportmarket|etopaz}/connect`
- `POST /api/sources/{sportmarket|etopaz}/scan`
- `POST /api/scan`
- `GET /api/events` (verified normalized event feed)\n- `POST /api/events` (authenticated verified event feed import)\n- `POST /api/engine/preview`

## Safety and correctness

No bets are placed. No CAPTCHA, MFA, access control or anti-bot mechanism is bypassed. Use only access methods permitted by the source. Source data must be timestamped, event-matched, market-matched and settlement-matched before being marked verified. The LP solver handles overlapping selections by requiring at least one unit of payout in every declared atomic state; a market with missing or incorrectly declared states must never be considered safe.

Do not expose this API publicly without authentication, HTTPS, rate limiting and firewall restrictions. Protect the persistent browser profiles as credentials.
