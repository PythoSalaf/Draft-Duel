import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PublicKey, SystemProgram } from "@solana/web3.js";
import * as anchor from "@coral-xyz/anchor";
import { getProgramId, getBaseProvider, getErProvider } from "./solana.js";
import { config } from "../config.js";

// Loaded lazily. Dev BE sets this once the IDL is available.
let program: any = null;

const TOKEN_PROGRAM_ID = new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");
const ASSOCIATED_TOKEN_PROGRAM_ID = new PublicKey("ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL");

function u64Le(id: bigint | number): Buffer {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64LE(BigInt(id));
  return buf;
}

export function deriveConfigPda(programId: PublicKey): PublicKey {
  return PublicKey.findProgramAddressSync([Buffer.from("config")], programId)[0];
}

export function deriveTablePda(programId: PublicKey, id: bigint | number): PublicKey {
  return PublicKey.findProgramAddressSync([Buffer.from("table"), u64Le(id)], programId)[0];
}

export function deriveSeatPda(programId: PublicKey, table: PublicKey, player: PublicKey): PublicKey {
  return PublicKey.findProgramAddressSync(
    [Buffer.from("seat"), table.toBuffer(), player.toBuffer()],
    programId,
  )[0];
}

/** Associated token account address for owner + mint (no extra dependency). */
export function deriveAta(owner: PublicKey, mint: PublicKey): PublicKey {
  return PublicKey.findProgramAddressSync(
    [owner.toBuffer(), TOKEN_PROGRAM_ID.toBuffer(), mint.toBuffer()],
    ASSOCIATED_TOKEN_PROGRAM_ID,
  )[0];
}

function usdcMint(): PublicKey {
  if (!config.usdcMint) {
    throw new Error("USDC_MINT is not set.");
  }
  return new PublicKey(config.usdcMint);
}

export async function initProgram(): Promise<void> {
  const pid = getProgramId();
  if (!pid) return;
  // IDL_PATH wins. Otherwise look for the Anchor build output in the repo.
  const defaultIdl = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "..",
    "..",
    "..",
    "programs",
    "draft_duel",
    "target",
    "idl",
    "draft_duel.json",
  );
  const idlPath = (process.env.IDL_PATH || "").trim() || (fs.existsSync(defaultIdl) ? defaultIdl : "");
  if (!idlPath) return;
  try {
    const raw = fs.readFileSync(idlPath, "utf8");
    const idl = JSON.parse(raw);
    idl.address = pid.toBase58();
    const provider = getBaseProvider();
    program = new anchor.Program(idl, provider);
    console.log("Anchor program loaded from", idlPath);
  } catch (err) {
    console.warn("Failed to load Anchor IDL:", err);
  }
}

export function setProgram(p: any): void {
  program = p;
}

export function getProgram(): any {
  return program;
}

export async function fetchTableState(tablePda: PublicKey): Promise<any | null> {
  const prog = getProgram();
  if (!prog) return null;
  try {
    return await prog.account.table.fetch(tablePda);
  } catch {
    return null;
  }
}

export function requireProgram(): any {
  if (!program) {
    throw new Error("Anchor program not loaded. Set PROGRAM_ID and provide the IDL.");
  }
  return program;
}

function stubSig(name: string): string {
  const sig = `stub_${name}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  console.log(`[STUB] ${name} -> ${sig}`);
  return sig;
}

export const programClient = {
  // Base layer (BE-03)
  async createTable(host: PublicKey, entryFee: bigint, maxPlayers: number) {
    if (!getProgram()) return stubSig("createTable");
    const prog = requireProgram();
    const programId = getProgramId()!;
    const id = Date.now();
    const mint = usdcMint();
    const tablePda = deriveTablePda(programId, id);
    const vault = deriveAta(tablePda, mint);
    return prog.methods
      .createTable(new anchor.BN(id), new anchor.BN(entryFee.toString()), maxPlayers)
      .accounts({
        host,
        config: deriveConfigPda(programId),
        table: tablePda,
        vault,
        usdcMint: mint,
        tokenProgram: TOKEN_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .rpc();
  },

  async joinTable(table: PublicKey, player: PublicKey) {
    if (!getProgram()) return stubSig("joinTable");
    const prog = requireProgram();
    const programId = getProgramId()!;
    const mint = usdcMint();
    return prog.methods
      .joinTable()
      .accounts({
        player,
        config: deriveConfigPda(programId),
        table,
        seat: deriveSeatPda(programId, table, player),
        usdcMint: mint,
        playerTokenAccount: deriveAta(player, mint),
        vault: deriveAta(table, mint),
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .rpc();
  },

  async claimPayout(table: PublicKey, player: PublicKey) {
    if (!getProgram()) return stubSig("claimPayout");
    const prog = requireProgram();
    const programId = getProgramId()!;
    const mint = usdcMint();
    return prog.methods
      .claimPayout()
      .accounts({
        player,
        config: deriveConfigPda(programId),
        table,
        seat: deriveSeatPda(programId, table, player),
        usdcMint: mint,
        vault: deriveAta(table, mint),
        playerTokenAccount: deriveAta(player, mint),
        tokenProgram: TOKEN_PROGRAM_ID,
      })
      .rpc();
  },

  async cancelTable(table: PublicKey, host: PublicKey) {
    if (!getProgram()) return stubSig("cancelTable");
    const prog = requireProgram();
    // cancel_table lands in BE-05 with the ER instructions.
    return prog.methods.cancelTable().accounts({ table, host }).rpc();
  },

  // ER layer (BE-04 / BE-05)
  async startTable(table: PublicKey, host: PublicKey) {
    if (!getProgram()) return stubSig("startTable");
    const prog = requireProgram();
    return prog.methods.startTable().accounts({ table, host }).rpc();
  },

  async requestDeal(table: PublicKey) {
    if (!getProgram()) return stubSig("requestDeal");
    const prog = requireProgram();
    return prog.methods.requestDeal().accounts({ table }).rpc();
  },

  async submitDraft(table: PublicKey, player: PublicKey, picks: number[]) {
    if (!getProgram()) return stubSig("submitDraft");
    const prog = requireProgram();
    return prog.methods.submitDraft(picks).accounts({ table, player }).rpc();
  },

  async lockTable(table: PublicKey, keeper: PublicKey, startPrices: number[]) {
    if (!getProgram()) return stubSig("lockTable");
    const prog = requireProgram();
    return prog.methods.lockTable(startPrices).accounts({ table, keeper }).rpc();
  },

  async settle(table: PublicKey, keeper: PublicKey, endPrices: number[]) {
    if (!getProgram()) return stubSig("settle");
    const prog = requireProgram();
    return prog.methods.settle(endPrices).accounts({ table, keeper }).rpc();
  },
};

// Re-export connections for convenience.
export { baseConnection, erConnection, getProgramId } from "./solana.js";
