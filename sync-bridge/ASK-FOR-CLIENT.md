# RagingRiver × Unleash — Config Governance POC

**What the attached video shows (≈45s):** a working proof of concept where per-country
configuration (starting with **max bet** for **ZA** and **NA**) is controlled in one place,
Unleash, and flows automatically into the config the sites use.

In the video:
1. **Baseline** — ZA max bet 1,000,000, NA 100,000, matching your UAT Application Settings.
2. **Change once, it propagates** — ZA is raised to 2,000,000 in Unleash; it applies automatically,
   with no grid editing and no deployment, and only ZA is affected.
3. **Drift control** — a direct grid edit (to 500,000) is detected, logged, and reconciled back to
   the governed value, so config can't silently diverge.
4. **Audit** — every change is stamped `automated-config-sync` — a real service identity, not a
   shared human login.

> The video is recorded against a **stand-in** copy of the config loaded with your real UAT values.
> It demonstrates the mechanism exactly; it does **not** touch your systems.

## What we need from you to run this against your real UAT

Three small things. None requires an SDK in your sites, and none requires us to drive your UI.

1. **One UAT config endpoint** — authenticated, to **read and update `maximumBetAmount` for a
   country**. The save logic already exists behind the dashboard; we just need it reachable as an
   API. (One route is enough to start.)
2. **A scoped service account** — permission limited to that one setting, UAT only. All writes then
   appear in your audit trail as an automated process, not as a shared user.
3. **Propagation detail** — confirmation of how a config change reaches the sites (cache / Cloudflare
   purge), and the expected delay, so we can measure it.

## Proposed pilot

- **Scope:** one setting (`maximumBetAmount`), two countries (ZA, NA), **UAT only**, 2–4 weeks.
- **Success:** a change made in Unleash appears on the site within an agreed time; every change is
  attributable; rollback is one click; a direct grid edit is always caught as drift.
- **Not in this pilot:** writing any other setting or country; anything in production.

## Where this goes next

Once the pilot is trusted, the larger prize is the sites reading flags from Unleash directly —
instant kill switches, release-by-country, and gradual rollouts — which this foundation leads to.
