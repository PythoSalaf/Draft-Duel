import "dotenv/config";

export const config = {
  port: Number(process.env.PORT ?? 5000),
  nodeEnv: process.env.NODE_ENV ?? "development",
  devProgress: process.env.DEV_PROGRESS === "true",
  corsOrigin: process.env.CORS_ORIGIN ?? "*",

  databaseUrl: process.env.DATABASE_URL ?? "",

  jwtSecret: process.env.JWT_SECRET ?? "dev-secret-change-me",

  solanaRpcUrl: process.env.SOLANA_RPC_URL ?? "https://api.devnet.solana.com",
  erRpcUrl: process.env.ER_RPC_URL ?? "",
  programId: process.env.PROGRAM_ID ?? "",
  usdcMint: process.env.USDC_MINT ?? "",

  keeperKeypair: process.env.KEEPER_KEYPAIR ?? "",
  botKeypairs: process.env.BOT_KEYPAIRS ?? "",

  coingeckoApiKey: process.env.COINGECKO_API_KEY ?? "",

  devWalletAllowlist: (process.env.DEV_WALLET_ALLOWLIST ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
};