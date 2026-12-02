import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { BrowserSource } from './connectors/browserSource.js';
import { scanEvents } from './engine.js';

const app = express();
app.use(cors({ origin: process.env.APP_ORIGIN?.split(',') ?? true }));
app.use(express.json({ limit: '1mb' }));

const profile = path.resolve(process.env.BROWSER_DATA_DIR ?? './data/browser-profile');
const sources = {
  sportmarket: new BrowserSource({
    name: 'SportMarket',
    url: process.env.SPORTMARKET_URL,
    profileDir: path.join(profile, 'sportmarket'),
    oddsSelector: process.env.SPORTMARKET_ODDS_SELECTOR,
    eventSelector: process.env.SPORTMARKET_EVENT_SELECTOR,
    marketSelector: process.env.SPORTMARKET_MARKET_SELECTOR
  }),
  etopaz: new BrowserSource({
    name: 'eTopaz',
    url: process.env.ETOPAZ_URL,
    profileDir: path.join(profile, 'etopaz'),
    oddsSelector: process.env.ETOPAZ_ODDS_SELECTOR,
    eventSelector: process.env.ETOPAZ_EVENT_SELECTOR,
    marketSelector: process.env.ETOPAZ_MARKET_SELECTOR
  })
};
const snapshots = {};
const errors = {};
const eventsFile = path.join(profile, 'normalized-events.json');
fs.mkdirSync(profile, { recursive: true });
let normalizedEvents = [];
try { normalizedEvents = JSON.parse(fs.readFileSync(eventsFile, 'utf8')); } catch { normalizedEvents = []; }
const maxOddsAgeMs = Math.max(5000, Number(process.env.MAX_ODDS_AGE_MS ?? 30000));

app.use('/api', (req, res, next) => {
  if (req.method === 'GET' || req.method === 'HEAD' || req.path === '/health') return next();
  const expected = process.env.ADMIN_API_TOKEN;
  if (!expected) return res.status(503).json({ error: 'ADMIN_API_TOKEN is not configured; write endpoints are disabled.' });
  const supplied = req.get('authorization')?.replace(/^Bearer\\s+/i, '');
  if (!supplied || supplied.length !== expected.length || ![...supplied].reduce((ok, ch, i) => ok & (ch.charCodeAt(0) === expected.charCodeAt(i)), 1)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
});
const appState = { startedAt: new Date().toISOString(), lastScanAt: null };

app.get('/api/health', (_req, res) => res.json({ ok: true, app: 'OrhanScan', version: '0.3.0', ...appState }));
app.get('/api/sources', (_req, res) => res.json(Object.values(sources).map(source => source.status())));
app.get('/api/odds', (_req, res) => res.json({
  sources: Object.keys(snapshots).map(key => snapshots[key]),
  errors,
  disclaimer: 'Source rows are raw observations. They are not verified or match-normalized until an explicit mapper validates event, market, selection and settlement rules.'
}));
app.get('/api/events', (_req, res) => res.json({ count: normalizedEvents.length, events: normalizedEvents }));
app.post('/api/events', (req, res) => {
  const incoming = req.body?.events;
  if (!Array.isArray(incoming) || incoming.length > 500) return res.status(400).json({ error: 'events must be an array with at most 500 entries' });
  const now = Date.now();
  for (const event of incoming) {
    if (!event.eventId || !event.name || !event.settlementKey || !Array.isArray(event.states) || !event.states.length || !Array.isArray(event.bets)) {
      return res.status(400).json({ error: 'Each event requires eventId, name, settlementKey, states and bets' });
    }
    if (!event.observedAt || !Number.isFinite(Date.parse(event.observedAt)) || Math.abs(now - Date.parse(event.observedAt)) > maxOddsAgeMs) {
      return res.status(400).json({ error: 'Every event must have a fresh observedAt timestamp within MAX_ODDS_AGE_MS' });
    }
    if (event.bets.some(b => !b.bookmaker || !b.selection || !b.observedAt || !Number.isFinite(Date.parse(b.observedAt)) || Math.abs(now - Date.parse(b.observedAt)) > maxOddsAgeMs || b.verified !== true)) {
      return res.status(400).json({ error: 'Every bet must have bookmaker, selection, fresh observedAt and verified=true' });
    }
  }
  normalizedEvents = incoming;
  fs.writeFileSync(eventsFile, JSON.stringify(normalizedEvents, null, 2), { mode: 0o600 });
  appState.lastScanAt = new Date().toISOString();
  const opportunities = scanEvents(normalizedEvents);
  res.json({ accepted: normalizedEvents.length, opportunities: opportunities.length, results: opportunities });
});
app.get('/api/opportunities', (_req, res) => {
  const opportunities = scanEvents(normalizedEvents);
  res.json({ generatedAt: new Date().toISOString(), count: opportunities.length, opportunities });
});

app.post('/api/sources/:source/connect', async (req, res) => {
  const source = sources[req.params.source];
  if (!source) return res.status(404).json({ error: 'Unknown source' });
  try {
    const status = await source.connect();
    res.json({ ok: true, status, message: 'Browser opened. Complete any normal sign-in manually in the browser session; do not share passwords with this API.' });
  } catch (error) {
    errors[req.params.source] = error.message;
    res.status(502).json({ error: error.message });
  }
});

app.post('/api/sources/:source/scan', async (req, res) => {
  const source = sources[req.params.source];
  if (!source) return res.status(404).json({ error: 'Unknown source' });
  try {
    const snapshot = await source.snapshot();
    snapshots[req.params.source] = snapshot;
    errors[req.params.source] = null;
    appState.lastScanAt = new Date().toISOString();
    res.json(snapshot);
  } catch (error) {
    errors[req.params.source] = error.message;
    res.status(422).json({ error: error.message, status: source.status() });
  }
});

app.post('/api/scan', async (_req, res) => {
  const results = {};
  for (const [key, source] of Object.entries(sources)) {
    try {
      results[key] = await source.snapshot();
      snapshots[key] = results[key];
      errors[key] = null;
    } catch (error) {
      errors[key] = error.message;
      results[key] = { error: error.message };
    }
  }
  appState.lastScanAt = new Date().toISOString();
  res.json({ scannedAt: appState.lastScanAt, results, opportunities: scanEvents(normalizedEvents) });
});

app.post('/api/engine/preview', (req, res) => {
  const { scanEvents: events } = req.body ?? {};
  if (!Array.isArray(events)) return res.status(400).json({ error: 'scanEvents must be an array' });
  res.json({ opportunities: scanEventsFn(events) });
});
function scanEventsFn(events) { return scanEvents(events); }

const port = Number(process.env.PORT ?? 8787);
const pollMs = Math.max(5000, Number(process.env.POLL_INTERVAL_MS ?? 15000));
setInterval(async () => {
  for (const [key, source] of Object.entries(sources)) {
    if (!source.status().connected) continue;
    try {
      const snapshot = await source.snapshot();
      snapshots[key] = snapshot;
      errors[key] = null;
      appState.lastScanAt = new Date().toISOString();
    } catch (error) {
      errors[key] = error.message;
    }
  }
}, pollMs);

app.listen(port, process.env.HOST ?? '0.0.0.0', () => {
  console.log(`OrhanScan API listening on :${port}`);
});