// Builds RagingRiver-Unleash-QA-Walkthrough.pptx: the Unleash config walkthrough for the manual QA team.
// Run: NODE_PATH=<dir with pptxgenjs> node build-qa-deck.js [out.pptx]
// Screenshots come from ./qa-img (captured from the running demo on 30 Nov 2026).
const path = require("path");
const pptxgen = require("pptxgenjs");

const OUT = process.argv[2] || path.join(__dirname, "RagingRiver-Unleash-QA-Walkthrough.pptx");
const IMG = (n) => path.join(__dirname, "qa-img", n);
const APPLY_THEME = process.env.APPLY_THEME;

const THEME = {
  name: "RagingRiver QA",
  headFontFace: "Arial",
  bodyFontFace: "Arial",
  colors: {
    dk1: "16201C", lt1: "FFFFFF",
    dk2: "0E3B2C", lt2: "EEF4F1",
    accent1: "13A36E", // pitch green: ON / covered
    accent2: "F29D2E", // amber: later / payload
    accent3: "E04848", // red: not a flag fit / OFF
    accent4: "5B6B66", // slate: muted text
    accent5: "B8E6D2", // mint tint
    accent6: "2B6CB0",
    hlink: "13A36E", folHlink: "0E3B2C",
  },
};
const HEX = THEME.colors;

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
pres.title = "RagingRiver × ZensarConfigManager: QA walkthrough";
pres.author = "Zensar";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;
const W = 13.333, M = 0.6, CW = W - 2 * M;

// ---------- layouts ----------
pres.defineSlideMaster({
  title: "TITLE_DARK",
  background: { color: C.text2 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", align: "left", x: M, y: 1.9, w: 11.8, h: 2.1, fontSize: 44, bold: true, color: C.background1, valign: "bottom", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: M, y: 4.25, w: 11.5, h: 0.9, fontSize: 20, color: C.accent5, valign: "top", margin: 0 }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "SECTION_DARK",
  background: { color: C.text2 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", align: "left", x: M, y: 2.6, w: 11.8, h: 1.2, fontSize: 40, bold: true, color: C.background1, valign: "bottom", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: M, y: 3.95, w: 11.5, h: 0.8, fontSize: 20, color: C.accent5, valign: "top", margin: 0 }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: C.background1 },
  margin: [0.5, M, 0.6, M],
  objects: [
    { placeholder: { options: { name: "title", type: "title", align: "left", x: M, y: 0.35, w: CW, h: 0.8, fontSize: 34, bold: true, color: C.text2, valign: "middle", margin: 0 }, text: "" } },
    { text: { text: "RagingRiver × ZensarConfigManager · QA walkthrough", options: { x: M, y: 7.0, w: 8, h: 0.3, fontSize: 10, color: C.accent4, margin: 0 } } },
  ],
  slideNumber: { x: W - M - 0.6, y: 7.0, w: 0.6, h: 0.3, fontSize: 10, color: C.accent4, align: "right" },
});

// ---------- helpers ----------
const card = (s, x, y, w, h, fill, name, line) =>
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.1, fill: { color: fill }, line: line ? { color: line, width: 1 } : { type: "none" }, objectName: name });
const txt = (s, text, o) => s.addText(text, Object.assign({ isTextBox: true, margin: 0, valign: "top", fontSize: 14, color: C.text1 }, o));
const pill = (s, x, y, w, h, label, fill, color, name, fontSize = 13) => {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: h / 2, fill: { color: fill }, line: { type: "none" }, objectName: name });
  txt(s, label, { x, y, w, h, fontSize, bold: true, color, align: "center", valign: "middle" });
};
const dot = (s, x, y, label, fill, color, name, d = 0.46) => {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { type: "none" }, objectName: name });
  txt(s, label, { x, y, w: d, h: d, fontSize: 14, bold: true, color, align: "center", valign: "middle" });
};
const sub = (s, text) => txt(s, text, { x: M, y: 1.12, w: CW, h: 0.4, fontSize: 16, color: C.accent4, objectName: "subtitle" });
const shot = (s, file, x, y, w, ratio, name) => {
  s.addShape(pres.shapes.RECTANGLE, { x: x - 0.03, y: y - 0.03, w: w + 0.06, h: w / ratio + 0.06, fill: { color: C.background2 }, line: { color: "C9D6D0", width: 1 }, objectName: name + "-frame" });
  s.addImage({ path: IMG(file), x, y, w, h: w / ratio, objectName: name, altText: name });
};

const HEAD = (t) => ({ text: t, options: { bold: true, color: C.background1, fill: { color: C.text2 }, fontSize: 13, valign: "middle" } });
const cell = (t, o = {}) => ({ text: t, options: Object.assign({ fontSize: 13, color: C.text1, valign: "middle" }, o) });
const mono = (t, o = {}) => cell(t, Object.assign({ fontFace: "Courier New", fontSize: 12, color: C.text2 }, o));
const zebra = (rows) => rows.map((r, i) => r.map((c) => { c.options.fill = { color: i % 2 ? C.background1 : C.background2 }; return c; }));
const table = (s, header, rows, o) =>
  s.addTable([header.map(HEAD), ...zebra(rows)], Object.assign({ x: M, border: { type: "solid", pt: 0.75, color: "D5E0DB" }, margin: [3, 6, 3, 6], objectName: "table" }, o));

// =============== 1. Title ===============
pres.addSection({ title: "Opening" });
let s = pres.addSlide({ masterName: "TITLE_DARK", sectionTitle: "Opening" });
s.addText("Testing the Unleash config for the RagingRiver UAT dashboard", { placeholder: "title" });
s.addText("Walkthrough and test scenarios for the manual QA team", { placeholder: "body" });
[["11", "scenarios"], ["9", "flags"], ["12", "countries"]].forEach(([n, l], i) => {
  const x = M + i * 2.6;
  card(s, x, 0.75, 2.3, 0.85, "1B5A44", `stat-${l}`);
  txt(s, n, { x: x + 0.22, y: 0.75, w: 0.8, h: 0.85, fontSize: 30, bold: true, color: C.background1, valign: "middle" });
  txt(s, l, { x: x + 1.0, y: 0.75, w: 1.2, h: 0.85, fontSize: 16, color: C.accent5, valign: "middle" });
});
txt(s, "ZensarConfigManager runs on open-source Unleash", { x: M, y: 6.6, w: 8, h: 0.35, fontSize: 14, color: C.accent5 });
s.addNotes("Audience: manual QAs who test the RagingRiver UAT dashboard page by page, brand by brand. Goal: show them the same per-country config in Unleash, give them a checklist they can run themselves, and answer their questions about event scenarios and coverage. Suggested format, 45 minutes: 10 minutes context, 20 minutes hands-on scenarios, 15 minutes questions and roadmap.");

// =============== 2. Agenda ===============
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Opening" });
s.addText("What this session gives you", { placeholder: "title" });
sub(s, "45 minutes: 10 context, 20 hands-on, 15 questions and roadmap");
const agenda = [
  ["1", "How it maps", "The UAT dashboard's per-brand config, expressed as Unleash flags and rules", "Slides 3–5"],
  ["2", "Scenarios to run", "Eleven test cases with steps and expected results, plus edge cases", "Slides 6–11"],
  ["3", "Your questions", "Why there are no event scenarios, and why not every UAT page is covered", "Slides 12–14"],
  ["4", "Roadmap", "From this demo to real UAT features, and what we need from you", "Slides 15–16"],
];
agenda.forEach(([n, h, d, where], i) => {
  const x = M + i * 3.07, y = 1.85, w = 2.85, hh = 4.5;
  card(s, x, y, w, hh, C.background2, `agenda-${n}`);
  dot(s, x + 0.3, y + 0.35, n, C.accent1, C.background1, `agenda-dot-${n}`, 0.6);
  txt(s, h, { x: x + 0.3, y: y + 1.2, w: w - 0.6, h: 0.5, fontSize: 20, bold: true, color: C.text2 });
  txt(s, d, { x: x + 0.3, y: y + 1.8, w: w - 0.6, h: 1.9, fontSize: 15 });
  txt(s, where, { x: x + 0.3, y: y + hh - 0.65, w: w - 0.6, h: 0.35, fontSize: 12, color: C.accent4 });
});
s.addNotes("Tell them up front that they will run the scenarios themselves, and that their event-related questions have their own slides. That keeps the first ten minutes from turning into a Q&A.");

// =============== 3. Today vs Unleash ===============
pres.addSection({ title: "How it maps" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "How it maps" });
s.addText("Today you check brand by brand", { placeholder: "title" });
sub(s, "In Unleash, one rule covers every country, and you watch all twelve sites at once");
// left: today
card(s, M, 1.75, 5.75, 4.95, C.background2, "today-card");
txt(s, "In the UAT dashboard", { x: M + 0.35, y: 1.95, w: 5, h: 0.45, fontSize: 20, bold: true, color: C.text2 });
[["Pick a brand", "41 brands, one per country"], ["Click Search on each grid", "Grids are empty until you search"], ["Read the row and compare", "One country's values at a time"], ["Repeat for the next brand", "Same page, next country"]].forEach(([h, d], i) => {
  const y = 2.55 + i * 0.78;
  dot(s, M + 0.35, y, String(i + 1), C.accent4, C.background1, `today-dot-${i}`, 0.42);
  txt(s, h, { x: M + 0.95, y: y - 0.04, w: 4.5, h: 0.3, fontSize: 15, bold: true });
  txt(s, d, { x: M + 0.95, y: y + 0.27, w: 4.5, h: 0.3, fontSize: 13, color: C.accent4 });
});
pill(s, M + 0.35, 5.8, 2.45, 0.42, "Grid can lag the brand", "F8D7D7", "A12B2B", "risk-lag", 12);
pill(s, M + 2.95, 5.8, 2.5, 0.42, "Audit date = view time", "F8D7D7", "A12B2B", "risk-audit", 12);
// arrow
s.addShape(pres.shapes.RIGHT_ARROW, { x: 6.5, y: 3.95, w: 0.45, h: 0.5, fill: { color: C.accent1 }, line: { type: "none" }, objectName: "arrow" });
// right: unleash
card(s, 7.1, 1.75, 5.63, 4.95, C.text2, "unleash-card");
txt(s, "With the Unleash config", { x: 7.45, y: 1.95, w: 5, h: 0.45, fontSize: 20, bold: true, color: C.background1 });
[["Open one flag, read one rule", "country IN [ZA, KE]"], ["Change it once", "From the remote control or Unleash"], ["Watch 12 sites update", "In about one second"], ["Check the event log", "Who, when and exactly what changed"]].forEach(([h, d], i) => {
  const y = 2.55 + i * 0.78;
  dot(s, 7.45, y, String(i + 1), C.accent1, C.background1, `unl-dot-${i}`, 0.42);
  txt(s, h, { x: 8.05, y: y - 0.04, w: 4.4, h: 0.3, fontSize: 15, bold: true, color: C.background1 });
  txt(s, d, { x: 8.05, y: y + 0.27, w: 4.4, h: 0.3, fontSize: 13, color: C.accent5, fontFace: i === 0 ? "Courier New" : undefined });
});
pill(s, 7.45, 5.8, 2.4, 0.42, "One check, 12 countries", C.accent1, C.background1, "win-1", 12);
pill(s, 10.0, 5.8, 2.4, 0.42, "Real change history", C.accent1, C.background1, "win-2", 12);
s.addNotes("Both red items come from our read-only UAT walkthrough (FINDINGS.md): after switching brand the grid sometimes still showed the previous country's row, and editedDateTime showed the moment the page was viewed. The point for QA: today a per-country check is 41 separate searches; with a flag it is one rule you can read, and twelve sites you can watch.");

// =============== 4. Glossary ===============
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "How it maps" });
s.addText("UAT dashboard terms, in Unleash", { placeholder: "title" });
sub(s, "Same ideas, different names: use this as your translation sheet");
table(s, ["In the UAT dashboard", "In Unleash", "What you check"], [
  [cell("Brand filter, e.g. BetWay Botswana - BW", { bold: true }), mono("context country = BW"), cell("The site for that country")],
  [cell("Turning a feature on for some brands", { bold: true }), mono("constraint country IN [ZA, KE]"), cell("Only those countries show it")],
  [cell("Application Settings row (max bet)", { bold: true }), mono('variant payload { "maxBet": 100000 }'), cell("The value on the site matches the payload")],
  [cell("Enabled checkbox on a settings grid", { bold: true }), mono("environment switch ON / OFF"), cell("OFF wins over every rule")],
  [cell("UAT and dev URLs mixed together", { bold: true }), mono("development / production"), cell("A dev-only flag never reaches production")],
  [cell("editedBy / editedDateTime columns", { bold: true }), mono("Event log"), cell("Who, when, and a before/after diff")],
  [cell("Test Account", { bold: true }), mono("userId (stickiness)"), cell("Same punter always gets the same answer")],
], { y: 1.75, w: CW, colW: [4.1, 4.3, 3.73], rowH: 0.62 });
s.addNotes("Walk through this table slowly. Most confusion in the hands-on part comes from vocabulary: a brand in the UAT dashboard is a country context value in Unleash; a grid row is a rule or a payload; the audit columns are the event log.");

// =============== 5. What you'll see ===============
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "How it maps" });
s.addText("What you'll see during the demo", { placeholder: "title" });
sub(s, "Twelve BetWay country sites, each asking ZensarConfigManager for its own flags every second");
shot(s, "sites.png", M, 1.75, 8.2, 16 / 9, "sites-screenshot");
const urls = [
  ["Country sites", "localhost:4320", "Header counters show how many of the 12 countries have each feature"],
  ["Remote control", "localhost:4320/control", "Switches, rollout slider and country buttons"],
  ["ZensarConfigManager", "Unleash admin UI", "Flags, rules, Playground and Event log (presenter login)"],
];
urls.forEach(([h, u, d], i) => {
  const y = 1.72 + i * 1.62;
  card(s, 9.1, y, 3.63, 1.45, C.background2, `url-${i}`);
  txt(s, h, { x: 9.3, y: y + 0.15, w: 3.3, h: 0.3, fontSize: 15, bold: true, color: C.text2 });
  txt(s, u, { x: 9.3, y: y + 0.47, w: 3.3, h: 0.28, fontSize: 13, color: C.accent1, fontFace: "Courier New", bold: true });
  txt(s, d, { x: 9.3, y: y + 0.8, w: 3.3, h: 0.6, fontSize: 12, color: C.accent4 });
});
txt(s, "Match, odds and cash-out amounts are made up. Countries, currencies, domains and minimum stakes come from UAT Application Settings.", { x: M, y: 6.5, w: 8.2, h: 0.4, fontSize: 11, color: C.accent4 });
s.addNotes("Show the sites page first, then the remote control, then the Unleash UI. Point out the header counters (Build a Bet 2/12, Cash Out 12/12 and so on): they are the quickest pass/fail signal for most scenarios.");

// =============== 6. Scenario overview ===============
pres.addSection({ title: "Scenarios" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Scenarios" });
s.addText("Eleven scenarios, one checklist", { placeholder: "title" });
const TC = [
  ["TC-01", "Ops toggle", "rr.platform.maintenance-banner", "ON: banner on all 12 sites in about 1s. OFF: gone"],
  ["TC-02", "Kill switch", "rr.sportsbook.cash-out", "OFF: Cash Out gone from all 12. ON: back (12/12)"],
  ["TC-03", "Environment isolation", "rr.risk.uk-feed-auto-settlement", "ON in development, OFF in production"],
  ["TC-04", "Release by country", "rr.sportsbook.build-a-bet", "Only ZA and KE; add NG and it shows in NG (3/12)"],
  ["TC-05", "Reusable segment", "rr.sportsbook.live-streaming", "Watch live only in ZA, NG and KE (3/12)"],
  ["TC-06", "Config as payload", "rr.risk.bet-limits", "BW and NA max stake 100,000; others 1,000,000"],
  ["TC-07", "Gradual rollout", "rr.bonus.win-boost", "25% to 50%: sites that had Win Boost keep it"],
  ["TC-08", "A/B variant", "rr.sportsbook.betslip-layout", "Each site keeps the same bet button on refresh"],
  ["TC-09", "Explain a result", "Playground", "country = BW returns the low-limit variant"],
  ["TC-10", "Audit trail", "Event log", "Each change from TC-01 to TC-08 has who, when, diff"],
  ["TC-11", "Resilience", "Stop the flag service", "Header turns red; sites keep the last known flags"],
];
table(s, ["ID", "Scenario", "Flag or screen", "Expected result"],
  TC.map(([id, n, f, e]) => [cell(id, { bold: true, color: C.text2 }), cell(n, { bold: true }), mono(f), cell(e)]),
  { y: 1.3, w: CW, colW: [0.85, 2.5, 3.9, 4.88], rowH: 0.42 });
txt(s, "Log each result with: scenario ID, country, expected, actual, screenshot, and the time (to find it in the event log)", { x: M, y: 6.45, w: CW, h: 0.35, fontSize: 13, color: C.accent4, italic: true });
s.addNotes("This is the checklist the QAs keep. The next four slides give steps for each group. Reset between runs: banner OFF, Cash Out ON, Win Boost 25%, Build-a-Bet back to ZA and KE only.");

// helper for detailed scenario slides
const tcSlide = (title, subtitle, rows, notes, extra) => {
  const sl = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Scenarios" });
  sl.addText(title, { placeholder: "title" });
  sub(sl, subtitle);
  const w = extra ? 7.6 : CW;
  table(sl, ["ID", "Steps", "Expected result"],
    rows.map(([id, steps, exp]) => [cell(id, { bold: true, color: C.text2, valign: "top", fontSize: 14 }), cell(steps, { valign: "top", fontSize: 14 }), cell(exp, { valign: "top", fontSize: 14 })]),
    { y: 1.75, w, colW: extra ? [0.85, 3.55, 3.2] : [0.85, 5.9, 5.38] });
  if (extra) extra(sl);
  sl.addNotes(notes);
  return sl;
};

// =============== 7. Toggles ===============
tcSlide("Toggles: on, off, and not in production", "TC-01 to TC-03 · the simplest checks, and the ones ops will use in an incident", [
  ["TC-01", "On the remote control, switch Maintenance banner ON. Wait two seconds. Switch it OFF.", "All 12 sites show the banner (header Banner 12/12), then none do (0/12). No page reload needed."],
  ["TC-02", "Switch Cash Out OFF. Check every site. Switch it back ON.", "Cash Out disappears from all 12 sites (0/12), then returns with the right currency on each (12/12)."],
  ["TC-03", "In Unleash, open rr.risk.uk-feed-auto-settlement. Then in Playground, check it for production and for development.", "Development: ON. Production: OFF, so it can't reach a production site even by mistake."],
], "TC-01 and TC-02 are the most convincing in a room: everyone watches the counters change. For TC-03, the country sites do not display this flag, so use the flag page and the Playground to show the environment split.", (sl) => {
  shot(sl, "control-crop.png", 8.55, 1.75, 4.18, 2.0, "control-screenshot");
  txt(sl, "Remote control: the big button switches a feature for every country; the chips show who has it", { x: 8.55, y: 3.9, w: 4.18, h: 0.55, fontSize: 11, color: C.accent4 });
});

// =============== 8. Targeting ===============
tcSlide("Targeting: right country, right value", "TC-04 to TC-06 · what replaces per-brand grid edits", [
  ["TC-04", "Note which sites show Build a Bet. On the remote control, click NG. Then click NG again.", "Before: ZA and KE only (2/12). After: ZA, KE and NG (3/12). Second click: back to 2/12."],
  ["TC-05", "Check which sites show Watch live. In Unleash, open the segment rr-tier-1-markets.", "Only ZA, NG and KE (3/12). The segment lists exactly those three countries."],
  ["TC-06", "Read the max stake on every site. Compare with UAT Application Settings for BW and NA. Edit the BW/NA payload in Unleash, e.g. 150000.", "BW and NA: 100,000; others: 1,000,000, matching UAT. After the edit, BW and NA show the new value within seconds."],
], "TC-06 is the bridge to their current work: they already verify Application Settings in UAT. Here the same max-bet value comes from a flag payload. Restore the payload to 100000 afterwards.", (sl) => {
  shot(sl, "mz-bw-stakes.png", 8.55, 1.75, 4.18, 1232 / 742, "stakes-screenshot");
  txt(sl, "Mozambique vs Botswana: the max stake comes from the payload", { x: 8.55, y: 4.36, w: 4.18, h: 0.3, fontSize: 11, color: C.accent4 });
  card(sl, 8.55, 4.85, 4.18, 1.75, C.background2, "payload-card");
  txt(sl, "Low-limit markets (BW, NA)", { x: 8.8, y: 5.0, w: 3.8, h: 0.3, fontSize: 13, bold: true, color: C.text2 });
  txt(sl, '{ "maxBet": 100000 }', { x: 8.8, y: 5.35, w: 3.8, h: 0.35, fontSize: 15, bold: true, color: "B86B00", fontFace: "Courier New" });
  txt(sl, "Standard markets (everyone else)", { x: 8.8, y: 5.8, w: 3.8, h: 0.3, fontSize: 13, bold: true, color: C.text2 });
  txt(sl, '{ "maxBet": 1000000 }', { x: 8.8, y: 6.13, w: 3.8, h: 0.35, fontSize: 15, bold: true, color: C.accent1, fontFace: "Courier New" });
});

// =============== 9. Rollout & A/B ===============
s = tcSlide("Rollout and A/B: same punter, same answer", "TC-07 and TC-08 · stickiness is the thing to test", [
  ["TC-07", "Write down which sites show Win Boost. Move the slider from 25% to 50%. Then back to 25%.", "At 50%: more sites show it, and every site that had it still has it. Back at 25%: the original sites keep it."],
  ["TC-08", "Write down each site's bet button (Place bet or Quick Bet). Refresh the page three times.", "Every site keeps the same button on every refresh. No site switches between variants."],
], "Each country site uses a fixed punter ID, so the rollout and the A/B test give the same answer for that country every time. A flicker (a site losing Win Boost when the percentage goes up, or a button switching on refresh) is a defect.", (sl) => {
  card(sl, 8.55, 1.75, 4.18, 4.85, C.background2, "sticky-card");
  txt(sl, "Win Boost rollout", { x: 8.8, y: 1.95, w: 3.8, h: 0.35, fontSize: 16, bold: true, color: C.text2 });
  const row = (y, label, on) => {
    txt(sl, label, { x: 8.8, y, w: 0.7, h: 0.4, fontSize: 13, bold: true, color: C.accent4, valign: "middle" });
    for (let i = 0; i < 12; i++) {
      const col = i % 6, r = Math.floor(i / 6);
      sl.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 9.55 + col * 0.5, y: y + r * 0.5, w: 0.4, h: 0.4, rectRadius: 0.08, fill: { color: on.includes(i) ? HEX.accent2 : "D5E0DB" }, line: { type: "none" }, objectName: `cell-${label}-${i}` });
    }
  };
  row(2.5, "25%", [0, 3, 5]);
  row(3.65, "50%", [0, 3, 5, 6, 9, 10]);
  txt(sl, "Illustration: the orange sites at 25% are still orange at 50%. The rollout only adds punters.", { x: 8.8, y: 4.8, w: 3.75, h: 0.75, fontSize: 13, color: C.text1 });
  pill(sl, 8.8, 5.75, 1.6, 0.45, "Place bet", HEX.accent1, C.background1, "variant-a", 13);
  pill(sl, 10.6, 5.75, 1.75, 0.45, "⚡ Quick Bet", "F2C230", C.text1, "variant-b", 13);
});

// =============== 10. Govern ===============
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Scenarios" });
s.addText("Govern: explain, audit, survive outages", { placeholder: "title" });
sub(s, "TC-09 to TC-11 · the checks the UAT grids can't give you today");
const T = { valign: "top", fontSize: 14 };
table(s, ["ID", "Steps", "Expected result"], [
  [cell("TC-09", { ...T, bold: true, color: C.text2 }), cell("In Playground, set country = BW, environment production, and run.", T), cell("rr.risk.bet-limits returns low-limit with maxBet 100000, and shows which rule matched.", T)],
  [cell("TC-10", { ...T, bold: true, color: C.text2 }), cell("Open the Event log of rr.sportsbook.build-a-bet after TC-04.", T), cell("An entry for NG with your user, the real time, and the before/after diff.", T)],
  [cell("TC-11", { ...T, bold: true, color: C.text2 }), cell("Presenter only: stop Unleash for 30 seconds, then start it again.", T), cell("Header turns red, sites keep their last known flags, then go green again.", T)],
], { y: 1.75, w: 6.3, colW: [0.85, 2.7, 2.75] });
shot(s, "eventlog.png", 7.1, 1.75, 5.63, 2630 / 1590, "eventlog-screenshot");
txt(s, "Event log: a real change, with time, user, environment and the exact rule (country IN [NG])", { x: 7.1, y: 5.22, w: 5.63, h: 0.5, fontSize: 12, color: C.accent4 });
s.addNotes("TC-10 answers the UAT finding that editedDateTime shows the view time: here every change has the real time and a diff. Note that the shared admin login means 'who' is admin in this demo; per-tester accounts are on the roadmap. TC-11 is presenter-only because it affects everyone's session.");

// =============== 11. Edge cases ===============
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Scenarios" });
s.addText("Edge cases worth trying", { placeholder: "title" });
sub(s, "Where manual testers usually find the real defects");
const edges = [
  ["Lower case country", "A rule for ZA does not match \"za\". Country values are case-sensitive."],
  ["Switch OFF beats rules", "With the environment OFF, no country gets the flag, even if a rule names it."],
  ["Stale is not off", "rr.legacy.betslip-lookup-v1 is marked stale but still shows on all 12 sites."],
  ["Bad JSON payload", "Type an invalid payload in Unleash: it should refuse to save."],
  ["Two quick changes", "ON then OFF within a second: sites end OFF, and both changes are in the log."],
  ["Two testers, one flag", "Both edits save; the last one wins. There's no approval step in the open-source tier."],
];
edges.forEach(([h, d], i) => {
  const col = i % 3, r = Math.floor(i / 3);
  const x = M + col * 4.1, y = 1.75 + r * 2.5, w = 3.85, hh = 2.25;
  card(s, x, y, w, hh, C.background2, `edge-${i}`);
  dot(s, x + 0.3, y + 0.3, "!", C.accent2, C.background1, `edge-dot-${i}`, 0.46);
  txt(s, h, { x: x + 0.95, y: y + 0.33, w: w - 1.2, h: 0.4, fontSize: 17, bold: true, color: C.text2, valign: "middle" });
  txt(s, d, { x: x + 0.3, y: y + 0.95, w: w - 0.6, h: 1.15, fontSize: 14 });
});
s.addNotes("These are good for the hands-on part. The case-sensitivity and 'stale is not off' ones surprise people most. 'Two testers, one flag' leads straight into the roadmap item on change requests, which need the paid tier.");

// =============== 12. Events question ===============
pres.addSection({ title: "Your questions" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Your questions" });
s.addText("Why no event scenarios?", { placeholder: "title" });
sub(s, "Events are data about matches. A flag is a switch for a feature. They need different tools");
shot(s, "events-visibility.png", M, 1.75, 5.9, 1385 / 929, "events-visibility-screenshot");
txt(s, "UAT Events Visibility: one row per match, by event ID", { x: M, y: 5.78, w: 5.9, h: 0.3, fontSize: 11, color: C.accent4 });
const evq = [
  [C.accent3, "Not a flag: per-match data", "Search events, event visibility, data grouping and pricing overrides are rows for thousands of fixtures that change every hour, fed by BetRadar and trading. One flag per match would mean thousands of flags."],
  [C.accent2, "A flag later: the feature behind the page", "Booking Codes, Jackpots or Boosted Odds on or off per country, or a new Event Visibility screen rolled out gradually. These are on the roadmap."],
  [C.accent1, "Covered: the Unleash event log", "If \"events\" means the history of changes, that's TC-10: every flag change with who, when and a diff."],
];
evq.forEach(([col, h, d], i) => {
  const y = 1.75 + i * 1.65;
  s.addShape(pres.shapes.OVAL, { x: 6.9, y: y + 0.05, w: 0.32, h: 0.32, fill: { color: col }, line: { type: "none" }, objectName: `ev-dot-${i}` });
  txt(s, h, { x: 7.4, y, w: 5.33, h: 0.4, fontSize: 17, bold: true, color: C.text2 });
  txt(s, d, { x: 7.4, y: y + 0.42, w: 5.33, h: 1.15, fontSize: 14 });
});
s.addNotes("Two meanings of 'events' come up. If the QAs mean the Event management pages of the UAT dashboard: those manage sporting-event data, not feature behaviour, so they stay in the back-office; but the features behind some of those pages (Booking Codes, Jackpots, Boosted Odds, Win Boosts) can be switched per country, and Win Boost already is (TC-07). If they mean audit events: the Unleash event log covers that (TC-10).");

// =============== 13. Coverage ===============
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Your questions" });
s.addText("Why not everything on the UAT dashboard?", { placeholder: "title" });
sub(s, "Unleash controls feature behaviour per country. It doesn't replace the back-office");
const cols = [
  [C.accent1, "In this demo", "4 Betway pages", ["Win Boosts", "Application Settings (max bet)", "UK feed bet settlement", "Betslip lookup (legacy)"]],
  [C.accent2, "Good next candidates", "8 Betway pages", ["Boosted Odds", "Sports Bonus settings and configuration", "Tote Rewards", "Horses, Fixed and Tote Jackpots", "Booking Codes"]],
  [C.accent3, "Stay in the back-office", "Most other pages", ["Sports, regions, leagues, teams, markets", "Event search, visibility and pricing", "Settlements, compensation, blacklisting", "Account lookup, documents, OTP history", "Cloudflare purge"]],
];
cols.forEach(([col, h, count, items], i) => {
  const x = M + i * 4.1, y = 1.75, w = 3.85, hh = 3.35;
  card(s, x, y, w, hh, C.background2, `cov-${i}`);
  s.addShape(pres.shapes.OVAL, { x: x + 0.3, y: y + 0.3, w: 0.32, h: 0.32, fill: { color: col }, line: { type: "none" }, objectName: `cov-dot-${i}` });
  txt(s, h, { x: x + 0.8, y: y + 0.25, w: w - 1.0, h: 0.42, fontSize: 17, bold: true, color: C.text2, valign: "middle" });
  txt(s, count, { x: x + 0.8, y: y + 0.68, w: w - 1.0, h: 0.3, fontSize: 12, color: C.accent4 });
  txt(s, items.map((t, k) => ({ text: t, options: { bullet: { indent: 14 }, breakLine: k < items.length - 1 } })), { x: x + 0.3, y: y + 1.12, w: w - 0.5, h: 2.1, fontSize: 13, paraSpaceAfter: 4 });
});
const why = [
  ["It's a pattern demo", "It proves per-country config on a few real settings, not a copy of all 39 pages"],
  ["Read-only UAT", "We didn't create or edit anything in UAT, so write flows aren't mirrored"],
  ["Simulated sites", "The 12 sites are a demo; real wiring needs the RagingRiver developers"],
  ["Records need workflow", "Settlements, compensation and blacklists need approvals per record"],
];
why.forEach(([h, d], i) => {
  const x = M + i * 3.07, y = 5.35;
  txt(s, h, { x, y, w: 2.9, h: 0.32, fontSize: 14, bold: true, color: C.text2 });
  txt(s, d, { x, y: y + 0.36, w: 2.9, h: 0.9, fontSize: 12, color: C.text1 });
});
s.addNotes("Counts are from the 39 Betway dashboard pages in FINDINGS.md. 'Good next candidates' are pages that switch a feature or a setting per country, which is exactly what flags do. The 'stay' column holds reference data, per-match data and per-player records: those need search, approvals and an audit per record, which is back-office work. Also mention the open-source limits: one project, no change approvals, no SSO.");

// =============== 14. Automation ===============
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Your questions" });
s.addText("Unleash already steers our automation", { placeholder: "title" });
sub(s, "The Betway Playwright suite reads five qa- flags, so QA can change what runs without a code change");
table(s, ["Flag", "What it controls", "Current rule"], [
  [mono("qa-early-settlement"), cell("Runs the Early Settlement specs"), cell("ZA only. CI runs filters and icons; local runs all five groups")],
  [mono("qa-real-money-bets"), cell("Allows tests that place real bets"), cell("OFF. When on: attended local ZA runs only, with approver and ticket")],
  [mono("qa-run-pacing"), cell("Delay between tests (bot detection)"), cell("CI 4,000 ms, local 1,000 ms")],
  [mono("qa-ai-locator-healing"), cell("AI fallback when a locator breaks"), cell("ON, A/B test: 120 vs 50 DOM elements sent")],
  [mono("qa-promo-overlay-suppression"), cell("Hides the site-wide promo modal"), cell("ON, CSS selector held in the payload")],
], { y: 1.75, w: CW, colW: [3.7, 3.9, 4.53], rowH: 0.62 });
card(s, M, 5.0, CW, 0.85, C.background2, "auto-note");
txt(s, "Safe by default: if Unleash is down, the suite falls back to the defaults it had before flags, so a run never breaks because of the flag service.", { x: M + 0.3, y: 5.0, w: CW - 0.6, h: 0.85, fontSize: 14, valign: "middle" });
s.addNotes("Source: src/global/feature-flags/featureFlags.ts in the Betway automation repo. Context sent: region and runner (local or ci). This answers 'why test by hand what automation could check': the roadmap moves the repetitive per-country checks into automation, driven by the same flags.");

// =============== 15. Roadmap ===============
pres.addSection({ title: "Roadmap" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Roadmap" });
s.addText("Roadmap: from demo to real UAT features", { placeholder: "title" });
sub(s, "Proposed phases and dates, to agree with the RagingRiver team");
const phases = [
  ["Done", "Nov 2026", "Demo built", ["Read-only UAT walkthrough", "9 flags across 12 country sites", "Automation reads 5 qa- flags"], C.accent1],
  ["Now", "Dec 2026", "QA walkthrough", ["QAs run all 11 scenarios","Edge cases and defects logged", "Questions become backlog"], C.accent1],
  ["Phase 2", "Jan 2027", "Pilot in UAT", ["One real feature, e.g. bet limits", "Add a UAT environment", "One login per tester"], C.accent2],
  ["Phase 3", "Feb–Mar 2027", "Expand", ["Booking Codes, Jackpots, Boosted Odds per country", "Automation covers flag combinations"], C.accent2],
  ["Phase 4", "Q2 2027", "Govern", ["Paid tier decision", "Change approvals, SSO with Entra ID", "Projects per brand family"], C.accent4],
];
s.addShape(pres.shapes.LINE, { x: M + 0.2, y: 2.35, w: CW - 0.4, h: 0, line: { color: "C9D6D0", width: 2 }, objectName: "timeline" });
phases.forEach(([tag, when, h, items, col], i) => {
  const x = M + i * 2.45, w = 2.25;
  s.addShape(pres.shapes.OVAL, { x: x + 0.05, y: 2.17, w: 0.36, h: 0.36, fill: { color: col }, line: { color: HEX.lt1, width: 2 }, objectName: `ph-dot-${i}` });
  txt(s, tag, { x, y: 1.7, w, h: 0.3, fontSize: 13, bold: true, color: col });
  card(s, x, 2.8, w, 3.5, C.background2, `ph-card-${i}`);
  txt(s, when, { x: x + 0.2, y: 2.95, w: w - 0.4, h: 0.3, fontSize: 12, color: C.accent4 });
  txt(s, h, { x: x + 0.2, y: 3.25, w: w - 0.4, h: 0.45, fontSize: 17, bold: true, color: C.text2 });
  txt(s, items.map((t, k) => ({ text: t, options: { bullet: { indent: 14 }, breakLine: k < items.length - 1 } })), { x: x + 0.2, y: 3.8, w: w - 0.3, h: 2.4, fontSize: 13, paraSpaceAfter: 6 });
});
s.addNotes("Dates are a proposal. Phase 2 is the important one for QA: the first time they test a flag against the real UAT dashboard and sites rather than the demo. Phase 3 picks up the event-management features they asked about. Phase 4 needs a commercial decision on the paid Unleash tier.");

// =============== 16. Close ===============
s = pres.addSlide({ masterName: "SECTION_DARK", sectionTitle: "Roadmap" });
s.addText("What we need from you", { placeholder: "title" });
s.addText("Run the checklist this week, then help us pick the pilot", { placeholder: "body" });
const asks = [
  ["1", "Run TC-01 to TC-11", "Log results in the shared sheet"],
  ["2", "Rank the UAT pages", "Which ones should become flags first"],
  ["3", "Name your event cases", "The event features you most need switched per country"],
  ["4", "Nominate a QA owner", "One person for the Phase 2 pilot"],
];
asks.forEach(([n, h, d], i) => {
  const x = M + i * 3.07, y = 5.05;
  dot(s, x, y, n, C.accent1, C.background1, `ask-dot-${n}`, 0.5);
  txt(s, h, { x: x + 0.65, y: y - 0.02, w: 2.3, h: 0.55, fontSize: 15, bold: true, color: C.background1, valign: "middle" });
  txt(s, d, { x: x + 0.65, y: y + 0.55, w: 2.3, h: 0.7, fontSize: 13, color: C.accent5 });
});
s.addNotes("Close with the asks. Share the checklist (slide 6) after the session, and collect their answers on items 2 and 3 to rank Phase 3.");

(async () => {
  await pres.writeFile({ fileName: OUT });
  if (APPLY_THEME) {
    const { applyTheme } = require(APPLY_THEME);
    await applyTheme(OUT, THEME);
  }
  console.log("wrote", OUT);
})();
