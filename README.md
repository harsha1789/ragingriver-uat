# Raging River × Unleash

A local demo of feature flags for a multi-country sportsbook, built on [Unleash](https://github.com/Unleash/unleash).

- `unleash-demo/`: 12 country sites side by side, plus a remote control for the flags. See [its README](unleash-demo/README.md) for the demo script.
- `sync-bridge/`: a proof of concept that copies a per-country setting from Unleash into a stand-in config store.

Some files are deliberately not in this repo. **You only need to create one of them, `.demo-token`, and the seed script does it for you.**

## Setup after cloning

You need Node.js 20 or later, Python 3, and Docker (or another way to run Unleash).

**1. Start Unleash** on port 4242. Skip this if you already have it running.

```bash
git clone https://github.com/Unleash/unleash.git
cd unleash
docker compose up -d
```

**2. Seed the flags and create the token.** From the root of this repo:

```bash
cd unleash-demo
python3 seed.py
```

This creates the demo flags and writes `unleash-demo/.demo-token`. It is safe to run again: existing flags are left alone. If your Unleash has a different address or login, pass `--url`, `--user` and `--password`.

**3. Start the demo** (still in `unleash-demo`):

```bash
node server.mjs
```

Open http://localhost:4320 for the sites and http://localhost:4320/control for the remote control.

**4. Optional: start the sync bridge.** In a second terminal, from the root of this repo:

```bash
cd sync-bridge
node bridge.mjs
```

Open http://localhost:4330. It uses the same `.demo-token`, so do step 2 first. By default it only writes to the local `config-store.json`.

## Files that are not in this repo

| Missing file or folder | What it is | Needed to run? | How to get it |
|---|---|---|---|
| `unleash-demo/.demo-token` | Unleash frontend token | **Yes** | Created by `python3 seed.py`, or set `UNLEASH_TOKEN` |
| `sync-bridge/node_modules/` | Installed packages | Only to record videos | `cd sync-bridge && npm ci` |
| `unleash-demo/qa-img/events-visibility.png` | Screenshot for one slide | Only to rebuild the QA deck | Ask the repo owner |
| `unleash-demo/RagingRiver-QA-Walkthrough.pptx` | Finished QA deck | No | Ask the repo owner |
| `FINDINGS.md` | Internal notes | No | Ask the repo owner |
| `screenshots/` | Internal reference images | No | Ask the repo owner |
| `region-config/` | Internal reference data | No | Ask the repo owner |

If you are given any of these, put them at the exact paths above. `.gitignore` already covers them. Never commit them or force-add them.

## Optional settings

Set these as environment variables. The scripts do not read a `.env` file.

| Variable | Default | Used by |
|---|---|---|
| `UNLEASH_URL` | `http://localhost:4242` | Demo and bridge |
| `UNLEASH_TOKEN` | Contents of `.demo-token` | Demo and bridge |
| `UNLEASH_ADMIN_USER` | `admin` | Demo and bridge |
| `UNLEASH_ADMIN_PASSWORD` | Unleash's local default | Demo and bridge |
| `PORT` | `4320` (demo), `4330` (bridge) | Demo and bridge |
| `POLL_MS` | `4000` | Bridge |
| `BRIDGE_MODE` | `sim` | Bridge. Keep `sim`; live writes are not implemented |

## Troubleshooting

- **`ENOENT ... .demo-token`**: the token has not been created. Run step 2.
- **`Login failed` from `seed.py`**: pass your Unleash login with `--user` and `--password`.
- **`Cannot find module 'pptxgenjs'`**: only the deck scripts need it. In `unleash-demo`, run `npm install --no-save pptxgenjs`.
- **`build-deck.js` fails on `apply_theme.js`**: it points to a theme script on the author's computer, so it will not run elsewhere without editing.
- **Recording scripts fail**: `record.mjs` and `record-film.mjs` need `npm ci`, Google Chrome, and Unleash and the bridge running on their default ports with Unleash's default local login.
