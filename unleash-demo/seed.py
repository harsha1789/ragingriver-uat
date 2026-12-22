#!/usr/bin/env python3
"""Seed a local Unleash (OSS) with the RagingRiver sportsbook demo: 12 BetWay country sites,
flags targeted by country, the same way the RagingRiver back-office splits config by brand.
Safe to re-run: anything that already exists is skipped.

Usage: python3 seed.py [--url http://localhost:4242] [--user admin] [--password unleash4all]
"""
import argparse
import http.cookiejar
import json
import os
import sys
import urllib.error
import urllib.request

PROJECT = "default"  # OSS has one project; RagingRiver flags use the "rr." prefix and tag domain:ragingriver
COUNTRIES = ["ZA", "NG", "KE", "GH", "TZ", "ZM", "UG", "MW", "MZ", "BW", "NA", "CM"]
TIER_1 = ["ZA", "NG", "KE"]


def json_payload(obj):
    return {"type": "json", "value": json.dumps(obj)}


FLAGS = [
    {
        "name": "rr.platform.maintenance-banner",
        "type": "operational", "team": "platform",
        "description": "Site-wide maintenance notice on every BetWay country site. Ops flips it on during incidents.",
        "envs": {
            "development": {"on": True, "strategies": [{"name": "default"}]},
            "production": {"on": False, "strategies": [{"name": "default"}]},
        },
    },
    {
        "name": "rr.sportsbook.build-a-bet",
        "type": "release", "team": "sportsbook",
        "description": "Build-a-Bet on the betslip. Released country by country: ZA and KE first.",
        "envs": {
            "development": {"on": True, "strategies": [{"name": "default"}]},
            "production": {"on": True, "strategies": [{
                "name": "default",
                "constraints": [{"contextName": "country", "operator": "IN", "values": ["ZA", "KE"]}],
            }]},
        },
    },
    {
        "name": "rr.sportsbook.cash-out",
        "type": "operational", "team": "sportsbook",
        "description": "Cash Out button on open bets. Kill switch if a price feed (BetRadar / BetwayUK) misbehaves.",
        "envs": {
            "development": {"on": True, "strategies": [{"name": "default"}]},
            "production": {"on": True, "strategies": [{"name": "default"}]},
        },
    },
    {
        "name": "rr.bonus.win-boost",
        "type": "release", "team": "bonus",
        "description": "Win Boost on multi-bets. Gradual rollout across punters, sticky on userId.",
        "envs": {
            "development": {"on": True, "strategies": [{"name": "default"}]},
            "production": {"on": True, "strategies": [{
                "name": "flexibleRollout",
                "parameters": {"rollout": "25", "stickiness": "userId", "groupId": "rr.bonus.win-boost"},
            }]},
        },
    },
    {
        "name": "rr.risk.bet-limits",
        "type": "permission", "team": "risk",
        "description": "Per-country bet limits as a flag payload. BW and NA cap max bet at 100,000; everyone else 1,000,000 (matches UAT Application Settings).",
        "envs": {
            "development": {"on": True, "strategies": [{"name": "default"}]},
            "production": {"on": True, "strategies": [
                {
                    "name": "flexibleRollout", "title": "Low-limit markets",
                    "parameters": {"rollout": "100", "stickiness": "default", "groupId": "rr.risk.bet-limits"},
                    "constraints": [{"contextName": "country", "operator": "IN", "values": ["BW", "NA"]}],
                    "variants": [{"name": "low-limit", "weight": 1000, "weightType": "variable", "stickiness": "default",
                                  "payload": json_payload({"maxBet": 100000})}],
                },
                {
                    "name": "flexibleRollout", "title": "Standard markets",
                    "parameters": {"rollout": "100", "stickiness": "default", "groupId": "rr.risk.bet-limits"},
                    "variants": [{"name": "standard", "weight": 1000, "weightType": "variable", "stickiness": "default",
                                  "payload": json_payload({"maxBet": 1000000})}],
                },
            ]},
        },
    },
    {
        "name": "rr.sportsbook.betslip-layout",
        "type": "experiment", "team": "sportsbook",
        "description": "A/B test: classic betslip vs one-tap Quick Bet.",
        "envs": {
            "development": {"on": True, "strategies": [{"name": "default"}]},
            "production": {"on": True, "strategies": [{
                "name": "flexibleRollout",
                "parameters": {"rollout": "100", "stickiness": "userId", "groupId": "rr.sportsbook.betslip-layout"},
                "variants": [
                    {"name": "classic", "weight": 500, "weightType": "variable", "stickiness": "userId",
                     "payload": {"type": "string", "value": "Place bet"}},
                    {"name": "quick-bet", "weight": 500, "weightType": "variable", "stickiness": "userId",
                     "payload": {"type": "string", "value": "⚡ Quick Bet"}},
                ],
            }]},
        },
    },
    {
        "name": "rr.sportsbook.live-streaming",
        "type": "release", "team": "sportsbook",
        "description": "Live match streaming, only in tier-1 markets (segment).",
        "envs": {
            "development": {"on": True, "strategies": [{"name": "default"}]},
            "production": {"on": True, "strategies": [{"name": "default", "segment": "rr-tier-1-markets"}]},
        },
    },
    {
        "name": "rr.risk.uk-feed-auto-settlement",
        "type": "operational", "team": "risk",
        "description": "Automatic settlement from the UK feed. Still being validated in development only.",
        "envs": {"development": {"on": True, "strategies": [{"name": "default"}]}},
    },
    {
        "name": "rr.legacy.betslip-lookup-v1",
        "type": "release", "team": "sportsbook",
        "description": "Old betslip lookup screen. Fully rolled out long ago; marked stale to show clean-up.",
        "stale": True,
        "envs": {
            "development": {"on": True, "strategies": [{"name": "default"}]},
            "production": {"on": True, "strategies": [{"name": "default"}]},
        },
    },
]


class Api:
    def __init__(self, base):
        self.base = base.rstrip("/")
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))

    def call(self, method, path, body=None):
        data = json.dumps(body).encode() if body is not None else None
        req = urllib.request.Request(self.base + path, data=data, method=method)
        if data is not None:
            req.add_header("Content-Type", "application/json")
        try:
            with self.opener.open(req) as res:
                raw = res.read()
                return res.status, json.loads(raw) if raw else None
        except urllib.error.HTTPError as err:
            raw = err.read()
            try:
                return err.code, json.loads(raw)
            except ValueError:
                return err.code, raw.decode(errors="replace")


def ok(status):
    return 200 <= status < 300


def step(label, status, body, skip_codes=(409,)):
    if ok(status):
        print(f"  ✓ {label}")
    elif status in skip_codes:
        print(f"  · {label} (already exists)")
    else:
        print(f"  ✗ {label}: HTTP {status} {body}")
        sys.exit(1)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--url", default="http://localhost:4242")
    p.add_argument("--user", default="admin")
    p.add_argument("--password", default="unleash4all")
    args = p.parse_args()

    api = Api(args.url)
    status, body = api.call("POST", "/auth/simple/login", {"username": args.user, "password": args.password})
    if not ok(status):
        sys.exit(f"Login failed: HTTP {status} {body}")
    print("Logged in.")

    print("Tag types:")
    step("team", *api.call("POST", "/api/admin/tag-types", {"name": "team", "description": "Owning team"}))
    step("domain", *api.call("POST", "/api/admin/tag-types", {"name": "domain", "description": "Demo domain / product line"}))

    print("Context fields:")
    step("country", *api.call("POST", "/api/admin/context", {
        "name": "country", "description": "BetWay country site (brand) the punter is on",
        "legalValues": [{"value": c} for c in COUNTRIES]}))
    step("brand", *api.call("POST", "/api/admin/context", {
        "name": "brand", "description": "Brand family",
        "legalValues": [{"value": "betway"}, {"value": "jackpotcity"}]}))

    print("Segment 'rr-tier-1-markets':")
    _, segs = api.call("GET", "/api/admin/segments")
    segment_ids = {s["name"]: s["id"] for s in segs["segments"]}
    if "rr-tier-1-markets" not in segment_ids:
        status, body = api.call("POST", "/api/admin/segments", {
            "name": "rr-tier-1-markets",
            "description": "RagingRiver tier-1 markets: South Africa, Nigeria, Kenya",
            "constraints": [{"contextName": "country", "operator": "IN", "values": TIER_1}],
        })
        step("rr-tier-1-markets", status, body)
        segment_ids["rr-tier-1-markets"] = body["id"]
    else:
        print("  · rr-tier-1-markets (already exists)")

    base = f"/api/admin/projects/{PROJECT}/features"
    for flag in FLAGS:
        name = flag["name"]
        print(f"Flag {name}:")
        status, body = api.call("POST", base, {"name": name, "type": flag["type"], "description": flag["description"]})
        step("create", status, body)
        if not ok(status):
            continue  # leave existing flags exactly as they are
        for tag in ({"type": "team", "value": flag["team"]}, {"type": "domain", "value": "ragingriver"}):
            step(f"tag {tag['type']}:{tag['value']}", *api.call("POST", f"/api/admin/features/{name}/tags", tag))
        for env, cfg in flag["envs"].items():
            for strat in cfg["strategies"]:
                payload = {k: strat[k] for k in ("name", "title") if k in strat}
                payload.update({"parameters": strat.get("parameters", {}), "constraints": strat.get("constraints", []),
                                "variants": strat.get("variants", [])})
                if "segment" in strat:
                    payload["segments"] = [segment_ids[strat["segment"]]]
                step(f"{env}: strategy {strat.get('title', strat['name'])}",
                     *api.call("POST", f"{base}/{name}/environments/{env}/strategies", payload))
            step(f"{env}: {'on' if cfg['on'] else 'off'}",
                 *api.call("POST", f"{base}/{name}/environments/{env}/{'on' if cfg['on'] else 'off'}"))
        if flag.get("stale"):
            step("mark stale", *api.call("PATCH", f"{base}/{name}", [{"op": "replace", "path": "/stale", "value": True}]))

    print("Frontend API token for the demo app:")
    _, tokens = api.call("GET", "/api/admin/api-tokens")
    existing = next((t for t in tokens["tokens"] if t["tokenName"] == "ragingriver-demo-app"), None)
    if existing:
        token = existing["secret"]
        print("  · ragingriver-demo-app (already exists)")
    else:
        status, body = api.call("POST", "/api/admin/api-tokens", {
            "tokenName": "ragingriver-demo-app", "type": "frontend", "environment": "production", "projects": [PROJECT]})
        step("ragingriver-demo-app", status, body)
        token = body["secret"]
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".demo-token"), "w") as fh:
        fh.write(token)
    print("\nDone. Token saved to .demo-token (used by server.mjs).")


if __name__ == "__main__":
    main()
