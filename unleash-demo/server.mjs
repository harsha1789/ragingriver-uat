// RagingRiver sportsbook demo. Zero dependencies: `node server.mjs`, then open http://localhost:4320
// Asks Unleash's Frontend API which flags are on for each of 12 BetWay country sites (context: country,
// brand, userId) and serves the result to index.html. /control is a simple remote control that changes
// flags through Unleash's admin API. If Unleash is unreachable, it keeps serving the last known flags.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const UNLEASH_URL = process.env.UNLEASH_URL ?? 'http://localhost:4242';
const TOKEN = process.env.UNLEASH_TOKEN ?? readFileSync(join(here, '.demo-token'), 'utf8').trim();
const PORT = Number(process.env.PORT ?? 4320);
const ADMIN_USER = process.env.UNLEASH_ADMIN_USER ?? 'admin';
const ADMIN_PASSWORD = process.env.UNLEASH_ADMIN_PASSWORD ?? 'unleash4all';

const FLAGS = [
    'rr.platform.maintenance-banner',
    'rr.sportsbook.build-a-bet',
    'rr.sportsbook.cash-out',
    'rr.bonus.win-boost',
    'rr.risk.bet-limits',
    'rr.sportsbook.betslip-layout',
    'rr.sportsbook.live-streaming',
    'rr.legacy.betslip-lookup-v1',
];
// The 12 BetWay country sites, with base config taken from the UAT Application Settings page.
const MARKETS = [
    { country: 'ZA', name: 'South Africa', currency: 'ZAR', domain: 'betway.co.za', minBet: 1 },
    { country: 'NG', name: 'Nigeria', currency: 'NGN', domain: 'betway.com.ng', minBet: 100 },
    { country: 'KE', name: 'Kenya', currency: 'KES', domain: 'betway.co.ke', minBet: 49 },
    { country: 'GH', name: 'Ghana', currency: 'GHS', domain: 'betway.com.gh', minBet: 0.5 },
    { country: 'TZ', name: 'Tanzania', currency: 'TZS', domain: 'betway.co.tz', minBet: 100 },
    { country: 'ZM', name: 'Zambia', currency: 'ZMW', domain: 'betway.co.zm', minBet: 1 },
    { country: 'UG', name: 'Uganda', currency: 'UGX', domain: 'betway.ug', minBet: 200 },
    { country: 'MW', name: 'Malawi', currency: 'MWK', domain: 'betway.mw', minBet: 10 },
    { country: 'MZ', name: 'Mozambique', currency: 'MZN', domain: 'betway.co.mz', minBet: 1 },
    { country: 'BW', name: 'Botswana', currency: 'BWP', domain: 'betway.co.bw', minBet: 1 },
    { country: 'NA', name: 'Namibia', currency: 'NAD', domain: 'betway.na', minBet: 1 },
    { country: 'CM', name: 'Cameroon', currency: 'XAF', domain: 'betway.co.cm', minBet: 2 },
];
const COUNTRIES = MARKETS.map((m) => m.country);
const userOf = (country) => `punter-${country.toLowerCase()}`;

const lastKnown = new Map();
let lastSuccess = null;

async function flagsFor(market) {
    const q = new URLSearchParams({ appName: 'ragingriver-sportsbook', userId: userOf(market.country), country: market.country, brand: 'betway' });
    const res = await fetch(`${UNLEASH_URL}/api/frontend?${q}`, { headers: { Authorization: TOKEN }, signal: AbortSignal.timeout(1500) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const { toggles } = await res.json();
    return Object.fromEntries(toggles.filter((t) => FLAGS.includes(t.name)).map((t) => [t.name, t.variant?.enabled ? t.variant : true]));
}

async function snapshot() {
    let connected = true;
    const markets = await Promise.all(MARKETS.map(async (m) => {
        try {
            const flags = await flagsFor(m);
            lastKnown.set(m.country, flags);
            return { ...m, flags };
        } catch {
            connected = false;
            return { ...m, flags: lastKnown.get(m.country) ?? {} };
        }
    }));
    if (connected) lastSuccess = new Date().toISOString();
    return { connected, lastSuccess, markets };
}

// ---- Remote control: admin API, logged in as admin --------------------------------------------
// Blocking a country adds it to a "country NOT_IN" rule on each production strategy of the flag.
// Giving a country the flag adds it to an extra strategy, "country IN", titled GRANT_TITLE.
const GRANT_TITLE = 'Given by remote control';
let adminCookie = null;

function login() {
    adminCookie ??= fetch(`${UNLEASH_URL}/auth/simple/login`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ username: ADMIN_USER, password: ADMIN_PASSWORD }),
    }).then((res) => {
        if (!res.ok) throw new Error(`Unleash login failed: HTTP ${res.status}`);
        return res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
    });
    return adminCookie.catch((error) => { adminCookie = null; throw error; });
}

async function admin(path, options = {}, retry = true) {
    const cookie = await login();
    const res = await fetch(`${UNLEASH_URL}/api/admin/projects/default/features/${path}`, { ...options, headers: { 'content-type': 'application/json', cookie } });
    if (res.status === 401 && retry) { adminCookie = null; return admin(path, options, false); }
    if (!res.ok) throw new Error(`Unleash said HTTP ${res.status} for ${path}`);
    const text = await res.text();
    return text ? JSON.parse(text) : null;
}

async function production(flag) {
    const feature = await admin(flag);
    const env = feature.environments.find((e) => e.name === 'production');
    const grant = env.strategies.find((s) => s.title === GRANT_TITLE);
    return { enabled: env.enabled, grant, rules: env.strategies.filter((s) => s !== grant) };
}

const isBlockRule = (c) => c.contextName === 'country' && c.operator === 'NOT_IN';
const isGrantRule = (c) => c.contextName === 'country' && c.operator === 'IN';
const grantedIn = (grant) => grant?.constraints.find(isGrantRule)?.values ?? [];

async function controlState() {
    const flags = await Promise.all(FLAGS.map(async (name) => {
        const env = await production(name);
        const blocked = new Set(env.rules.flatMap((s) => s.constraints.filter(isBlockRule).flatMap((c) => c.values)));
        const rollout = env.rules.find((s) => s.name === 'flexibleRollout' && !s.variants?.length)?.parameters?.rollout;
        return { name, on: env.enabled, blocked: [...blocked], given: grantedIn(env.grant), rollout: rollout === undefined ? null : Number(rollout) };
    }));
    return { flags, live: await snapshot() };
}

const strategyPath = (flag, id = '') => `${flag}/environments/production/strategies${id ? `/${id}` : ''}`;

function saveStrategy(flag, s, constraints) {
    return admin(strategyPath(flag, s.id), {
        method: 'PUT',
        body: JSON.stringify({ name: s.name, title: s.title, disabled: s.disabled, parameters: s.parameters, segments: s.segments, variants: s.variants, constraints }),
    });
}

async function setRollout(flag, percent) {
    const env = await production(flag);
    for (const s of env.rules.filter((r) => r.name === 'flexibleRollout' && !r.variants?.length)) {
        await saveStrategy(flag, { ...s, parameters: { ...s.parameters, rollout: String(percent) } }, s.constraints);
    }
}

// access is 'give', 'block' or 'normal' (back to whatever the flag's own rules say).
async function setAccess(flag, country, access) {
    const env = await production(flag);
    for (const s of env.rules) {
        const rule = s.constraints.find(isBlockRule);
        const current = rule?.values ?? [];
        const values = access === 'block' ? [...new Set([...current, country])] : current.filter((v) => v !== country);
        if (values.length === current.length && values.every((v) => current.includes(v))) continue;
        const others = s.constraints.filter((c) => c !== rule);
        await saveStrategy(flag, s, values.length ? [...others, { contextName: 'country', operator: 'NOT_IN', values, caseInsensitive: false, inverted: false }] : others);
    }
    const current = grantedIn(env.grant);
    const values = access === 'give' ? [...new Set([...current, country])] : current.filter((v) => v !== country);
    const constraints = [{ contextName: 'country', operator: 'IN', values, caseInsensitive: false, inverted: false }];
    if (!env.grant && values.length) {
        await admin(strategyPath(flag), { method: 'POST', body: JSON.stringify({ name: 'default', title: GRANT_TITLE, constraints }) });
    } else if (env.grant && !values.length) {
        await admin(strategyPath(flag, env.grant.id), { method: 'DELETE' });
    } else if (env.grant && values.length !== current.length) {
        await saveStrategy(flag, env.grant, constraints);
    }
}

async function readBody(req) {
    let body = '';
    for await (const chunk of req) body += chunk;
    return JSON.parse(body || '{}');
}

function sendJson(res, status, data) {
    res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    res.end(JSON.stringify(data));
}

function sendFile(res, file) {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(readFileSync(join(here, file)));
}

createServer(async (req, res) => {
    try {
        if (req.url === '/state') return sendJson(res, 200, await snapshot());
        if (req.url === '/control/state') return sendJson(res, 200, await controlState());
        if (req.method === 'POST' && req.url === '/control/switch') {
            const { flag, on } = await readBody(req);
            if (!FLAGS.includes(flag)) return sendJson(res, 400, { error: 'Unknown flag' });
            await admin(`${flag}/environments/production/${on ? 'on' : 'off'}`, { method: 'POST' });
            return sendJson(res, 200, { ok: true });
        }
        if (req.method === 'POST' && req.url === '/control/rollout') {
            const { flag, percent } = await readBody(req);
            if (!FLAGS.includes(flag) || !(percent >= 0 && percent <= 100)) return sendJson(res, 400, { error: 'Unknown flag or percent' });
            await setRollout(flag, Math.round(percent));
            return sendJson(res, 200, { ok: true });
        }
        if (req.method === 'POST' && req.url === '/control/access') {
            const { flag, country, access } = await readBody(req);
            if (!FLAGS.includes(flag) || !COUNTRIES.includes(country) || !['give', 'block', 'normal'].includes(access)) {
                return sendJson(res, 400, { error: 'Unknown flag, country or access' });
            }
            await setAccess(flag, country, access);
            return sendJson(res, 200, { ok: true });
        }
    } catch (error) {
        return sendJson(res, 502, { error: error.message });
    }
    if (req.url === '/control') return sendFile(res, 'control.html');
    return sendFile(res, 'index.html');
}).listen(PORT, () => console.log(`RagingRiver demo on http://localhost:${PORT} (Unleash: ${UNLEASH_URL})`));
