# Draft Duel

A head-to-head market game on Solana. 2 to 4 players join a table and each puts in the same USDC entry fee. Every player is secretly dealt 5 random long-tail tokens and picks 3. Nobody sees anyone else's picks. For 5 minutes prices move live and everyone watches a leaderboard. At the end all baskets flip at once and the ranking decides the payout.

Built for **MagicBlock Solana Blitz v11** (theme: Play the Market, Entertainment Finance). Submission deadline: **Dec 22, 11:00 GMT+1**.

| Players | 1st  | 2nd | 3rd | 4th |
| ------- | ---- | --- | --- | --- |
| 2       | 100% | 0   | -   | -   |
| 3       | 70%  | 30% | 0   | -   |
| 4       | 60%  | 30% | 10% | 0   |

## How it uses MagicBlock

| Primitive   | Where                    | What the player sees                                  |
| ----------- | ------------------------ | ----------------------------------------------------- |
| VRF         | Dealing each hand        | Card-dealing animation with a "Verified random" badge |
| Private ER  | Hands and picks          | "Picks encrypted" badge, then the simultaneous reveal |
| Zero-fee ER | `submit_draft`, `settle` | "0 fee" confirmation toast                            |

## Honest limitations

- Price snapshots are signed by a keeper key using CoinGecko prices. Oracle integration (Pyth where available) is planned.
- Postgres is an index and a cache. Chain state is the source of truth. Postgres never stores hands or unrevealed picks.
- Winners are paid in USDC, not in the underlying tokens.

## Architecture in one picture

```
Browser (Vite + React + TS + Tailwind)
   |--> Express API (REST + SSE) <--> Postgres
   |--> Solana devnet: config, table, vault, USDC escrow, payouts
   |--> MagicBlock Private ER: hands, picks, live game state

Express server
   |-- Routes: auth, tokens, prices, tables, profile, dev progress
   |-- Workers: priceFetcher, snapshot, keeper, crank, bots, indexer, progression
```

Money stays on the base layer. Game state is delegated to the rollup. The full design is in [`docs/draft-duel-architecture.md`](docs/draft-duel-architecture.md). Read it before you start.

## Repo layout

```
draft-duel/
|-- contracts/           openapi.yaml and program IDL (shared, BE owns)
|-- design/reference/    img1..img7 theme references (not shipped)
|-- progress/tasks.json  tracker seed and export
|-- programs/draft_duel/ Anchor program
|-- tests/               deal.ts, scoring.ts, full-flow.ts
|-- server/              Express + Postgres + workers
|-- app/                 Vite + React frontend
|-- docs/                architecture doc
```

## Who owns what

| Developer  | Owns                                                         |
| ---------- | ------------------------------------------------------------ |
| **Dev FE** | `app/`, theme, UI kit, mocks, `design/reference/`            |
| **Dev BE** | `programs/`, `server/`, `contracts/`, keeper, bots, database |

`contracts/openapi.yaml` is the handshake between the two. Dev BE publishes it first. Dev FE builds against a mock server generated from it, then switches to real routes as each one lands.

## Getting started

### Prerequisites

- Node 20+
- pnpm (or npm)
- Postgres 15+ (local, or a managed instance)
- Rust, Solana CLI and Anchor (Dev BE)
- A Solana wallet with devnet SOL and devnet USDC
- A CoinGecko API key

> MagicBlock SDK package names and commands change quickly. Check docs.magicblock.gg before installing anything for the program or the ER connection.

### Install

```bash
git clone <repo-url> draft-duel
cd draft-duel
pnpm install
```

### Environment

Copy the examples and fill them in:

```bash
cp server/.env.example server/.env
cp app/.env.example app/.env
```

**`server/.env`**

| Variable               | Purpose                           |
| ---------------------- | --------------------------------- |
| `DATABASE_URL`         | Postgres connection string        |
| `JWT_SECRET`           | Signs auth tokens                 |
| `SOLANA_RPC_URL`       | Devnet RPC                        |
| `ER_RPC_URL`           | MagicBlock Private ER endpoint    |
| `PROGRAM_ID`           | Deployed `draft_duel` program     |
| `USDC_MINT`            | Devnet USDC mint                  |
| `KEEPER_KEYPAIR`       | Keeper signing key (never commit) |
| `BOT_KEYPAIRS`         | Bot player keys (never commit)    |
| `COINGECKO_API_KEY`    | Price source                      |
| `DEV_PROGRESS`         | `true` to enable `/dev/*` routes  |
| `DEV_WALLET_ALLOWLIST` | The two developer wallets         |

**`app/.env`**

| Variable              | Purpose                           |
| --------------------- | --------------------------------- |
| `VITE_API_URL`        | Express base URL                  |
| `VITE_SOLANA_RPC_URL` | Devnet RPC                        |
| `VITE_ER_RPC_URL`     | Private ER endpoint               |
| `VITE_PROGRAM_ID`     | Program ID                        |
| `VITE_USE_MOCKS`      | `true` to use the MSW mock server |
| `VITE_DEV_PROGRESS`   | `true` to show `/dev/progress`    |

### Run

```bash
# Database
pnpm --filter server migrate        # run SQL migrations
pnpm --filter server seed           # seed token pool, quests, achievements, dev tasks

# Backend (API + workers)
pnpm --filter server dev

# Frontend (set VITE_USE_MOCKS=true to run without the backend)
pnpm --filter app dev

# Anchor program (Dev BE)
anchor build
anchor test
```

## Daily workflow

1. Open `/dev/progress` and press **Start session**.
2. Pick tasks from your own track. Each task has an ID such as `FE-07` or `BE-04`.
3. Branch per task: `fe/FE-07-league-card`, `be/BE-04-vrf-deal`.
4. Open a pull request. The template asks for the task ID and a **Design ref** (for example `img5`, or "extends theme").
5. When your side of a contract is done, mark the task done. When both sides are done, the contract turns **ready** and the other developer is notified in the session summary.
6. Run the contract check, then mark it **integrated**.
7. Press **End session**, read the summary, and commit the exported `progress/tasks.json`:

```bash
pnpm progress:export
git add progress/tasks.json && git commit -m "progress: end of session"
```

The tracker has three tracks: **Frontend**, **Backend**, and **Integration**. A feature counts fully only once it is integrated.

## Design theme: "Arcane Arena"

Dark fantasy-game HUD: violet glass panels, silver filigree frames, gold for money.

- Violet = game and system. **Gold = USDC only.** Silver = ranking and status. Green = done or winning. Red = losing.
- Fonts: Barlow Condensed (numbers and labels), Barlow (body).
- Tokens live in `app/tailwind.config.ts`. Never use raw hex codes inside components.
- The images in `design/reference/` are **style inspiration only**. Do not import them into the app, and do not ship any artwork from them. All icons are original SVG.
- Start every component with a reference comment, for example `/** ref: img5 (League card) */`.

| Ref    | Shows                            |
| ------ | -------------------------------- |
| `img1` | Season banner and countdown card |
| `img2` | Daily quests and achievements    |
| `img3` | Full dashboard                   |
| `img4` | League, gems and gold overview   |
| `img5` | League card                      |
| `img6` | Gems card                        |
| `img7` | Gold card                        |

## Rules that must not break

1. **No hands or unrevealed picks** in Postgres, logs, API responses or analytics before Settled.
2. Bots use the same private flow as human players.
3. Chain state wins any disagreement with the database.
4. Gold styling is for real money only.
5. Never commit keypairs. `KEEPER_KEYPAIR` and `BOT_KEYPAIRS` live only in env.

## Never cut

The hidden draft, the VRF deal, the bots, USDC escrow and payout, the live leaderboard. If time runs out, cut in this order: achievements, quests, league tiers and Gems, event cards, table codes, 3-way payout, cancel flow, Pyth.

## Deployment

| Part     | Host                   | Notes                                          |
| -------- | ---------------------- | ---------------------------------------------- |
| Frontend | Vercel                 | Set the `VITE_*` variables                     |
| Backend  | Railway, Render or Fly | Must be a long-running process. Not serverless |
| Database | Managed Postgres       | Run migrations on deploy                       |
| Program  | Solana devnet          | Record the program ID in both `.env` files     |

## Submission checklist

- [ ] Live link works with no setup and has a "Play vs bots" button
- [ ] 60-second demo opens with the hidden draft and the VRF deal
- [ ] Submission text names VRF, Private ER and zero-fee transactions
- [ ] Mentions the fit with CoinGecko's Long Tail hackathon
- [ ] States that price snapshots are keeper-signed
- [ ] Submitted at https://build.magicblock.app/?stage=blitz#submit before the deadline

## License

To be decided.
