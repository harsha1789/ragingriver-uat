// Director for the RagingRiver × Unleash product film. Records only the local demo (localhost).
// Drives the REAL pipeline: changes a flag in Unleash, the bridge syncs, the live UIs react.
import { chromium } from 'playwright';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renameSync, readdirSync, rmSync } from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url));
const U = 'http://localhost:4242';
const BRIDGE = 'http://localhost:4330';
const OUT = join(here, 'video');

async function admin() {
    const l = await fetch(`${U}/auth/simple/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'admin', password: 'unleash4all' }) });
    return { 'content-type': 'application/json', cookie: l.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ') };
}
async function setMax(title, value) {
    const h = await admin();
    const feat = await (await fetch(`${U}/api/admin/projects/default/features/rr.risk.bet-limits`, { headers: h })).json();
    const s = feat.environments.find((e) => e.name === 'production').strategies.find((x) => x.title === title);
    s.variants[0].payload.value = JSON.stringify({ maxBet: value });
    await fetch(`${U}/api/admin/projects/default/features/rr.risk.bet-limits/environments/production/strategies/${s.id}`, {
        method: 'PUT', headers: h, body: JSON.stringify({ name: s.name, title: s.title, disabled: s.disabled, parameters: s.parameters, segments: s.segments, variants: s.variants, constraints: s.constraints }),
    });
}
const gridEdit = (country, value) => fetch(`${BRIDGE}/simulate-grid-edit`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ country, value }) });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, recordVideo: { dir: OUT, size: { width: 1280, height: 800 } }, deviceScaleFactor: 2 });
const page = await context.newPage();
const run = (fn, ...a) => page.evaluate(fn, a);
const wait = (ms) => page.waitForTimeout(ms);

await page.goto('http://localhost:4330/film');
await wait(1200);

// 1 — Title
await run((a) => window.textScene(...a), 'RagingRiver × Zensar Config Manager', 'Configuration at the speed of the business', 'A working proof of concept');
await wait(4200);

// 2 — The problem
await run((a) => window.textScene(...a), 'Today', 'Per-country config lives in back-office grids', 'Changing one value means a grid edit — or a deploy.\nSlow, manual, and hard to audit.');
await wait(5200);

// 3 — Live betslip baseline
await run(() => window.showStage('betslip'));
await wait(700);
await run((a) => window.lower(...a), 'The product', 'A punter in South Africa', 'Their maximum stake is governed centrally — served live from Application Settings.');
await wait(4500);

// 4 — Change in Unleash → UI updates live
await run((a) => window.unleash(a[0]), 'ZA · max stake → R2,000,000');
await setMax('Standard markets', 2000000);
await run((a) => window.lower(...a), 'Real time', 'Change it once in Zensar Config Manager', 'No grid edit. No deploy. The limit on the betslip updates within about a second.');
await wait(6500);

// 5 — Governance view (dashboard) reflects the same change, attributed
await run(() => window.showStage('dashboard'));
await wait(600);
await run((a) => window.lower(...a), 'Governance', 'The same value, in Application Settings', 'Attributed to “automated-config-sync” — a real audit trail, not a shared human login.');
await wait(5500);

// 6 — Drift: a direct grid edit is caught and reconciled
await run((a) => window.unleash(a[0]), 'Direct grid edit · ZA → 250,000');
await gridEdit('ZA', 250000);
await run((a) => window.lower(...a), 'Drift control', 'Edit the grid directly?', 'The bridge flags the drift and restores the governed value — automatically.');
await wait(7000);

// 7 — The challenge (dashboard dimmed behind)
await run((a) => window.textScene(a[0], a[1], a[2], { dim: true }), 'The challenge', 'Their UAT dashboard is Blazor Server', 'It saves config over a private channel — there is no write-API for an outside\nservice to call. Closing that gap is what the POC needs.');
await wait(6200);

// 8 — The ask
await run(() => window.showStage('none'));
await run((a) => window.textScene(...a), 'What we need', 'Three things to run this on your UAT',
    '①  One UAT endpoint to read & update “maximumBetAmount” per country\n②  A service account scoped to that one setting — UAT only\n③  How fast a config change reaches the sites (cache / purge)');
await wait(8000);

// 9 — End card
await run((a) => window.textScene(...a), 'RagingRiver × Zensar Config Manager', 'Config governance', 'Zensar · Proof of Concept');
await wait(3600);

await context.close();
await browser.close();

for (const f of readdirSync(OUT)) if (f.startsWith('_')) rmSync(join(OUT, f));
const file = readdirSync(OUT).find((f) => f.endsWith('.webm') && f !== 'RagingRiver-ConfigManager-POC.webm');
if (file) { renameSync(join(OUT, file), join(OUT, 'RagingRiver-ConfigManager-POC.webm')); }
console.log('VIDEO:', join(OUT, 'RagingRiver-ConfigManager-POC.webm'));
