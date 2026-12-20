import fs from "node:fs";
import { PublicKey, SystemProgram } from "@solana/web3.js";
import * as anchor from "@coral-xyz/anchor";
import { getProgramId, getBaseProvider, getErProvider } from "./solana.js";
import { config } from "../config.js";

// Loaded lazily. Dev BE sets this once the IDL is available.
let program: any = null;

export async function initProgram(): Promise<void> {
  const idlPath = (process.env.IDL_PATH || "").trim();
  const pid = getProgramId();
  if (!idlPath || !pid) return;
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
  // Base layer
  async createTable(host: PublicKey, entryFee: bigint, maxPlayers: number) {
    if (!getProgram()) return stubSig("createTable");
    const prog = requireProgram();
    const id = new anchor.BN(Date.now());
    return prog.methods.createTable(id, entryFee.toString(), maxPlayers).accounts({ host }).rpc();
  },

  async joinTable(table: PublicKey, player: PublicKey) {
    if (!getProgram()) return stubSig("joinTable");
    const prog = requireProgram();
    return prog.methods.joinTable().accounts({ table, player }).rpc();
  },

  async claimPayout(table: PublicKey, player: PublicKey) {
    if (!getProgram()) return stubSig("claimPayout");
    const prog = requireProgram();
    return prog.methods.claimPayout().accounts({ table, player }).rpc();
  },

  async cancelTable(table: PublicKey, host: PublicKey) {
    if (!getProgram()) return stubSig("cancelTable");
    const prog = requireProgram();
    return prog.methods.cancelTable().accounts({ table, host }).rpc();
  },

  // ER layer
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