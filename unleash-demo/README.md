# RagingRiver × Unleash: sportsbook demo kit

The second domain demo, after the Northwind storefront (`~/unleash-vp-demo`).
It shows **12 BetWay country sites side by side**: the same brands and countries the RagingRiver UAT back-office splits its config by (see `../FINDINGS.md`).
Every flag change is visible per country within about a second.

## Setup

```bash
# 1. Unleash running locally (from ~/unleash): dashboard http://localhost:3000, API :4242
# 2. Seed once (safe to re-run; never touches existing flags)
cd ~/ragingriver-uat/unleash-demo
python3 seed.py
# 3. Start the demo
node server.mjs            # sites: http://localhost:4320   remote control: http://localhost:4320/control
```

It runs next to the Northwind demo (port 4310). Both use the same Unleash.

## What was seeded

The open-source Unleash has a single project (`default`). RagingRiver flags are kept apart by:
- the `rr.` name prefix;
- the tag `domain:ragingriver`;
- their own frontend token, `ragingriver-demo-app`.

In the dashboard, search `rr.` or filter by that tag.

| Flag | Team | Production | Demo moment |
|---|---|---|---|
| `rr.platform.maintenance-banner` | platform | OFF | Ops toggle in about 1s |
| `rr.sportsbook.build-a-bet` | sportsbook | ON for `country IN [ZA, KE]` | **Release by country** |
| `rr.sportsbook.cash-out` | sportsbook | ON everywhere | **Kill switch** ("BetRadar feed is mispricing") |
| `rr.bonus.win-boost` | bonus | 25% gradual rollout, sticky | Rollout 25% → 50% |
| `rr.risk.bet-limits` | risk | Payload: BW and NA max 100,000; others 1,000,000 | **Per-country config as a flag payload** |
| `rr.sportsbook.betslip-layout` | sportsbook | A/B: "Place bet" vs "⚡ Quick Bet" | Experiment |
| `rr.sportsbook.live-streaming` | sportsbook | Segment `rr-tier-1-markets` (ZA, NG, KE) | Reusable segment |
| `rr.risk.uk-feed-auto-settlement` | risk | Development only | Environments |
| `rr.legacy.betslip-lookup-v1` | sportsbook | ON, marked **stale** | Tech-debt clean-up |

Also seeded:
- context fields `country` (12 codes) and `brand` (betway, jackpotcity);
- tag type `domain`;
- segment `rr-tier-1-markets`.

## Run of show (15 min)

1. **The problem (2 min).** Today RagingRiver config lives in back-office grids per brand. In UAT we saw grids lag behind the brand switch, audit dates that aren't real, and dev URLs mixed into UAT. Changing behaviour per country means a grid edit or a deploy.
2. **Ops toggle (1 min).** Turn on `rr.platform.maintenance-banner`. All 12 sites show it. Turn it off.
3. **Release by country (2 min).** Build-a-Bet is live in ZA and KE only. On the remote control, click **NG** to add Nigeria. In the dashboard, show the `country IN` constraint.
4. **Kill switch (1 min).** "BetRadar is mispricing, cash-out is losing money." Switch Cash Out **off**. It disappears from 12 countries in about 1s, with no deploy and no grid edits. Switch it back on.
5. **Gradual rollout (2 min).** Win Boost slider from 25% to 50%. The same punters keep it (stickiness).
6. **Config as payload (2 min).** Botswana and Namibia show a 100,000 max stake (orange); everyone else 1,000,000. That's the Application Settings value from UAT, served by `rr.risk.bet-limits`. In the dashboard, change the payload, and the stake limit on the card changes.
7. **Segment and experiment (1 min).** "Watch live" only in tier-1 markets. The betslip button is an A/B test.
8. **Explain and govern (2 min).**
   - **Playground** with `country=BW` shows why BW gets the low limit.
   - **Event log**: who changed what and when, with real timestamps (unlike the UAT grids).
   - The stale flag shows clean-up.
   - Filter by tag `domain:ragingriver`.
9. **Resilience (optional).** Stop Unleash. The header turns red, but the sites keep serving the last known flags.

## Reset between rehearsals

On the remote control:
- banner **off**;
- Cash Out **on**;
- Win Boost **25%**;
- Build-a-Bet: undo any countries you added (click them again).

## Notes

- The country list, currencies, domains and minimum stakes come from the UAT **Application Settings** page. The match, odds and cash-out amounts are made up for display.
- Projects per business unit (Betway, Jackpot City), change approvals and SSO need the paid Unleash tier. This demo uses tags instead.
