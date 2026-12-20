-- Seed default quests and achievements (BE-13)
INSERT INTO quests (id, title, xp, target, kind) VALUES
  ('play_5', 'Play 5 tables', 200, 5, 'games_played'),
  ('win_1', 'Win your first table', 300, 1, 'wins'),
  ('win_3', 'Win 3 tables', 500, 3, 'wins'),
  ('claim_payout', 'Claim a payout', 150, 1, 'claims')
ON CONFLICT (id) DO NOTHING;

INSERT INTO achievements (id, title, icon, threshold) VALUES
  ('first_game', 'First Game', 'gem', 1),
  ('first_win', 'First Win', 'shield', 1),
  ('veteran', 'Veteran (10 games)', 'coin', 10),
  ('high_roller', 'High Roller', 'coin_stack', 5)
ON CONFLICT (id) DO NOTHING;
