import { Connection, PublicKey, Keypair } from "@solana/web3.js";
import * as anchor from "@coral-xyz/anchor";
import bs58 from "bs58";
import { config } from "../config.js";

// Base-layer connection (money, escrow, payouts).
export const baseConnection = new Connection(config.solanaRpcUrl, "confirmed");

// MagicBlock Private ER connection (game state). Falls back to base RPC if unset.
export const erConnection = config.erRpcUrl
  ? new Connection(config.erRpcUrl, "confirmed")
  : baseConnection;

export function getProgramId(): PublicKey | null {
  if (!config.programId) return null;
  try {
    return new PublicKey(config.programId);
  } catch {
    return null;
  }
}

export function loadKeypairFromBase58(secret: string): Keypair | null {
  if (!secret) return null;
  try {
    return Keypair.fromSecretKey(bs58.decode(secret));
  } catch {
    return null;
  }
}

export const keeperKeypair = loadKeypairFromBase58(config.keeperKeypair);

// Anchor provider/program factory. The IDL is supplied by Dev BE once the
// program is built (programs/draft_duel/target/idl/draft_duel.json).
// Pass the parsed IDL object in to get a typed Program instance.
export function createProvider(connection: Connection, wallet: anchor.Wallet): anchor.AnchorProvider {
  return new anchor.AnchorProvider(connection, wallet, {
    commitment: "confirmed",
    preflightCommitment: "confirmed",
  });
}

// Anchor 0.30+ reads the program address from the IDL (idl.address).
// Pass a provider that holds the wallet and connection for signing/reading.
export function createProgram<T extends anchor.Idl>(
  idl: T,
  provider: anchor.AnchorProvider
): anchor.Program<T> {
  return new anchor.Program(idl, provider);
}

// Convenience: a read-only provider backed by the keeper keypair (or a dummy
// keypair when none is configured) so server-side reads work without a wallet.
export function getBaseProvider(): anchor.AnchorProvider {
  const kp = keeperKeypair ?? Keypair.generate();
  const wallet = new anchor.Wallet(kp);
  return createProvider(baseConnection, wallet);
}

export function getErProvider(): anchor.AnchorProvider {
  const kp = keeperKeypair ?? Keypair.generate();
  const wallet = new anchor.Wallet(kp);
  return createProvider(erConnection, wallet);
}