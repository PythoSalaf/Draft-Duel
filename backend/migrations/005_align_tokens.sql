-- Align token_pool with the 20 long-tail tokens used by the game UI.
-- token_id 1..20 maps to frontend TOKENS id 0..19.
INSERT INTO token_pool (token_id, coingecko_id, symbol, name, active) VALUES
  (1,  'bonk',              'BONK',    'Bonk', true),
  (2,  'dogwifcoin',        'WIF',     'dogwifhat', true),
  (3,  'popcat',            'POPCAT',  'Popcat', true),
  (4,  'cat-in-a-dogs-world','MEW',    'cat in a dogs world', true),
  (5,  'myro',              'MYRO',    'Myro', true),
  (6,  'book-of-meme',      'BOME',    'Book of Meme', true),
  (7,  'slerf',             'SLERF',   'Slerf', true),
  (8,  'peanut-the-squirrel','PNUT',   'Peanut', true),
  (9,  'goatseus-maximus',  'GOAT',    'Goatseus', true),
  (10, 'moo-deng',          'MOODENG', 'Moo Deng', true),
  (11, 'fwog',              'FWOG',    'Fwog', true),
  (12, 'gigachad',          'GIGA',    'Gigachad', true),
  (13, 'michi',             'MICHI',   'Michi', true),
  (14, 'zerebro',           'ZEREBRO', 'Zerebro', true),
  (15, 'samoyedcoin',       'SAMO',    'Samoyedcoin', true),
  (16, 'wen-4',             'WEN',     'Wen', true),
  (17, 'tensor',            'TNSR',    'Tensor', true),
  (18, 'kamino',            'KMNO',    'Kamino', true),
  (19, 'drift-protocol',    'DRIFT',   'Drift', true),
  (20, 'orca',              'ORCA',    'Orca', true)
ON CONFLICT (token_id) DO UPDATE SET
  coingecko_id = EXCLUDED.coingecko_id,
  symbol = EXCLUDED.symbol,
  name = EXCLUDED.name,
  active = true;

UPDATE token_pool SET active = false WHERE token_id > 20;
