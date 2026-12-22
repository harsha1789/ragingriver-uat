const pptxgen = require("pptxgenjs");
const { applyTheme } = require("/Users/h.toshniwal/.claude/skills/synced/c694ad27-0611-4258-bd0f-282aba31b7ff_d589792d-29a6-4035-91ed-a92c94e4dd8e/pptx/scripts/apply_theme.js");

const OUT = process.argv[2] || "deck.pptx";

const THEME = {
  name: "RagingRiver Pitch",
  headFontFace: "Arial",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "16201C", lt1: "FFFFFF",
    dk2: "0E3B2C", lt2: "EEF4F1",
    accent1: "13A36E", // pitch green: ON
    accent2: "F29D2E", // amber: low limit / payload
    accent3: "E04848", // red: kill switch / OFF
    accent4: "5B6B66", // slate: muted text
    accent5: "B8E6D2", // mint tint
    accent6: "2B6CB0",
    hlink: "13A36E", folHlink: "0E3B2C",
  },
};
const HEX = THEME.colors;

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.33 x 7.5
pres.title = "RagingRiver × ZensarConfigManager: sportsbook flag demo";
pres.author = "Zensar";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;

const W = 13.333, M = 0.6;

// ---------- layouts ----------
pres.defineSlideMaster({
  title: "TITLE_DARK",
  background: { color: C.text2 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", align: "left", x: M, y: 1.7, w: 11.5, h: 2.0, fontSize: 44, bold: true, color: C.background1, valign: "bottom", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: M, y: 3.95, w: 11.5, h: 0.9, fontSize: 20, color: C.accent5, valign: "top", margin: 0 }, text: "" } },
  ],
});

pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: C.background1 },
  margin: [0.5, M, 0.6, M],
  objects: [
    { placeholder: { options: { name: "title", type: "title", align: "left", x: M, y: 0.4, w: W - 2 * M, h: 0.85, fontSize: 36, bold: true, color: C.text2, valign: "middle", margin: 0 }, text: "" } },
    { text: { text: "RagingRiver × ZensarConfigManager · sportsbook demo", options: { x: M, y: 7.0, w: 8, h: 0.3, fontSize: 10, color: C.accent4, margin: 0 } } },
  ],
  slideNumber: { x: W - M - 0.6, y: 7.0, w: 0.6, h: 0.3, fontSize: 10, color: C.accent4, align: "right" },
});

// ---------- helpers ----------
const card = (s, x, y, w, h, fill, name) =>
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.12, fill: { color: fill }, line: { type: "none" }, objectName: name });

const txt = (s, text, o) => s.addText(text, Object.assign({ isTextBox: true, margin: 0, valign: "top" }, o));

const chip = (s, x, y, label, fill, color, name, w = 0.78) => {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 0.5, rectRadius: 0.25, fill: { color: fill }, line: { type: "none" }, objectName: name });
  txt(s, label, { x, y, w, h: 0.5, fontSize: 15, bold: true, color, align: "center", valign: "middle" });
};

const COUNTRIES = ["ZA", "NG", "KE", "GH", "TZ", "ZM", "UG", "MW", "MZ", "BW", "NA", "CM"];

// =============== 1. Title ===============
pres.addSection({ title: "Opening" });
let s = pres.addSlide({ masterName: "TITLE_DARK", sectionTitle: "Opening" });
s.addText("Change any BetWay country in one second, without a deploy", { placeholder: "title" });
s.addText("RagingRiver × ZensarConfigManager · live sportsbook demo across 12 country sites", { placeholder: "body" });
COUNTRIES.forEach((c, i) => chip(s, M + i * 0.95, 0.9, c, i < 3 ? C.accent1 : C.background1, i < 3 ? C.background1 : C.text2, `chip-${c}`, 0.8));
s.addNotes("Fifteen-minute demo. Twelve BetWay country sites side by side, the same brands and countries the RagingRiver UAT back-office splits its config by. Every flag change shows on each country within about a second.");

// =============== 2. Problem ===============
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Opening" });
s.addText("Today, per-country behaviour lives in back-office grids", { placeholder: "title" });
// stat column
card(s, M, 1.6, 3.6, 5.0, C.text2, "stat-card");
txt(s, "41", { x: M + 0.4, y: 1.95, w: 2.8, h: 1.3, fontSize: 72, bold: true, color: C.background1, fontFace: "Arial" });
txt(s, "brands in UAT, each one a country, each with its own Brand filter and grids", { x: M + 0.4, y: 3.3, w: 2.8, h: 1.1, fontSize: 15, color: C.accent5 });
txt(s, "550", { x: M + 0.4, y: 4.45, w: 2.8, h: 1.0, fontSize: 54, bold: true, color: C.accent2, fontFace: "Arial" });
txt(s, "permissions on one shared UAT account", { x: M + 0.4, y: 5.5, w: 2.8, h: 0.8, fontSize: 15, color: C.accent5 });

const problems = [
  ["Grids lag the brand switch", "After switching brand, the Kenya query still showed the South Africa row. It's easy to read the wrong country's values."],
  ["Audit dates aren't real", "editedDateTime showed the time the page was viewed, not when the row was changed."],
  ["Environments are mixed", "UAT widgets call a dev API, and some UAT site URLs point at synapse-dev."],
  ["Change means grid edit or deploy", "Turning a feature on for one country is a manual grid change, with no rollout, no kill switch and no clean history."],
];
problems.forEach(([h, b], i) => {
  const col = i % 2, row = Math.floor(i / 2);
  const x = M + 4.0 + col * 4.25, y = 1.6 + row * 2.6, w = 3.95, hh = 2.3;
  card(s, x, y, w, hh, C.background2, `problem-${i}`);
  s.addShape(pres.shapes.OVAL, { x: x + 0.3, y: y + 0.3, w: 0.42, h: 0.42, fill: { color: C.accent3 }, line: { type: "none" }, objectName: `problem-dot-${i}` });
  txt(s, String(i + 1), { x: x + 0.3, y: y + 0.3, w: 0.42, h: 0.42, fontSize: 14, bold: true, color: C.background1, align: "center", valign: "middle" });
  txt(s, h, { x: x + 0.9, y: y + 0.3, w: w - 1.2, h: 0.45, fontSize: 18, bold: true, color: C.text2, valign: "middle" });
  txt(s, b, { x: x + 0.3, y: y + 0.95, w: w - 0.6, h: hh - 1.15, fontSize: 14, color: C.text1 });
});
s.addNotes("Two minutes. Everything here comes from read-only exploration of the UAT back-office (see FINDINGS.md). Config is split by brand, and each brand is one country. Grids lag behind the brand switch, audit dates aren't real, and dev URLs are mixed into UAT. Changing behaviour per country means a grid edit or a deploy.");

// =============== 3. Setup ===============
pres.addSection({ title: "The demo" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "The demo" });
s.addText("One flag service, twelve country sites, one-second refresh", { placeholder: "title" });
const boxes = [
  ["Remote control", "localhost:4320/control\nSwitches, rollout slider, country buttons", C.background2, C.text2],
  ["ZensarConfigManager", "Open-source Unleash underneath\nFlags, segments, payloads, event log", C.text2, C.background1],
  ["12 BetWay sites", "localhost:4320\nEach card asks for its country's flags every second", C.background2, C.text2],
];
boxes.forEach(([h, b, fill, col], i) => {
  const x = M + i * 4.2, y = 1.8, w = 3.6, h2 = 2.4;
  card(s, x, y, w, h2, fill, `flow-${i}`);
  txt(s, h, { x: x + 0.3, y: y + 0.35, w: w - 0.6, h: 0.5, fontSize: 20, bold: true, color: col });
  txt(s, b, { x: x + 0.3, y: y + 1.0, w: w - 0.6, h: 1.2, fontSize: 14, color: col === C.background1 ? C.accent5 : C.text1, paraSpaceAfter: 6 });
  if (i < 2) s.addShape(pres.shapes.RIGHT_ARROW, { x: x + w + 0.12, y: y + 0.95, w: 0.36, h: 0.5, fill: { color: C.accent1 }, line: { type: "none" }, objectName: `arrow-${i}` });
});
txt(s, "Context sent with every request", { x: M, y: 4.7, w: 6, h: 0.4, fontSize: 18, bold: true, color: C.text2 });
[["country", "ZA, NG, KE … CM"], ["brand", "betway / jackpotcity"], ["userId", "sticky per punter"]].forEach(([k, v], i) => {
  const x = M + i * 4.2;
  card(s, x, 5.25, 3.6, 1.2, C.background2, `ctx-${k}`);
  txt(s, k, { x: x + 0.3, y: 5.4, w: 3.0, h: 0.45, fontSize: 18, bold: true, color: C.accent1, fontFace: "Courier New" });
  txt(s, v, { x: x + 0.3, y: 5.85, w: 3.0, h: 0.4, fontSize: 14, color: C.text1 });
});
s.addNotes("The sites at port 4320 ask the flag service which features are on for each country (context: country, brand, userId). The remote control changes flags through the admin API. RagingRiver flags are kept apart by the rr. prefix, the tag domain:ragingriver and their own frontend token. Country list, currencies, domains and minimum stakes come from the UAT Application Settings page; match, odds and cash-out amounts are made up for display.");

// =============== 4. Flags table ===============
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "The demo" });
s.addText("Nine seeded flags, each one a demo moment", { placeholder: "title" });
const hdr = (t) => ({ text: t, options: { bold: true, color: C.background1, fill: { color: C.text2 } } });
const rows = [
  ["rr.platform.maintenance-banner", "platform", "OFF", "Ops toggle in about 1s"],
  ["rr.sportsbook.build-a-bet", "sportsbook", "ON for country IN [ZA, KE]", "Release by country"],
  ["rr.sportsbook.cash-out", "sportsbook", "ON everywhere", "Kill switch"],
  ["rr.bonus.win-boost", "bonus", "25% gradual, sticky", "Rollout 25% → 50%"],
  ["rr.risk.bet-limits", "risk", "Payload: BW, NA 100,000", "Config as payload"],
  ["rr.sportsbook.betslip-layout", "sportsbook", "A/B: Place bet vs Quick Bet", "Experiment"],
  ["rr.sportsbook.live-streaming", "sportsbook", "Segment rr-tier-1-markets", "Reusable segment"],
  ["rr.risk.uk-feed-auto-settlement", "risk", "Development only", "Environments"],
  ["rr.legacy.betslip-lookup-v1", "sportsbook", "ON, marked stale", "Tech-debt clean-up"],
];
s.addTable(
  [[hdr("Flag"), hdr("Team"), hdr("Production"), hdr("Demo moment")],
   ...rows.map((r, i) => r.map((c, j) => ({ text: c, options: { fontFace: j === 0 ? "Courier New" : undefined, fontSize: j === 0 ? 12 : 13, bold: j === 3, color: j === 3 ? C.accent1 : C.text1, fill: { color: i % 2 ? C.background1 : C.background2 } } })))],
  { x: M, y: 1.5, w: W - 2 * M, colW: [4.3, 1.6, 3.5, 2.73], rowH: 0.5, fontSize: 13, color: C.text1, border: { type: "none" }, valign: "middle", margin: [0, 0.12, 0, 0.12] }
);
s.addNotes("Also seeded: context fields country (12 codes) and brand (betway, jackpotcity), tag type domain, and the segment rr-tier-1-markets. In the dashboard, search rr. or filter by tag domain:ragingriver.");

// =============== 5. Run of show ===============
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "The demo" });
s.addText("Run of show: fifteen minutes, eight moments", { placeholder: "title" });
const steps = [
  ["2", "The problem"], ["1", "Ops toggle"], ["2", "Release by country"], ["1", "Kill switch"],
  ["2", "Gradual rollout"], ["2", "Config as payload"], ["1", "Segment + A/B"], ["2", "Explain + govern"],
];
const total = 13;
let cx = M; const tw = W - 2 * M;
steps.forEach(([min, label], i) => {
  const w = (Number(min) / total) * tw;
  s.addShape(pres.shapes.RECTANGLE, { x: cx, y: 2.0, w: w - 0.06, h: 0.7, fill: { color: i % 2 ? C.accent1 : C.text2 }, line: { type: "none" }, objectName: `bar-${i}` });
  txt(s, `${min} min`, { x: cx, y: 2.0, w: w - 0.06, h: 0.7, fontSize: 14, bold: true, color: C.background1, align: "center", valign: "middle" });
  txt(s, `${i + 1}`, { x: cx, y: 3.0, w: w - 0.06, h: 0.5, fontSize: 24, bold: true, color: C.text2, align: "center" });
  txt(s, label, { x: cx + 0.04, y: 3.5, w: w - 0.14, h: 0.8, fontSize: 14, color: C.text1, align: "center" });
  cx += w;
});
card(s, M, 4.8, tw, 1.6, C.background2, "reset-card");
txt(s, "Reset between rehearsals", { x: M + 0.4, y: 5.0, w: 4, h: 0.45, fontSize: 18, bold: true, color: C.text2 });
txt(s, [
  { text: "Banner OFF", options: { bullet: true, breakLine: true } },
  { text: "Cash Out ON", options: { bullet: true, breakLine: true } },
  { text: "Win Boost 25%", options: { bullet: true } },
], { x: M + 0.4, y: 5.5, w: 4, h: 0.85, fontSize: 14, color: C.text1 });
txt(s, [
  { text: "Build-a-Bet: click any countries you added again to undo them", options: { bullet: true, breakLine: true } },
  { text: "Optional finale: stop Unleash to show resilience", options: { bullet: true } },
], { x: M + 5.0, y: 5.5, w: 6.5, h: 0.85, fontSize: 14, color: C.text1 });
s.addNotes("Thirteen minutes of scripted moments plus two minutes of slack or the optional resilience step.");

// =============== 6. Ops toggle + Kill switch ===============
pres.addSection({ title: "Moments" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Moments" });
s.addText("Ops toggle and kill switch: twelve countries in about a second", { placeholder: "title" });
card(s, M, 1.6, 4.2, 4.9, C.text2, "kill-stat");
txt(s, "~1s", { x: M + 0.4, y: 2.0, w: 3.4, h: 1.6, fontSize: 80, bold: true, color: C.background1, fontFace: "Arial" });
txt(s, "from switch to all twelve sites. No deploy, no grid edits, no per-brand Search.", { x: M + 0.4, y: 3.8, w: 3.4, h: 1.5, fontSize: 16, color: C.accent5 });
const moments = [
  [C.accent2, "Maintenance banner", "rr.platform.maintenance-banner", "Turn it ON: every country site shows the notice. Turn it OFF again."],
  [C.accent3, "Cash Out kill switch", "rr.sportsbook.cash-out", "\"BetRadar is mispricing, cash-out is losing money.\" Switch it OFF and it disappears from 12 countries. Switch it back ON."],
];
moments.forEach(([dot, h, code, b], i) => {
  const x = M + 4.6, y = 1.6 + i * 2.55, w = W - 2 * M - 4.6, hh = 2.3;
  card(s, x, y, w, hh, C.background2, `moment-${i}`);
  s.addShape(pres.shapes.OVAL, { x: x + 0.35, y: y + 0.38, w: 0.36, h: 0.36, fill: { color: dot }, line: { type: "none" }, objectName: `moment-dot-${i}` });
  txt(s, h, { x: x + 0.95, y: y + 0.3, w: w - 1.3, h: 0.5, fontSize: 20, bold: true, color: C.text2, valign: "middle" });
  txt(s, code, { x: x + 0.95, y: y + 0.85, w: w - 1.3, h: 0.35, fontSize: 13, color: C.accent4, fontFace: "Courier New" });
  txt(s, b, { x: x + 0.95, y: y + 1.3, w: w - 1.3, h: 0.85, fontSize: 15, color: C.text1 });
});
s.addNotes("Ops toggle, 1 minute: turn on rr.platform.maintenance-banner, all 12 sites show it, turn it off. Kill switch, 1 minute: BetRadar is mispricing, cash-out is losing money. Switch Cash Out off. It disappears from 12 countries in about 1s, with no deploy and no grid edits. Switch it back on.");

// =============== 7. Release by country ===============
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Moments" });
s.addText("Release by country: Build-a-Bet goes market by market", { placeholder: "title" });
const rowLbl = (y, t) => txt(s, t, { x: M, y, w: 2.2, h: 0.5, fontSize: 16, bold: true, color: C.text2, valign: "middle" });
const live1 = ["ZA", "KE"], live2 = ["ZA", "KE", "NG"];
rowLbl(1.9, "Seeded");
rowLbl(2.8, "After one click");
COUNTRIES.forEach((c, i) => {
  const x = M + 2.3 + i * 0.85;
  chip(s, x, 1.9, c, live1.includes(c) ? C.accent1 : C.background2, live1.includes(c) ? C.background1 : C.accent4, `seed-${c}`, 0.74);
  const added = c === "NG";
  chip(s, x, 2.8, c, live2.includes(c) ? (added ? C.accent2 : C.accent1) : C.background2, live2.includes(c) ? C.background1 : C.accent4, `after-${c}`, 0.74);
});
card(s, M, 3.9, 6.0, 2.6, C.text2, "constraint-card");
txt(s, "The rule in the dashboard", { x: M + 0.4, y: 4.15, w: 5.2, h: 0.45, fontSize: 16, bold: true, color: C.accent5 });
txt(s, "country IN [ZA, KE, NG]", { x: M + 0.4, y: 4.75, w: 5.2, h: 0.6, fontSize: 24, bold: true, color: C.background1, fontFace: "Courier New" });
txt(s, "rr.sportsbook.build-a-bet · production", { x: M + 0.4, y: 5.6, w: 5.2, h: 0.4, fontSize: 13, color: C.accent5, fontFace: "Courier New" });
card(s, M + 6.4, 3.9, W - 2 * M - 6.4, 2.6, C.background2, "release-why");
txt(s, "What changes", { x: M + 6.8, y: 4.15, w: 4.8, h: 0.45, fontSize: 16, bold: true, color: C.text2 });
txt(s, [
  { text: "Click NG on the remote control to add Nigeria", options: { bullet: true, breakLine: true } },
  { text: "One rule replaces twelve brand-by-brand grid edits", options: { bullet: true, breakLine: true } },
  { text: "Every change lands in the event log with who and when", options: { bullet: true } },
], { x: M + 6.8, y: 4.7, w: 4.8, h: 1.6, fontSize: 15, color: C.text1, paraSpaceAfter: 6 });
s.addNotes("Two minutes. Build-a-Bet is live in ZA and KE only. On the remote control, click NG to add Nigeria. In the dashboard, show the country IN constraint.");

// =============== 8. Gradual rollout ===============
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Moments" });
s.addText("Gradual rollout: Win Boost from 25% to 50% of punters", { placeholder: "title" });
s.addChart(pres.charts.DOUGHNUT, [{ name: "Before", labels: ["Win Boost", "Not yet"], values: [25, 75] }], {
  x: M, y: 1.6, w: 3.6, h: 3.6, holeSize: 62, chartColors: [HEX.accent1, HEX.lt2], showLegend: false, showValue: false, showPercent: false, showTitle: false,
  dataBorder: { pt: 0, color: "FFFFFF" }, objectName: "donut-25",
});
s.addChart(pres.charts.DOUGHNUT, [{ name: "After", labels: ["Win Boost", "Not yet"], values: [50, 50] }], {
  x: M + 4.2, y: 1.6, w: 3.6, h: 3.6, holeSize: 62, chartColors: [HEX.accent1, HEX.lt2], showLegend: false, showValue: false, showPercent: false, showTitle: false,
  dataBorder: { pt: 0, color: "FFFFFF" }, objectName: "donut-50",
});
txt(s, "25%", { x: M + 0.8, y: 3.0, w: 2.0, h: 0.8, fontSize: 36, bold: true, color: C.text2, align: "center", valign: "middle" });
txt(s, "50%", { x: M + 5.0, y: 3.0, w: 2.0, h: 0.8, fontSize: 36, bold: true, color: C.accent1, align: "center", valign: "middle" });
txt(s, "Seeded", { x: M, y: 5.35, w: 3.6, h: 0.4, fontSize: 15, color: C.accent4, align: "center" });
txt(s, "After one slider move", { x: M + 4.2, y: 5.35, w: 3.6, h: 0.4, fontSize: 15, color: C.accent4, align: "center" });
card(s, M + 8.4, 1.6, W - 2 * M - 8.4, 4.9, C.background2, "rollout-why");
txt(s, "Sticky on userId", { x: M + 8.8, y: 1.95, w: 3.0, h: 0.5, fontSize: 20, bold: true, color: C.text2 });
txt(s, "Punters who had Win Boost at 25% keep it at 50%. The rollout only adds people, so nobody sees the feature flicker on and off.", { x: M + 8.8, y: 2.6, w: 3.0, h: 2.2, fontSize: 15, color: C.text1 });
txt(s, "rr.bonus.win-boost", { x: M + 8.8, y: 5.7, w: 3.0, h: 0.4, fontSize: 13, color: C.accent4, fontFace: "Courier New" });
s.addNotes("Two minutes. Move the Win Boost slider from 25% to 50%. The same punters keep it (stickiness on userId).");

// =============== 9. Config as payload ===============
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Moments" });
s.addText("Config as a payload: max stake per country comes from the flag", { placeholder: "title" });
const maxBet = COUNTRIES.map((c) => (c === "BW" || c === "NA" ? 100000 : 1000000));
s.addChart(pres.charts.BAR, [
  { name: "Standard limit", labels: COUNTRIES, values: maxBet.map((v) => (v === 1000000 ? v : 0)) },
  { name: "Low-limit market", labels: COUNTRIES, values: maxBet.map((v) => (v === 100000 ? v : 0)) },
], {
  x: M, y: 1.5, w: 7.9, h: 5.1, barDir: "col", barGrouping: "stacked", barGapWidthPct: 45,
  chartColors: [HEX.dk2, HEX.accent2],
  showTitle: true, title: "Max stake served by rr.risk.bet-limits", titleFontSize: 14, titleColor: HEX.dk2, titleFontFace: "+mn-lt",
  showLegend: true, legendPos: "b", legendFontSize: 12, legendFontFace: "+mn-lt", legendColor: HEX.accent4,
  catAxisLabelColor: HEX.accent4, valAxisLabelColor: HEX.accent4, catAxisLabelFontSize: 12, valAxisLabelFontSize: 11,
  catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt",
  valAxisLabelFormatCode: "#,##0", valGridLine: { color: "DCE6E1", size: 0.5 }, catGridLine: { style: "none" },
  valAxisMaxVal: 1000000, objectName: "bet-limit-chart",
});
card(s, M + 8.3, 1.5, W - 2 * M - 8.3, 2.5, C.text2, "payload-card");
txt(s, "Payload for BW, NA", { x: M + 8.65, y: 1.75, w: 3.4, h: 0.4, fontSize: 15, bold: true, color: C.accent5 });
txt(s, '{ "maxBet": 100000 }', { x: M + 8.65, y: 2.3, w: 3.4, h: 0.6, fontSize: 20, bold: true, color: C.accent2, fontFace: "Courier New" });
txt(s, "Everyone else: 1,000,000", { x: M + 8.65, y: 3.1, w: 3.4, h: 0.5, fontSize: 15, color: C.background1 });
card(s, M + 8.3, 4.3, W - 2 * M - 8.3, 2.3, C.background2, "payload-why");
txt(s, "These are the Application Settings values from UAT. Edit the payload in the dashboard and the stake limit on the card changes, with no deploy.", { x: M + 8.65, y: 4.55, w: 3.4, h: 1.9, fontSize: 15, color: C.text1 });
s.addNotes("Two minutes. Botswana and Namibia show a 100,000 max stake (orange); everyone else 1,000,000. That's the Application Settings value from UAT, served by rr.risk.bet-limits. In the dashboard, change the payload and the stake limit on the card changes.");

// =============== 10. Segment + experiment ===============
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Moments" });
s.addText("Reusable segments and A/B tests from the same flags", { placeholder: "title" });
card(s, M, 1.6, 5.9, 4.9, C.background2, "segment-card");
txt(s, "Segment: rr-tier-1-markets", { x: M + 0.4, y: 1.9, w: 5.1, h: 0.5, fontSize: 20, bold: true, color: C.text2 });
txt(s, "\"Watch live\" shows only in tier-1 markets. Define the list once, reuse it on any flag.", { x: M + 0.4, y: 2.55, w: 5.1, h: 0.9, fontSize: 15, color: C.text1 });
["ZA", "NG", "KE"].forEach((c, i) => chip(s, M + 0.4 + i * 1.0, 3.75, c, C.accent1, C.background1, `tier1-${c}`, 0.85));
txt(s, "rr.sportsbook.live-streaming", { x: M + 0.4, y: 5.7, w: 5.1, h: 0.4, fontSize: 13, color: C.accent4, fontFace: "Courier New" });
card(s, M + 6.3, 1.6, W - 2 * M - 6.3, 4.9, C.background2, "ab-card");
txt(s, "Experiment: betslip button", { x: M + 6.7, y: 1.9, w: 5.0, h: 0.5, fontSize: 20, bold: true, color: C.text2 });
txt(s, "Each punter is put in one variant and stays there.", { x: M + 6.7, y: 2.55, w: 5.0, h: 0.9, fontSize: 15, color: C.text1 });
s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M + 6.7, y: 3.6, w: 2.3, h: 0.8, rectRadius: 0.12, fill: { color: C.text2 }, line: { type: "none" }, objectName: "btn-a" });
txt(s, "Place bet", { x: M + 6.7, y: 3.6, w: 2.3, h: 0.8, fontSize: 18, bold: true, color: C.background1, align: "center", valign: "middle" });
s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: M + 9.3, y: 3.6, w: 2.3, h: 0.8, rectRadius: 0.12, fill: { color: C.accent2 }, line: { type: "none" }, objectName: "btn-b" });
txt(s, "⚡ Quick Bet", { x: M + 9.3, y: 3.6, w: 2.3, h: 0.8, fontSize: 18, bold: true, color: C.text1, align: "center", valign: "middle" });
txt(s, "Variant A", { x: M + 6.7, y: 4.5, w: 2.3, h: 0.4, fontSize: 13, color: C.accent4, align: "center" });
txt(s, "Variant B", { x: M + 9.3, y: 4.5, w: 2.3, h: 0.4, fontSize: 13, color: C.accent4, align: "center" });
txt(s, "rr.sportsbook.betslip-layout", { x: M + 6.7, y: 5.7, w: 5.0, h: 0.4, fontSize: 13, color: C.accent4, fontFace: "Courier New" });
s.addNotes("One minute. Watch live appears only in tier-1 markets via the reusable segment. The betslip button is an A/B test.");

// =============== 11. Explain + govern ===============
pres.addSection({ title: "Close" });
s = pres.addSlide({ masterName: "CONTENT", sectionTitle: "Close" });
s.addText("Explain and govern: every answer has a reason and a history", { placeholder: "title" });
const gov = [
  ["Playground", "Ask \"what does country=BW get?\" and see which rule gave Botswana the low limit."],
  ["Event log", "Who changed what and when, with real timestamps, unlike the UAT grids."],
  ["Stale flags", "rr.legacy.betslip-lookup-v1 is marked stale: a clean-up candidate, not hidden tech debt."],
  ["Tags and tokens", "Filter by domain:ragingriver. RagingRiver flags have their own prefix and frontend token."],
  ["Environments", "rr.risk.uk-feed-auto-settlement is on in development only, so it can't leak to production."],
  ["Resilience", "Stop the flag service: the header turns red, but the sites keep serving the last known flags."],
];
gov.forEach(([h, b], i) => {
  const col = i % 3, row = Math.floor(i / 3);
  const w = (W - 2 * M - 0.8) / 3, x = M + col * (w + 0.4), y = 1.6 + row * 2.55, hh = 2.3;
  card(s, x, y, w, hh, row === 1 && col === 2 ? C.text2 : C.background2, `gov-${i}`);
  const dark = row === 1 && col === 2;
  s.addShape(pres.shapes.OVAL, { x: x + 0.3, y: y + 0.33, w: 0.32, h: 0.32, fill: { color: dark ? C.accent3 : C.accent1 }, line: { type: "none" }, objectName: `gov-dot-${i}` });
  txt(s, h, { x: x + 0.8, y: y + 0.25, w: w - 1.1, h: 0.5, fontSize: 19, bold: true, color: dark ? C.background1 : C.text2, valign: "middle" });
  txt(s, b, { x: x + 0.3, y: y + 0.95, w: w - 0.6, h: hh - 1.1, fontSize: 15, color: dark ? C.accent5 : C.text1 });
});
s.addNotes("Two minutes. Playground with country=BW shows why BW gets the low limit. Event log: who changed what and when, with real timestamps. The stale flag shows clean-up. Filter by tag domain:ragingriver. Optional: stop Unleash; the header turns red but the sites keep serving last known flags.");

// =============== 12. Next steps ===============
s = pres.addSlide({ masterName: "TITLE_DARK", sectionTitle: "Close" });
s.addText("From demo to pilot", { placeholder: "title" });
s.addText("Suggested next steps for the RagingRiver team", { placeholder: "body" });
const next = [
  ["Pick a pilot flag", "One real feature, released country by country in UAT"],
  ["Move one setting", "Serve an Application Settings value, like max bet, as a payload"],
  ["Decide the tier", "Projects per business unit, change approvals and SSO need paid Unleash"],
];
next.forEach(([h, b], i) => {
  const w = 3.75, x = M + i * (w + 0.3), y = 5.25;
  card(s, x, y, w, 1.65, "1A4D3B", `next-${i}`);
  txt(s, `${i + 1}  ${h}`, { x: x + 0.3, y: y + 0.2, w: w - 0.6, h: 0.45, fontSize: 18, bold: true, color: C.background1 });
  txt(s, b, { x: x + 0.3, y: y + 0.7, w: w - 0.6, h: 0.85, fontSize: 14, color: C.accent5 });
});
s.addNotes("This demo uses tags because the open-source edition has a single project. Projects per business unit (Betway, Jackpot City), change approvals and SSO need the paid tier. These next steps are suggestions to open the discussion.");

(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
})();
