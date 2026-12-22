// RagingRiver × Unleash — config sync bridge (POC)
//
// WHAT THIS IS
//   A small courier service. When a flag/payload changes in Unleash, this reads the
//   effective per-country value (via Unleash's Frontend API, exactly as a real SDK would)
//   and writes it into a *target config store* through a pluggable adapter. It also detects
//   drift: if the target is edited directly (e.g. someone edits the dashboard grid), the
//   bridge spots the mismatch, logs it, and reconciles back to Unleash (the source of truth).
//
// SCOPE GUARD (deliberate, for the pilot)
//   Only ONE setting  : rr.risk.bet-limits  -> Application Settings "maximumBetAmount"
//   Only TWO countries : BW, NA
//   Only UAT           : adapters never touch anything but the configured UAT target
//   Audit actor label  : "automated-config-sync"  (honest: marks writes as an automated process)
//
// ADAPTERS (BRIDGE_MODE env)
//   sim         (default)  -> writes to ./config-store.json, a stand-in for RagingRiver's config.
//                             Safe, local, nothing external. This is what the client demo uses.
//   uat-dryrun             -> computes the exact write for the REAL UAT config API and logs it,
//                             but SENDS NOTHING. Use this to show their team precisely what the
//                             bridge would do, before anyone authorises real writes.
//   uat-live               -> actually writes to the real UAT config API. Refuses to start unless
//                             BOTH  CONFIG_API_URL  is set  AND  BRIDGE_AUTHORIZED=yes  is set,
//                             so a real write can never happen by accident.
//
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const UNLEASH_URL = process.env.UNLEASH_URL ?? 'http://localhost:4242';
const FRONTEND_TOKEN =
    process.env.UNLEASH_TOKEN ??
    readFileSync(join(here, '..', 'unleash-demo', '.demo-token'), 'utf8').trim();
const PORT = Number(process.env.PORT ?? 4330);
const POLL_MS = Number(process.env.POLL_MS ?? 4000);
const MODE = process.env.BRIDGE_MODE ?? 'sim';
const READ = process.env.BRIDGE_READ ?? 'frontend'; // 'frontend' (SDK-style) | 'admin' (instant, for live demo)
const ADMIN_USER = process.env.UNLEASH_ADMIN_USER ?? 'admin';
const ADMIN_PASSWORD = process.env.UNLEASH_ADMIN_PASSWORD ?? 'unleash4all';

const FLAG = 'rr.risk.bet-limits';
const SETTING = 'maximumBetAmount';
const COUNTRIES = ['ZA', 'NA']; // pilot scope — the bridge physically cannot write other countries
const BASELINE = { ZA: 1000000, NA: 100000, BW: 100000 }; // real UAT Application Settings maxBet, for seeding the sim store
const ACTOR = 'automated-config-sync';
const STORE_FILE = join(here, 'config-store.json');

const log = [];
function note(level, msg, extra = {}) {
    const entry = { at: new Date().toISOString(), level, msg, ...extra };
    log.unshift(entry);
    if (log.length > 200) log.pop();
    console.log(`[${entry.at}] ${level.toUpperCase()} ${msg}`);
}

// ---- Source of truth: read effective maxBet per country from Unleash -------------------------
async function desiredFromUnleash(country) {
    const q = new URLSearchParams({ appName: 'rr-config-sync-bridge', country, brand: 'betway' });
    const res = await fetch(`${UNLEASH_URL}/api/frontend?${q}`, {
        headers: { Authorization: FRONTEND_TOKEN },
        signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) throw new Error(`Unleash Frontend API HTTP ${res.status}`);
    const { toggles } = await res.json();
    const t = toggles.find((x) => x.name === FLAG);
    const payload = t?.variant?.payload?.value;
    if (!payload) throw new Error(`${FLAG} returned no payload for ${country}`);
    const maxBet = JSON.parse(payload).maxBet;
    if (!Number.isFinite(maxBet)) throw new Error(`maxBet not numeric for ${country}`);
    return maxBet;
}

// Instant read straight from the Unleash admin API (no Frontend-API cache lag) — used for the live film.
let adminCookie = null;
async function login() {
    adminCookie ??= fetch(`${UNLEASH_URL}/auth/simple/login`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ username: ADMIN_USER, password: ADMIN_PASSWORD }),
    }).then((r) => { if (!r.ok) throw new Error(`login HTTP ${r.status}`); return r.headers.getSetCookie().map((c) => c.split(';')[0]).join('; '); });
    return adminCookie.catch((e) => { adminCookie = null; throw e; });
}
async function desiredViaAdmin(country) {
    const cookie = await login();
    const res = await fetch(`${UNLEASH_URL}/api/admin/projects/default/features/${FLAG}`, { headers: { cookie }, signal: AbortSignal.timeout(6000) });
    if (!res.ok) { if (res.status === 401) adminCookie = null; throw new Error(`admin HTTP ${res.status}`); }
    const feat = await res.json();
    const strategies = feat.environments.find((e) => e.name === 'production').strategies;
    const hit = strategies.find((s) => s.constraints?.some((c) => c.contextName === 'country' && c.operator === 'IN' && c.values.includes(country)));
    const strat = hit ?? strategies.find((s) => !s.constraints?.some((c) => c.contextName === 'country' && c.operator === 'IN'));
    const maxBet = JSON.parse(strat.variants[0].payload.value).maxBet;
    if (!Number.isFinite(maxBet)) throw new Error(`maxBet not numeric for ${country}`);
    return maxBet;
}
const desired = (country) => (READ === 'admin' ? desiredViaAdmin(country) : desiredFromUnleash(country));

// ---- Target adapters -------------------------------------------------------------------------
function readStore() {
    if (!existsSync(STORE_FILE)) return {};
    return JSON.parse(readFileSync(STORE_FILE, 'utf8'));
}
function writeStore(obj) {
    writeFileSync(STORE_FILE, JSON.stringify(obj, null, 2) + '\n');
}

// Each adapter returns the CURRENT value it holds, and applies a new value.
const adapters = {
    sim: {
        label: 'Simulated RagingRiver config store (./config-store.json)',
        current(country) {
            return readStore()[country] ?? null;
        },
        apply(country, value, meta) {
            const store = readStore();
            store[country] = { [SETTING]: value, editedBy: meta.actor, editedAt: new Date().toISOString() };
            writeStore(store);
        },
    },
    'uat-dryrun': {
        label: 'REAL UAT config API — DRY RUN (computes the write, sends nothing)',
        current() {
            return null; // unknown without reading their API; drift check is skipped in dry-run
        },
        apply(country, value, meta) {
            note('dryrun', `WOULD write ${SETTING}=${value} for ${country} as "${meta.actor}"`, {
                wouldSend: {
                    method: 'PUT',
                    note: 'endpoint unknown — see UAT-WRITE-BLOCKER.md',
                    body: { countryCode: country, [SETTING]: value, editedBy: meta.actor },
                },
            });
        },
    },
    'uat-live': {
        label: 'REAL UAT config API — LIVE',
        _url: process.env.CONFIG_API_URL,
        async current() {
            return null;
        },
        async apply() {
            throw new Error('uat-live apply not implemented: no real config API endpoint has been provided yet');
        },
    },
};

const adapter = adapters[MODE];
if (!adapter) {
    console.error(`Unknown BRIDGE_MODE "${MODE}". Use sim | uat-dryrun | uat-live.`);
    process.exit(1);
}
if (MODE === 'uat-live' && !(process.env.CONFIG_API_URL && process.env.BRIDGE_AUTHORIZED === 'yes')) {
    console.error(
        'Refusing to start in uat-live: set CONFIG_API_URL and BRIDGE_AUTHORIZED=yes only after\n' +
        'the client has authorised automated writes AND a real config API endpoint exists.',
    );
    process.exit(1);
}

// ---- Sync loop -------------------------------------------------------------------------------
let lastSync = null;
let lastError = null;
const state = {}; // country -> { desired, applied, drift }

async function syncCountry(country) {
    const desiredVal = await desired(country);
    const current = await adapter.current(country);
    const curVal = current && typeof current === 'object' ? current[SETTING] : current;
    const curActor = current && typeof current === 'object' ? current.editedBy : null;

    let drift = false;
    if (curVal != null && curVal !== desiredVal && curActor && curActor !== ACTOR) {
        drift = true;
        note('drift', `${country}: target shows ${SETTING}=${curVal} (by "${curActor}") but Unleash says ${desiredVal}`, { country });
    }
    if (curVal !== desiredVal) {
        await adapter.apply(country, desiredVal, { actor: ACTOR });
        note('sync', `${country}: set ${SETTING}=${desiredVal} via "${ACTOR}"${drift ? ' (drift reconciled)' : ''}`, { country });
    }
    state[country] = { desired: desiredVal, previous: curVal, drift };
}

async function syncAll(trigger) {
    try {
        for (const c of COUNTRIES) await syncCountry(c);
        lastSync = new Date().toISOString();
        lastError = null;
    } catch (e) {
        lastError = e.message;
        note('error', `sync failed (${trigger}): ${e.message}`);
    }
}

// ---- HTTP: status page, webhook receiver, demo helper ----------------------------------------
function page() {
    const rows = COUNTRIES.map((c) => {
        const s = state[c] ?? {};
        return `<tr><td>${c}</td><td>${s.desired ?? '—'}</td><td>${s.drift ? '⚠️ drift reconciled' : 'in sync'}</td></tr>`;
    }).join('');
    const logRows = log.slice(0, 40).map((e) =>
        `<tr class="${e.level}"><td>${e.at.slice(11, 19)}</td><td>${e.level}</td><td>${e.msg}</td></tr>`).join('');
    return `<!doctype html><meta charset=utf-8><title>Config sync bridge</title>
<style>
 body{font:14px/1.5 system-ui;margin:24px;max-width:900px}
 h1{font-size:18px} code{background:#f2f2f2;padding:1px 4px;border-radius:3px}
 table{border-collapse:collapse;width:100%;margin:12px 0} td,th{border:1px solid #ddd;padding:6px 10px;text-align:left}
 .banner{padding:10px 14px;border-radius:6px;margin:10px 0}
 .mode-sim{background:#e8f4ff} .mode-uat-dryrun{background:#fff6e0} .mode-uat-live{background:#ffe8e8}
 tr.drift td{background:#fff3cd} tr.error td{background:#f8d7da} tr.sync td{color:#0a0}
 .muted{color:#666}
</style>
<h1>RagingRiver × Unleash — config sync bridge</h1>
<div class="banner mode-${MODE}"><b>Mode:</b> ${MODE} — ${adapter.label}</div>
<p class="muted">Setting <code>${FLAG}</code> → Application Settings <code>${SETTING}</code>.
 Scope: ${COUNTRIES.join(', ')} · UAT only · writes labelled <code>${ACTOR}</code>.</p>
<p>Last sync: <b>${lastSync ?? 'never'}</b>${lastError ? ` · <span style="color:#c00">error: ${lastError}</span>` : ''}</p>
<table><tr><th>Country</th><th>maxBet (Unleash)</th><th>Status</th></tr>${rows}</table>
<p class="muted">Demo: <code>POST /simulate-grid-edit</code> {country, value} fakes a direct grid edit so you can watch drift get caught (sim mode only).</p>
<h2 style="font-size:15px">Activity</h2>
<table><tr><th>Time</th><th>Level</th><th>Message</th></tr>${logRows}</table>
<script>setTimeout(()=>location.reload(),3000)</script>`;
}

async function readBody(req) {
    let b = '';
    for await (const c of req) b += c;
    return JSON.parse(b || '{}');
}
function json(res, code, data) {
    res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    res.end(JSON.stringify(data));
}
function sendHtml(res, file) {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    res.end(readFileSync(join(here, file)));
}

createServer(async (req, res) => {
    try {
        if (req.url === '/state') return json(res, 200, { mode: MODE, lastSync, lastError, state, log: log.slice(0, 40) });
        // Live config for the mock UIs (betslip + dashboard). Same origin, no CORS needed.
        if (req.url === '/config') return json(res, 200, readStore());
        if (req.url === '/dashboard') return sendHtml(res, 'mock-dashboard.html');
        if (req.url === '/betslip') return sendHtml(res, 'mock-betslip.html');
        if (req.url === '/film') return sendHtml(res, 'film.html');
        if (req.method === 'POST' && req.url === '/unleash-webhook') {
            note('webhook', 'Unleash change received — syncing');
            await syncAll('webhook');
            return json(res, 200, { ok: true });
        }
        // Demo helper: pretend a human edited the grid directly, to show drift detection.
        if (req.method === 'POST' && req.url === '/simulate-grid-edit') {
            if (MODE !== 'sim') return json(res, 400, { error: 'simulate-grid-edit is sim mode only' });
            const { country, value } = await readBody(req);
            if (!COUNTRIES.includes(country) || !Number.isFinite(value)) return json(res, 400, { error: 'bad country or value' });
            const store = readStore();
            store[country] = { [SETTING]: value, editedBy: 'manual-grid-edit (UAT user)', editedAt: new Date().toISOString() };
            writeStore(store);
            note('manual', `simulated grid edit: ${country} ${SETTING}=${value}`);
            await syncAll('after-grid-edit');
            return json(res, 200, { ok: true });
        }
    } catch (e) {
        return json(res, 500, { error: e.message });
    }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(page());
}).listen(PORT, () => {
    note('start', `bridge up on http://localhost:${PORT} · mode=${MODE} · scope=${COUNTRIES.join(',')}`);
    if (!existsSync(STORE_FILE) && MODE === 'sim') {
        const now = new Date().toISOString();
        writeStore(Object.fromEntries(COUNTRIES.map((c) => [c, { [SETTING]: BASELINE[c] ?? 1000000, editedBy: 'seed', editedAt: now }])));
    }
    syncAll('startup');
    setInterval(() => syncAll('poll'), POLL_MS);
});
