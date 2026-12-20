-- Draft Duel initial schema (architecture section 3.3)
CREATE TABLE IF NOT EXISTS users (
  wallet text PRIMARY KEY,
  handle text,
  points int DEFAULT 0,
  league text DEFAULT 'bronze_3',
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS token_pool (
  token_id smallint PRIMARY KEY,
  coingecko_id text NOT NULL,
  symbol text NOT NULL,
  name text NOT NULL,
  icon_url text,
  active bool DEFAULT true
);

CREATE TABLE IF NOT EXISTS price_cache (
  token_id smallint PRIMARY KEY REFERENCES token_pool(token_id),
  usd numeric NOT NULL,
  fetched_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS price_snapshots (
  id bigserial PRIMARY KEY,
  table_pda text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('start','end')),
  prices jsonb NOT NULL,
  fetched_at timestamptz NOT NULL DEFAULT now(),
  keeper_sig text
);

CREATE TABLE IF NOT EXISTS tables_index (
  table_pda text PRIMARY KEY,
  id bigint NOT NULL,
  host text NOT NULL,
  status text NOT NULL,
  entry_fee bigint NOT NULL,
  max_players smallint NOT NULL,
  player_count smallint NOT NULL,
  pot bigint NOT NULL,
  pool smallint[] NOT NULL,
  draft_deadline timestamptz,
  round_end timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS seats_index (
  table_pda text NOT NULL REFERENCES tables_index(table_pda) ON DELETE CASCADE,
  player text NOT NULL,
  is_bot bool DEFAULT false,
  locked bool DEFAULT false,
  rank smallint,
  score_bps bigint,
  claimed bool DEFAULT false,
  revealed_picks smallint[],
  PRIMARY KEY (table_pda, player)
);

CREATE TABLE IF NOT EXISTS chain_events (
  signature text NOT NULL,
  ix_index int NOT NULL,
  slot bigint NOT NULL,
  kind text NOT NULL,
  payload jsonb NOT NULL,
  PRIMARY KEY (signature, ix_index)
);

CREATE TABLE IF NOT EXISTS quests (
  id text PRIMARY KEY,
  title text NOT NULL,
  xp int NOT NULL,
  target int NOT NULL,
  kind text NOT NULL
);

CREATE TABLE IF NOT EXISTS user_quests (
  wallet text NOT NULL REFERENCES users(wallet) ON DELETE CASCADE,
  quest_id text NOT NULL REFERENCES quests(id) ON DELETE CASCADE,
  day date NOT NULL,
  progress int DEFAULT 0,
  done bool DEFAULT false,
  PRIMARY KEY (wallet, quest_id, day)
);

CREATE TABLE IF NOT EXISTS achievements (
  id text PRIMARY KEY,
  title text NOT NULL,
  icon text,
  threshold int
);

CREATE TABLE IF NOT EXISTS user_achievements (
  wallet text NOT NULL REFERENCES users(wallet) ON DELETE CASCADE,
  achievement_id text NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
  earned_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (wallet, achievement_id)
);

-- Dev progress tables
CREATE TABLE IF NOT EXISTS dev_tasks (
  id text PRIMARY KEY,
  track text NOT NULL,
  title text NOT NULL,
  weight int NOT NULL,
  status text NOT NULL,
  depends_on text[] DEFAULT '{}',
  contract text,
  ref text[] DEFAULT '{}',
  owner text NOT NULL,
  done_at timestamptz,
  blocked_reason text
);

CREATE TABLE IF NOT EXISTS dev_sessions (
  id bigserial PRIMARY KEY,
  role text NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  snapshot jsonb
);

CREATE TABLE IF NOT EXISTS dev_session_events (
  id bigserial PRIMARY KEY,
  session_id bigint NOT NULL REFERENCES dev_sessions(id) ON DELETE CASCADE,
  event text NOT NULL,
  payload jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);