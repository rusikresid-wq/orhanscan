import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const oddsPattern = /^\d{1,3}(?:[.,]\d{1,4})?$/;

export class BrowserSource {
  constructor({ name, url, profileDir, oddsSelector, eventSelector, marketSelector }) {
    Object.assign(this, { name, url, profileDir, oddsSelector, eventSelector, marketSelector });
    this.browserContext = null;
    this.page = null;
    this.lastSnapshot = null;
    this.lastError = 'Not connected';
  }

  async connect() {
    if (!this.url) throw new Error(`${this.name}: source URL is not configured`);
    fs.mkdirSync(path.resolve(this.profileDir), { recursive: true });
    this.browserContext = await chromium.launchPersistentContext(path.resolve(this.profileDir), {
      headless: process.env.BROWSER_HEADLESS !== 'false',
      viewport: { width: 1440, height: 1000 },
      acceptDownloads: false
    });
    this.page = this.browserContext.pages()[0] ?? await this.browserContext.newPage();
    this.page.setDefaultTimeout(12000);
    await this.page.goto(this.url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    this.lastError = null;
    return this.status();
  }

  async snapshot() {
    if (!this.page) throw new Error(`${this.name}: browser is not connected`);
    if (!this.oddsSelector || !this.eventSelector || !this.marketSelector) {
      throw new Error(`${this.name}: selectors are not configured; refusing to guess odds from page text`);
    }
    const rows = await this.page.locator(this.oddsSelector).evaluateAll((nodes, cfg) => {
      const clean = value => (value ?? '').replace(/\s+/g, ' ').trim();
      return nodes.map(node => {
        const event = node.closest(cfg.eventSelector);
        const market = node.closest(cfg.marketSelector);
        const rawOdds = clean(node.textContent);
        const odds = Number(rawOdds.replace(',', '.'));
        return {
          rawOdds,
          odds,
          selection: clean(node.getAttribute('aria-label') || node.getAttribute('title') || node.textContent),
          eventText: clean(event?.innerText),
          marketText: clean(market?.innerText),
          suspended: node.getAttribute('aria-disabled') === 'true' || /suspend|bağlıdır|dayandırılıb/i.test(node.className + ' ' + node.textContent),
          observedAt: new Date().toISOString()
        };
      });
    }, { eventSelector: this.eventSelector, marketSelector: this.marketSelector });

    const valid = rows.filter(row => Number.isFinite(row.odds) && row.odds > 1 && row.odds < 10000);
    this.lastSnapshot = {
      source: this.name,
      observedAt: new Date().toISOString(),
      pageUrl: this.page.url(),
      rowCount: valid.length,
      rows: valid,
      verified: false,
      note: 'DOM-extracted values require selector and market-mapping validation before arbitrage use.'
    };
    return this.lastSnapshot;
  }

  status() {
    return {
      source: this.name,
      connected: Boolean(this.page),
      url: this.page?.url() ?? this.url,
      lastError: this.lastError,
      lastSnapshotAt: this.lastSnapshot?.observedAt ?? null,
      rowCount: this.lastSnapshot?.rowCount ?? 0,
      authenticated: this.page ? !/login|daxil ol/i.test(this.page.url()) : false
    };
  }

  async close() {
    if (this.browserContext) await this.browserContext.close();
    this.browserContext = null;
    this.page = null;
  }
}