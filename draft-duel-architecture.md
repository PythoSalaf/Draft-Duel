# Draft Duel: Architecture Plan (v2)

Hackathon: MagicBlock Solana Blitz v11 (theme: Play the Market, Entertainment Finance)
Deadline: Dec 22, 11:00 GMT+1
Team: 2 developers. **Dev FE** owns the app. **Dev BE** owns the Anchor program, the Express + Postgres server and the keeper (confirmed).

> SDK names and macros below are from memory. Check them against docs.magicblock.gg before coding, since MagicBlock's APIs change quickly.

### What changed in v2

1. New visual theme, "Arcane Arena", derived from the 7 reference images (section 6).
2. Backend is now **Express.js + Postgres** (section 3). The keeper becomes workers inside that server.
3. New **in-app Progress section** with separate Frontend and Backend tracks that merge into an Integration track (section 8).
4. Build plan, repo layout and cut list reworked for two developers (sections 5, 9, 10).
5. Every UI task cites a reference image (section 7).
6. Decisions confirmed: Dev BE owns the Anchor program, the reference images are style inspiration only (all icons are original), and Gold = USDC, Gems = Duel points (section 14).

---

## 0. The idea

2 to 4 players join a table and each puts in the same entry fee. Each player is secretly dealt 5 random long-tail tokens and picks 3. Nobody sees anyone else's picks until the lock. For 5 minutes, prices move live and everyone watches a leaderboard. At the end all baskets flip at once, and the ranking decides the payout.

| Players | 1st  | 2nd | 3rd | 4th |
| ------- | ---- | --- | --- | --- |
| 2       | 100% | 0   | -   | -   |
| 3       | 70%  | 30% | 0   | -   |
| 4       | 60%  | 30% | 10% | 0   |

## 1. System overview

```
Browser (Vite + React + TS + Tailwind)
   |  wallet adapter, @solana/web3.js, Anchor client
   |--> Express API (REST + SSE)  <--> Postgres
   |--> Solana devnet (base layer): config, table, vault, USDC escrow, payouts
   |--> MagicBlock Private ER (TEE): hands, picks, live game state

Express server (Node + TS)
   |-- REST API: auth, tables, prices, profile, quests, dev progress
   |-- Workers: price fetcher (CoinGecko), keeper (lock/settle), crank, bots, chain indexer
   |-- Postgres: off-chain index, price history, profiles, progress
```

**Rules**

1. Money stays on the base layer. Game state is delegated to the rollup. If a bug hits game state, funds are still safe in the vault.
2. **Postgres never holds hands or picks before the reveal.** It is an index and a cache, not a source of truth. Chain state wins any disagreement. Bots follow the same private flow as humans.

## 2. Solana program: `draft_duel` (single Anchor program)

Unchanged from v1 except where noted.

### Accounts (PDAs)

```rust
Config {
  authority: Pubkey, keeper: Pubkey, usdc_mint: Pubkey,
  fee_bps: u16, token_pool: [u8; 12],
}

Table {
  id: u64, host: Pubkey, status: Status,
  entry_fee: u64, max_players: u8, player_count: u8, pot: u64,
  token_ids: [u8; 12],
  start_prices: [u64; 12],
  end_prices:   [u64; 12],
  draft_deadline: i64, round_end: i64,
  rankings: [Pubkey; 4],
}
// seeds: ["table", id]

Seat {
  table: Pubkey, player: Pubkey,
  hand:  [u8; 5],                 // private
  picks: [u8; 3],                 // private until reveal
  locked: bool, submitted_at: i64,
  score_bps: i64, rank: u8, claimed: bool,
}
// seeds: ["seat", table, player]

Vault: USDC token account owned by the Table PDA
```

`Status`: `Open -> Dealing -> Drafting -> Live -> Settled`

### Instructions

| #   | Instruction         | Layer | What it does                                                                                                                 |
| --- | ------------------- | ----- | ---------------------------------------------------------------------------------------------------------------------------- |
| 1   | `initialize_config` | Base  | One-time setup of keeper key, mint, fee                                                                                      |
| 2   | `create_table`      | Base  | Creates table and vault, picks the 12-token pool                                                                             |
| 3   | `join_table`        | Base  | Transfers entry fee to vault, creates the Seat                                                                               |
| 4   | `start_table`       | Base  | Host or full table. Delegates Table and Seats to the ER, status = Dealing                                                    |
| 5   | `request_deal`      | ER    | Requests VRF randomness                                                                                                      |
| 6   | `callback_deal`     | ER    | VRF callback. Writes each player's 5-token hand, status = Drafting                                                           |
| 7   | `submit_draft`      | ER    | Player sends 3 indices that must be in their hand. Stored privately                                                          |
| 8   | `lock_table`        | ER    | Keeper only. Writes `start_prices`, sets `round_end = now + 300`, status = Live                                              |
| 9   | `settle`            | ER    | Keeper only, after `round_end`. Writes `end_prices`, computes % gain per basket, ranks players, then `commit_and_undelegate` |
| 10  | `claim_payout`      | Base  | Pays from vault using the split table. Handles 2, 3 and 4 players                                                            |
| 11  | `cancel_table`      | Base  | Refunds if the table never started                                                                                           |

### Key logic

**Deal.** Use the VRF output to pick 5 distinct indices out of 12 for each seat. Shared tokens are allowed across players, but not within one hand.

**Score.**

```
score_bps = sum over 3 picks of ((end - start) * 10_000 / start) / 3
```

Integer math only. Ties are broken by the earlier `submit_draft`.

**Guards**

- `submit_draft` must run before `draft_deadline`, and picks must be a subset of the hand.
- `lock_table` and `settle` require `signer == config.keeper`.
- `claim_payout` requires status Settled and `claimed == false`.
- If a player misses the draft deadline, auto-pick the first 3 cards of their hand.

### MagicBlock primitives (highlight these)

| Primitive   | Used in                          | Shown in the UI as                                                      |
| ----------- | -------------------------------- | ----------------------------------------------------------------------- |
| VRF         | `request_deal` / `callback_deal` | Card-dealing animation with a "Verified random" badge                   |
| Private ER  | Hands and picks                  | "Your picks are encrypted" badge and the simultaneous reveal at the end |
| Zero-fee ER | `submit_draft`, `settle`         | "0 fee, 12 ms" confirmation toast                                       |

## 3. Backend: Express.js + Postgres

### 3.1 What the backend is for

The chain is the source of truth for money and game state. The backend does the things a chain is bad at:

- Fetches and caches CoinGecko prices, stores history, serves live prices to the UI.
- Runs the keeper: signs `lock_table` and `settle`, runs the settlement crank.
- Runs bot players with server-held keypairs, through the same private flow.
- Indexes chain events into Postgres so lobbies, profiles and history load fast.
- Owns off-chain progression: Arena League points, daily quests, achievements.
- Hosts the dev Progress API (section 8).

### 3.2 Stack

| Concern    | Choice                                                                                                                                                                  |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Server     | Express + TypeScript                                                                                                                                                    |
| DB access  | `pg` plus `node-pg-migrate` (plain SQL migrations, no ORM to debug)                                                                                                     |
| Validation | `zod`, with the OpenAPI spec generated from the schemas                                                                                                                 |
| Auth       | Sign-in with wallet: `GET /auth/nonce`, `POST /auth/verify` (signed message) returns a JWT                                                                              |
| Realtime   | Server-Sent Events for prices, lobby and leaderboard (simpler than WebSockets, enough here)                                                                             |
| Jobs       | In-process workers with `node-cron` and a Postgres advisory lock so only one keeper runs                                                                                |
| Hosting    | Frontend on Vercel. Backend on Railway, Render or Fly with managed Postgres. Do **not** put the backend on serverless: the crank and keeper need a long-running process |

### 3.3 Postgres schema (v1)

```sql
users(wallet text pk, handle text, points int default 0, league text default 'bronze_3',
      created_at timestamptz)

token_pool(token_id smallint pk, coingecko_id text, symbol text, name text,
           icon_url text, active bool)

price_cache(token_id smallint pk, usd numeric, fetched_at timestamptz)
price_snapshots(id bigserial pk, table_pda text, kind text check (kind in ('start','end')),
                prices jsonb, fetched_at timestamptz, keeper_sig text)

tables_index(table_pda text pk, id bigint, host text, status text, entry_fee bigint,
             max_players smallint, player_count smallint, pot bigint,
             pool smallint[], draft_deadline timestamptz, round_end timestamptz,
             updated_at timestamptz)

seats_index(table_pda text, player text, is_bot bool, locked bool,
            rank smallint null, score_bps bigint null, claimed bool,
            revealed_picks smallint[] null,   -- filled ONLY after settle
            primary key (table_pda, player))

chain_events(signature text, ix_index int, slot bigint, kind text, payload jsonb,
             primary key (signature, ix_index))   -- idempotent indexer

quests(id text pk, title text, xp int, target int, kind text)
user_quests(wallet text, quest_id text, day date, progress int, done bool,
            primary key (wallet, quest_id, day))
achievements(id text pk, title text, icon text, threshold int)
user_achievements(wallet text, achievement_id text, earned_at timestamptz,
                  primary key (wallet, achievement_id))

dev_tasks, dev_sessions, dev_session_events   -- see section 8
```

There is deliberately no column for a hand or for unrevealed picks.

### 3.4 REST API (the contract between the two developers)

All routes are defined first in `contracts/openapi.yaml`. Frontend codes against a mock of this file until the real route lands.

| Area        | Route                                                    | Notes                                                                   |
| ----------- | -------------------------------------------------------- | ----------------------------------------------------------------------- |
| Auth        | `GET /auth/nonce`, `POST /auth/verify`                   | Wallet signature to JWT                                                 |
| Tokens      | `GET /tokens`                                            | The long-tail pool: symbol, name, icon, current price                   |
| Prices      | `GET /prices`, `GET /prices/stream` (SSE)                | Live prices for a table's 12 tokens                                     |
| Tables      | `GET /tables`, `GET /tables/:id`, `POST /tables/bot`     | `POST /tables/bot` creates and fills a table with bots ("Play vs bots") |
| Lobby       | `GET /tables/:id/stream` (SSE)                           | Seat joins, status changes                                              |
| Live        | `GET /tables/:id/leaderboard` (SSE)                      | Rank only. Never returns picks before reveal                            |
| Result      | `GET /tables/:id/result`                                 | Rankings, revealed baskets, payout split. Only after Settled            |
| Profile     | `GET /me`, `GET /me/history`                             | League, points, balances, past duels                                    |
| Progression | `GET /me/quests`, `GET /me/achievements`, `GET /leagues` | Arena League and dailies                                                |
| Dev         | `/dev/*`                                                 | Section 8. Disabled unless `DEV_PROGRESS=true`                          |

Live rank is computed by the keeper from authorised reads of the Private ER. The server streams the rank and nothing else, and logs no picks.

### 3.5 Workers (the old "keeper service")

| Worker         | Job                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------- |
| `priceFetcher` | Polls CoinGecko for the active pool, writes `price_cache`, backs off on rate limits         |
| `snapshot`     | Builds the signed start and end snapshots for `lock_table` and `settle`                     |
| `keeper`       | Watches tables: starts the deal flow, sends `lock_table` when drafting ends                 |
| `crank`        | Sends `settle` when `round_end` passes, then schedules payout availability                  |
| `bots`         | Joins, drafts and locks for bot seats with keypairs from env, same private flow as humans   |
| `indexer`      | Subscribes to program logs, upserts `tables_index` and `seats_index`, writes `chain_events` |
| `progression`  | After Settled: awards league points, advances quests, grants achievements                   |

## 4. Price source (the weak point)

Long-tail tokens often have no Pyth feed. For the MVP, the keeper fetches CoinGecko prices and writes them through `lock_table` and `settle`, signed by the keeper key. Every snapshot is also stored in `price_snapshots` so anyone can audit it.

- Upgrade path: use Pyth feeds for tokens that have them, keep the keeper for the rest.
- Be honest in the submission: "price snapshots are keeper-signed, oracle integration planned."
- Pay winners in USDC rather than the underlying tokens.

## 5. Repo structure

```
draft-duel/
|-- contracts/             openapi.yaml, program IDL   (shared, both devs read, BE owns)
|-- design/reference/      img1.webp ... img7.webp     (theme references, section 7)
|-- progress/tasks.json    seed + export for the in-app tracker (section 8)
|-- programs/draft_duel/src/
|   |-- lib.rs  errors.rs
|   |-- state/          config.rs  table.rs  seat.rs
|   |-- instructions/   (11 files, one per instruction)
|   |-- utils/          scoring.rs  payout.rs  deal.rs
|-- tests/              deal.ts  scoring.ts  full-flow.ts
|-- server/                                          (Dev BE)
|   |-- migrations/
|   |-- src/
|       app.ts  index.ts  config.ts
|       db/          pool.ts  queries/
|       routes/      auth.ts  tokens.ts  prices.ts  tables.ts  me.ts  dev.ts
|       middleware/  auth.ts  validate.ts  devOnly.ts
|       services/    coingecko.ts  scoring.ts  progression.ts  progress.ts
|       workers/     priceFetcher.ts  snapshot.ts  keeper.ts  crank.ts
|                    bots.ts  indexer.ts  progression.ts
|-- app/src/                                         (Dev FE)
      main.tsx  App.tsx
      theme/        tokens.css  fonts.css
      lib/          api.ts  program.ts  erConnection.ts  sse.ts  format.ts
      mocks/        handlers.ts                       (MSW, generated from openapi.yaml)
      hooks/        useTable.ts  useSeat.ts  useCountdown.ts
                    useLivePrices.ts  useLeaderboard.ts  useProfile.ts
      store/        gameStore.ts                      (Zustand)
      pages/        Home.tsx  Lobby.tsx  Table.tsx  Profile.tsx  DevProgress.tsx
      components/
        ui/         GlassPanel.tsx  Flourish.tsx  PillProgress.tsx  TierBar.tsx
                    Chip.tsx  StatusBadge.tsx  CurrencyCard.tsx  CountdownCard.tsx
                    RankShield.tsx  Watermark.tsx  GlowWave.tsx
        table/      TableHeader.tsx  SeatRing.tsx  PotDisplay.tsx
        draft/      HandGrid.tsx  TokenCard.tsx  PickSlots.tsx
                    LockButton.tsx  PrivacyBadge.tsx
        live/       Countdown.tsx  Leaderboard.tsx  PriceTicker.tsx
        reveal/     RevealBoard.tsx  BasketCard.tsx
        result/     PayoutPanel.tsx  ClaimButton.tsx
        profile/    LeagueCard.tsx  QuestCard.tsx  AchievementsStrip.tsx
        dev/        ProgressDashboard.tsx  TrackPanel.tsx  SessionSummary.tsx
        common/     WalletButton.tsx  Toast.tsx  BotFillButton.tsx
```

One component per file, Tailwind-only styling. Theme values live in `tailwind.config.ts` (fed by `theme/tokens.css`), never as hex codes inside components.

## 6. Visual theme: "Arcane Arena"

Derived from the 7 reference images: a dark fantasy-game HUD with violet glass panels, silver filigree frames, and gold for anything that is money. Values are sampled by eye from the images, so verify them with an eyedropper on the originals before locking.

### 6.1 Color tokens

| Token                        | Hex                   | Where it appears in the references        |
| ---------------------------- | --------------------- | ----------------------------------------- |
| `void`                       | `#070A14`             | Page background in img4 to img7           |
| `night`                      | `#120B2B`             | Deep violet backdrops (img1, img2, img4)  |
| `panel-top` / `panel-bottom` | `#2B1766` / `#170C3A` | Glass panel gradient                      |
| `violet-500`                 | `#7C3AED`             | Progress fills, active states             |
| `violet-400`                 | `#A78BFA`             | Highlights, glow, links                   |
| `violet-300`                 | `#C4B5FD`             | 1px panel borders (at about 35% opacity)  |
| `silver-100`                 | `#E9E6F5`             | Primary headings, rank shield, flourishes |
| `silver-400`                 | `#A9A5C2`             | Secondary text, tier labels               |
| `gold-400`                   | `#E8B84A`             | Currency, laurels, ornate gem settings    |
| `gold-900`                   | `#1A0F06`             | Gold card background (img7)               |
| `success`                    | `#3DDC97`             | Completed check badges (img2)             |
| `blood`                      | `#B3122E`             | Blood Moon event accents (img3)           |
| `danger`                     | `#FF5C7A`             | Losing basket, errors                     |

**Color meaning is fixed.** Violet = game and system. Gold = real money (USDC). Silver = ranking and status. Green = done or winning. Red = losing. Do not use gold for anything that is not money.

### 6.2 Type

- **Display, numbers, labels:** Barlow Condensed (600 and 700). Used for "PLATINUM II", "03:42:18", "128,450" in the references. Always `font-variant-numeric: tabular-nums` so prices and timers do not jitter.
- **Body:** Barlow (400 and 500).
- Headings are sentence case with wide tracking only on small tier labels. Section names stay short ("Daily quests", "Arena league").
- Scale: 12 / 14 / 16 / 20 / 28 / 44 / 72 (72 for the countdown).

### 6.3 Shape and surface

- **GlassPanel** (every card): radius 28px for hero panels, 20px for inner cards. 1px border `violet-300/35`. Background: vertical gradient `panel-top` to `panel-bottom` at 85% opacity, `backdrop-blur-md`, a faint top inner highlight, and a soft dark drop shadow (offset down, not a grey default). See img4 and img5.
- **Flourish**: the ornate ornament centered on the top and bottom edges of a panel. Silver for status panels (img5), gold for currency panels (img6, img7). Used on **hero panels only**: the League card, the Countdown card, currency cards, the Reveal board. Never on small list rows, or the effect is lost.
- **GlowWave**: a thin luminous curve crossing the lower third of a panel (violet on league and gems, amber on gold). One per panel, decorative, `aria-hidden`.
- **Watermark**: oversized, low-opacity vertical word at the screen edge ("PLATINUM" in img1 to img4). We use the current phase: DRAFT, LIVE, REVEAL, VICTORY.
- Ambient backdrop: dark gradient plus a large blurred violet glow. The red moon and castle art in img1 and img3 is **event-only** (Blood Moon tables), not the default.

### 6.4 Core components, mapped to the references

| Component                | Reference                 | Draft Duel use                                                                                                                      |
| ------------------------ | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `RankShield` + `TierBar` | img4, img5                | Arena League card: tier name, 4-segment pill bar (III, II, I, Diamond), "160 pts to Platinum I" with laurels                        |
| `CurrencyCard` (gold)    | img4, img7                | **Gold = USDC balance and winnings**                                                                                                |
| `CurrencyCard` (gems)    | img4, img6                | **Gems = Duel points** (off-chain progression from Postgres)                                                                        |
| `CountdownCard`          | img1 (bottom card)        | Round timer: label "ROUND ENDS IN", large `04:12`. Chest icon becomes a stack of coins                                              |
| Season banner            | img1 (top card)           | Table progress: label "TABLE 7", title is the phase, bar is `Open > Dealing > Drafting > Live > Settled`, right label "Phase 3 / 5" |
| `QuestCard`              | img2, img3                | Daily challenges: "+400 XP" chip top-left, green check when done, ACTIVE badge, thin progress bar, "2 of 3 done, resets in 9h"      |
| `AchievementsStrip`      | img2, img3                | Row of 5 medal icons with "86 of 140" and laurel, "View all"                                                                        |
| Dashboard bento          | img3                      | Home and Profile layout: modular grid of glass panels                                                                               |
| Event card               | img3 ("Blood Moon Night") | Featured table or tournament with a Join button                                                                                     |
| Ranking list             | img3 (bottom right)       | Live leaderboard rows and the Reveal ranking                                                                                        |
| Inventory tiles          | img3                      | The 5-card hand (TokenCard)                                                                                                         |

### 6.5 Draft Duel specific extensions (not in the references, built in the same language)

- **TokenCard:** 3:4 glass card, token icon in a silver-ringed medallion, symbol in Barlow Condensed, price. Selected state: violet glow plus a gold corner gem. Dealt cards flip in sequence with the "Verified random" badge.
- **PickSlots:** three dark recessed slots in a silver frame, matching the pill-bar inset style.
- **PrivacyBadge:** small silver lock chip, "Picks encrypted".
- **Leaderboard row:** rank number in a shield micro-icon, handle, a hidden-basket padlock, current % in `success` or `danger`.
- **RevealBoard:** four panels flip at once (this is the hero moment, so this is where the full Flourish and GlowWave treatment goes).
- **Result:** winner panel uses the gold card treatment, with the payout in the large gold numeral style of img7 and a Claim button.
- **Motion:** only on user action or the core moments (deal, lock, reveal). No idle animations on cards. Honor `prefers-reduced-motion`.

### 6.6 Tailwind sketch

```ts
// tailwind.config.ts (excerpt)
theme: { extend: {
  colors: {
    void: '#070A14', night: '#120B2B',
    panel: { top: '#2B1766', bottom: '#170C3A' },
    violet: { 300: '#C4B5FD', 400: '#A78BFA', 500: '#7C3AED' },
    silver: { 100: '#E9E6F5', 400: '#A9A5C2' },
    gold: { 400: '#E8B84A', 900: '#1A0F06' },
    success: '#3DDC97', blood: '#B3122E', danger: '#FF5C7A',
  },
  fontFamily: { display: ['"Barlow Condensed"', 'sans-serif'], body: ['Barlow', 'sans-serif'] },
  borderRadius: { hero: '28px', card: '20px' },
  boxShadow: { panel: '0 18px 40px -12px rgba(0,0,0,.65), inset 0 1px 0 rgba(255,255,255,.08)' },
}}
```

### 6.7 Quality floor

Mobile-first (the references are 4:3 showcases, the app must also work at 390px wide). Visible focus rings in `violet-400`. Text contrast checked on glass panels (use `silver-100` for body on panels, never `violet-300`). Prices and timers never rely on color alone: show a +/- sign too.

### 6.8 Assets

**Decision (confirmed): the images are style inspiration only.** The shield, gem, coin and chest in the references are rendered illustrations by their designer (the images carry a safiru.art credit), so none of that artwork ships. Dev FE rebuilds every icon as original SVG or CSS in the same language: faceted violet gem, silver winged shield, gold coin with a phoenix-free emblem of our own, and a coin stack in place of the chest. Keep the files in `design/reference/` out of the production build (do not import them anywhere under `app/src`). Add an `ICONS` task to FE-01 for this.

## 7. Using the references during development

1. Save the images in `design/reference/` and rename them by content so everyone uses the same numbers:
   - `img1` season banner + chest countdown
   - `img2` daily quests + achievements
   - `img3` full dashboard
   - `img4` league + gems + gold (overview)
   - `img5` league card alone
   - `img6` gems card alone
   - `img7` gold card alone
2. Every UI task in the tracker has a `ref` field (for example `["img5"]`). Every component file starts with a comment: `/** ref: img5 (League card) */`.
3. The PR template has a required "Design ref" line. If a component has no reference, say "extends theme" and name the token rules used.
4. When I help you on a component in a later session, tell me the task ID and I will pull the matching image(s) back into the work.

## 8. In-app Progress section (dev-only)

A dashboard inside the app, at `/dev/progress`, that tracks the project while it is built. It has **three tracks**: Frontend, Backend, and Integration. The first two are separate, so each developer sees only their own work and numbers. The third is where they meet.

### 8.1 Tracks

| Track       | Owner  | Color                | What it measures                      |
| ----------- | ------ | -------------------- | ------------------------------------- |
| Frontend    | Dev FE | violet               | UI tasks (`FE-*`)                     |
| Backend     | Dev BE | gold-outlined silver | Server, DB, workers, program (`BE-*`) |
| Integration | both   | silver               | One item per contract (`INT-*`)       |

(Gold is reserved for money in the player UI. In the dev screen the backend track uses silver-with-gold-trim so the rule is never broken for real balances.)

### 8.2 Task model

```json
{
  "id": "FE-07",
  "track": "frontend",
  "title": "LeagueCard with 4-segment TierBar",
  "weight": 3,
  "status": "todo | doing | done | blocked",
  "depends_on": ["FE-02"],
  "contract": "GET /me",
  "ref": ["img4", "img5"],
  "owner": "fe",
  "done_at": null
}
```

- Progress % of a track = sum of `weight` of done tasks / total `weight`.
- `contract` links an FE task and a BE task to the same endpoint or instruction.

### 8.3 How the tracks unify

Each contract gets one Integration item, derived automatically:

```
waiting   BE or FE side not done yet
ready     both sides done, not yet tested together   -> notifies both devs
integrated  e2e check passed (or ticked manually after a real call works)
```

- The Overall bar is **Integration-weighted**: a feature counts fully only when it is integrated. A feature with a finished UI but no working route stays partial, so nobody is surprised at demo time.
- FE can finish against the mock server first. The moment the real BE task flips to done, the contract turns `ready` and FE gets a notice to switch from `mocks/` to the real API.
- Milestone tiers, shown with the TierBar from img4 and img5: **Prototype > Playable > Demo-ready > Submitted**.
  - Playable = the "never cut" items work end to end.
  - Demo-ready = Playable plus bots, USDC claim, deployed link.

### 8.4 Sessions and the end-of-session report

- Dev presses **Start session** (picks role). The server stores a snapshot of all three tracks.
- Dev presses **End session**. A `SessionSummary` panel (glass hero panel with Flourish) shows:
  - **Your track:** % before and after, tasks completed, still in progress, blocked (with the reason).
  - **Handoffs:** contracts that just became `ready` for the other dev, named plainly ("`GET /tables/:id` is live, FE can switch off the mock").
  - **Unblocked for you:** tasks whose dependencies finished this session.
  - **Overall and Integration:** before and after, and the current milestone tier.
  - **Next up:** the top 3 tasks by weight whose dependencies are met.
  - **Time to deadline.**
- The two devs' summaries are separate, but the Integration and Overall sections are shown to both.
- The tracker's state lives in the repo (`progress/tasks.json`, exported by `npm run progress:export` and committed). Postgres is the working copy. This way the state survives a database reset and any assistant session can be given the file to produce the same report in chat.

### 8.5 Dev API

| Route                            | Purpose                                                      |
| -------------------------------- | ------------------------------------------------------------ |
| `GET /dev/progress`              | All tracks, percentages, tier                                |
| `PATCH /dev/tasks/:id`           | Change status, add a blocked reason                          |
| `POST /dev/sessions`             | Start a session (role)                                       |
| `POST /dev/sessions/:id/end`     | End it, returns the summary payload                          |
| `GET /dev/sessions`              | History                                                      |
| `POST /dev/contracts/:id/verify` | Run the smoke test for one contract and mark it `integrated` |

Guarded by `devOnly` (env flag plus an allowlist of two wallets). Not exposed in the production build.

### 8.6 UI layout (`/dev/progress`)

```
+--------------------------------------------------+
| Overall tier bar (img4/img5 style)   [deadline]  |
|  Prototype -- Playable -- Demo-ready -- Submitted|
+--------------------+-----------------------------+
| Frontend panel     | Backend panel               |
|  pill bar, tasks   |  pill bar, tasks            |
+--------------------+-----------------------------+
| Integration panel: one row per contract          |
|  waiting / ready / integrated, with both owners  |
+--------------------------------------------------+
| [Start session]  [End session]                   |
+--------------------------------------------------+
```

Rows use the QuestCard language from img2 (weight shown as an "+3" chip, check badge when done, ACTIVE badge on the task in progress). The deadline uses the CountdownCard from img1.

### 8.7 Seed tasks (weights in brackets)

**Frontend**

- FE-01 Theme: tokens, fonts, GlassPanel, Flourish, GlowWave, Watermark, original SVG icon set (gem, shield, coin, coin stack) [4] `img4 img5 img6 img7`
- FE-02 Wallet connect, API client, MSW mocks from openapi.yaml [2]
- FE-03 Home: dashboard bento with Create / Join / Play vs bots [3] `img3`
- FE-04 Lobby: SeatRing, entry fee, share link, Start [3] `img1`
- FE-05 Draft: HandGrid, TokenCard, PickSlots, LockButton, 30s timer [5] `img3`
- FE-06 Deal animation + "Verified random" badge [3]
- FE-07 Live: CountdownCard, Leaderboard, PriceTicker [5] `img1 img3`
- FE-08 Reveal board (simultaneous flip) [5] `img5`
- FE-09 Result: PayoutPanel, ClaimButton, gold payout numerals [3] `img7`
- FE-10 BotFillButton and bot table flow [2]
- FE-11 Profile: LeagueCard, CurrencyCards [3] `img4 img5 img6 img7`
- FE-12 Daily quests and achievements strip [2] `img2`
- FE-13 DevProgress dashboard and SessionSummary [3]
- FE-14 Mobile pass, a11y, reduced motion [2]
- FE-15 Deploy to Vercel, demo recording [2]

**Backend**

- BE-01 Express skeleton, config, Postgres pool, migrations, zod, OpenAPI [2]
- BE-02 Wallet-sign auth + JWT [2]
- BE-03 Anchor: state, `create_table`, `join_table`, `claim_payout` [5]
- BE-04 Anchor: delegation, VRF deal, `submit_draft` (**first Private ER proof, do this early**) [8]
- BE-05 Anchor: `lock_table`, `settle`, scoring and payout tests [5]
- BE-06 `priceFetcher` + `GET /tokens`, `/prices`, SSE stream [3]
- BE-07 `snapshot` + `keeper` (lock) [3]
- BE-08 `crank` (settle) [3]
- BE-09 `indexer` + `tables_index` / `seats_index` + `GET /tables*` [4]
- BE-10 `bots` worker + `POST /tables/bot` [5]
- BE-11 Live leaderboard SSE (rank only) [3]
- BE-12 Result route (reveal after Settled) [2]
- BE-13 `progression` worker, league, quests, achievements, `/me*` [3]
- BE-14 Dev progress service + `/dev/*` [3]
- BE-15 Deploy server + Postgres, env, health check [2]

**Integration** (auto-created from `contract`): auth, tokens, prices stream, tables list, table stream, bot table, leaderboard, result, profile, quests, dev progress.

## 9. Frontend screens and state

1. **Home:** dashboard of glass panels: create a table, join with a code, "Play vs bots", featured table, league and balances.
2. **Lobby:** seat ring (2 to 4), entry fee, share link, Start button.
3. **Draft:** the dealt hand of 5, pick 3, lock. 30-second timer.
4. **Live:** 5-minute countdown and live leaderboard. Hidden baskets show only the current rank, not the picks.
5. **Reveal:** all baskets flip at once, then the final ranking.
6. **Result:** payout split and Claim button.
7. **Profile:** league, Gold (USDC), Gems (points), quests, achievements.
8. **Dev Progress** (dev builds only).

`gameStore` holds `tableId`, `status`, `mySeat`, `prices`, `phase`. Transactions go to the base connection for create, join and claim, and to the ER connection for draft. Everything else (lobby, prices, leaderboard, profile) comes from the Express API through `lib/api.ts` and `lib/sse.ts`.

## 10. Two-developer build order

Today is Dec 20, so there are two working days plus the morning of Dec 22.

**Day 1 (Dec 20): foundations, in parallel**

| Dev FE                                          | Dev BE                                                                                               |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| FE-01 Theme and ui kit                          | BE-01 Express + Postgres skeleton and `openapi.yaml` (**publish this first, within the first hour**) |
| FE-02 Wallet, API client, MSW mocks             | BE-03 and BE-04 Anchor basics, delegation, VRF (the biggest unknown)                                 |
| FE-03 Home, FE-04 Lobby, FE-05 Draft (on mocks) | BE-06 prices, BE-02 auth                                                                             |

**Checkpoint 1 (end of Day 1):** one account delegated and dealt. First contracts reach `ready`.

**Day 2 (Dec 21): wire up and play through**

| Dev FE                                                | Dev BE                                                            |
| ----------------------------------------------------- | ----------------------------------------------------------------- |
| FE-06 to FE-09 Deal, Live, Reveal, Result             | BE-05 settle, BE-07 and BE-08 keeper and crank                    |
| Switch mocks to real routes as contracts turn `ready` | BE-09 indexer, BE-10 bots, BE-11 and BE-12 live and result routes |
| FE-10 Bots flow                                       | BE-13 progression (only if the core is solid)                     |

**Checkpoint 2 (midday Dec 21):** a full bot duel runs end to end. Tier = Playable.

**Dec 21 evening and Dec 22 morning: polish and ship**

- FE-11 to FE-15, BE-14 and BE-15, deploy both, record the 60-second demo, write the submission.
- Submit well before 11:00 GMT+1.

**Rule for every session:** start the session in the Progress tab, end it, and read the summary before you stop. The Handoffs section tells you what the other dev needs from you next.

## 11. Cut list if time runs out

Cut in this order:

1. Achievements, then daily quests (FE-12, part of BE-13)
2. Arena League tiers and Gems (keep the plain USDC balance)
3. Event cards ("Blood Moon") and the Watermark
4. Table codes
5. 3-way payout (go winner-takes-all)
6. Cancel flow
7. Pyth

The Dev Progress section is itself cuttable for the public build, but keep it for the team until the end.

**Never cut:** the hidden draft, the VRF deal, the bots, USDC escrow and payout, the live leaderboard.

## 12. Risks

- **Private ER and VRF integration is the biggest unknown.** Get one account delegated and dealt before building anything else. BE-04 must start on Day 1.
- **Load on Dev BE.** The backend developer carries the Anchor program, the server and the keeper. Trigger: if BE-04 is not done by the Day 1 checkpoint, move BE-06, BE-11 and BE-13 to Dev FE (they are simple Express routes). Dev FE should keep the mocks current so they are never blocked while waiting.
- **Privacy leak through Postgres or logs.** No picks in the DB, logs or API before reveal. Add a test that fails if `seats_index.revealed_picks` is non-null before Settled.
- **Keeper trust.** State it openly in the submission.
- **Bot-only demo.** Bots must use the same private flow so the demo is not faked.
- **Backend host.** The keeper needs a long-running process. Confirm the host before Day 2.
- **Reference art.** Style inspiration only. No reference artwork may appear in the shipped app (section 6.8).

## 13. Submission checklist

- Live link that works without setup, with a "play vs bots" button
- 60-second demo that opens with the hidden-draft moment and the VRF deal
- Submission text that names VRF, Private ER and zero-fee transactions
- Mention fit with CoinGecko's Long Tail hackathon (CoinGecko API feeds prices)
- Say plainly: price snapshots are keeper-signed, and Postgres is an index, not the source of truth
- Submit at https://build.magicblock.app/?stage=blitz#submit

## 14. Decisions log

1. **Anchor program owner:** Dev BE. BE-03 to BE-05 stay on the backend track. Because this is the heaviest load, BE-06 (prices), BE-11 (live leaderboard) and BE-13 (progression) are the first tasks to hand to Dev FE if BE-04 slips past the end of Day 1 (see section 12).
2. **Reference images:** style inspiration only. All icons are original (section 6.8).
3. **Currency mapping:** Gold = USDC balance and winnings. Gems = Duel points. Gold is never used for anything that is not money.

No open questions remain.
