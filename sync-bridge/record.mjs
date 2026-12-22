// Records an emailable walkthrough of the RagingRiver × Unleash config-sync POC.
// Records only our LOCAL demo (localhost). Nothing touches the client's UAT.
import { chromium } from 'playwright';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renameSync, readdirSync } from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url));
const U = 'http://localhost:4242';
const BRIDGE = 'http://localhost:4330';
const OUT = join(here, 'video');

async function admin() {
    const l = await fetch(`${U}/auth/simple/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'admin', password: 'unleash4all' }) });
    const cookie = l.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
    return { 'content-type': 'application/json', cookie };
}
async function setMax(title, value) {
    const h = await admin();
    const feat = await (await fetch(`${U}/api/admin/projects/default/features/rr.risk.bet-limits`, { headers: h })).json();
    const s = feat.environments.find((e) => e.name === 'production').strategies.find((x) => x.title === title);
    s.variants[0].payload.value = JSON.stringify({ maxBet: value });
    await fetch(`${U}/api/admin/projects/default/features/rr.risk.bet-limits/environments/production/strategies/${s.id}`, {
        method: 'PUT', headers: h,
        body: JSON.stringify({ name: s.name, title: s.title, disabled: s.disabled, parameters: s.parameters, segments: s.segments, variants: s.variants, constraints: s.constraints }),
    });
}
const webhook = () => fetch(`${BRIDGE}/unleash-webhook`, { method: 'POST' });
const gridEdit = (country, value) => fetch(`${BRIDGE}/simulate-grid-edit`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ country, value }) });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1060, height: 820 }, recordVideo: { dir: OUT, size: { width: 1060, height: 820 } } });
const page = await context.newPage();
const cap = (s, c, sub) => page.evaluate(([s, c, sub]) => window.setCap(s, c, sub), [s, c, sub]);

await page.goto('file://' + join(here, 'record-stage.html'));
await page.waitForTimeout(1500);

// 1. Title
await cap('RagingRiver × Unleash', 'Config Governance — Proof of Concept', 'Change per-country config in one place. Every change is audited and reversible.');
await page.evaluate(() => window.showFrame(false));
await page.waitForTimeout(4500);

// 2. Baseline
await page.evaluate(() => window.showFrame(true));
await cap('Step 1 — Baseline', 'The same config you edit in UAT today', 'ZA max bet = 1,000,000   ·   NA max bet = 100,000\nThese match your Application Settings page. Unleash is now the source of truth.');
await page.waitForTimeout(6000);

// 3. Forward sync — change ZA in Unleash
await cap('Step 2 — Change once, it propagates', 'Raising ZA max bet to 2,000,000 in Unleash…', 'No grid editing. No deploy. The bridge applies it automatically.');
await setMax('Standard markets', 2000000);
await sleep(6500);               // let Unleash Frontend API refresh
await webhook();
await page.waitForTimeout(6000); // bridge writes + page refreshes

await cap('Step 2 — Done in ~1 second', 'ZA is now 2,000,000. NA is untouched.', 'Per-country targeting: one change hit exactly the market we meant.');
await page.waitForTimeout(5000);

// 4. Drift control
await cap('Step 3 — Drift control', 'Someone edits the grid directly to 500,000…', 'The bridge detects the mismatch, logs it, and restores the governed value.');
await gridEdit('NA', 500000);
await page.waitForTimeout(7000);
await cap('Step 3 — Caught and reconciled', 'Direct edits can’t silently diverge', 'Unleash stays the single source of truth. The attempt is on the audit log.');
await page.waitForTimeout(5000);

// 5. Audit
await cap('Step 4 — An honest audit trail', 'Every change is stamped “automated-config-sync”', 'Who, what, when — a real identity, not a shared human super-login.');
await page.waitForTimeout(5000);

// 6. The ask
await page.evaluate(() => window.showFrame(false));
await cap('What we need to run this on your real UAT',
    'Three small things from your side',
    '①  One UAT endpoint to read & update “maximumBetAmount” per country\n②  A service account scoped to just that setting (UAT only)\n③  Confirmation of how fast a config change reaches the sites (cache / purge)');
await page.waitForTimeout(8000);

await context.close(); // flushes the video
await browser.close();

const file = readdirSync(OUT).find((f) => f.endsWith('.webm'));
const final = join(OUT, 'RagingRiver-Unleash-POC.webm');
renameSync(join(OUT, file), final);
console.log('VIDEO:', final);
