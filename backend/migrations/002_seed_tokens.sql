INSERT INTO token_pool (token_id, coingecko_id, symbol, name, active) VALUES
  (1, 'bitcoin', 'BTC', 'Bitcoin', true),
  (2, 'ethereum', 'ETH', 'Ethereum', true),
  (3, 'solana', 'SOL', 'Solana', true),
  (4, 'binancecoin', 'BNB', 'BNB', true),
  (5, 'ripple', 'XRP', 'XRP', true),
  (6, 'cardano', 'ADA', 'Cardano', true),
  (7, 'dogecoin', 'DOGE', 'Dogecoin', true),
  (8, 'avalanche-2', 'AVAX', 'Avalanche', true),
  (9, 'polkadot', 'DOT', 'Polkadot', true),
  (10, 'matic-network', 'MATIC', 'Polygon', true)
ON CONFLICT (token_id) DO NOTHING;