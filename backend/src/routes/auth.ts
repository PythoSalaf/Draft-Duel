import { Router } from "express";
import jwt from "jsonwebtoken";
import bs58 from "bs58";
import { ed25519 } from "@noble/curves/ed25519";
import { config } from "../config.js";
import { pool } from "../db/pool.js";
import { validate } from "../middleware/validate.js";
import { nonceQuerySchema, verifyBodySchema } from "../schemas/auth.js";

const router = Router();

// In-memory nonce store: wallet -> { nonce, expiresAt }
const nonces = new Map<string, { nonce: string; expiresAt: number }>();

function makeNonce() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

router.get("/nonce", validate({ query: nonceQuerySchema }), (req, res) => {
  const wallet = String(req.query.wallet);
  const nonce = makeNonce();
  const message = `Draft Duel sign-in\nWallet: ${wallet}\nNonce: ${nonce}`;
  nonces.set(wallet, { nonce, expiresAt: Date.now() + 5 * 60 * 1000 });
  res.json({ nonce, message });
});

router.post("/verify", validate({ body: verifyBodySchema }), async (req, res) => {
  const { wallet, nonce, signature } = req.body as { wallet: string; nonce: string; signature: string };
  const stored = nonces.get(wallet);
  if (!stored || stored.nonce !== nonce || stored.expiresAt < Date.now()) {
    return res.status(400).json({ error: "invalid_or_expired_nonce" });
  }
  nonces.delete(wallet);

  const message = `Draft Duel sign-in\nWallet: ${wallet}\nNonce: ${nonce}`;
  const msgBytes = new TextEncoder().encode(message);

  let pubBytes: Uint8Array;
  let sigBytes: Uint8Array;
  try {
    pubBytes = bs58.decode(wallet);
    sigBytes = bs58.decode(signature);
  } catch {
    return res.status(400).json({ error: "invalid_encoding" });
  }

  const ok = ed25519.verify(sigBytes, msgBytes, pubBytes);
  if (!ok) {
    return res.status(401).json({ error: "invalid_signature" });
  }

  if (pool) {
    try {
      await pool.query(
        "INSERT INTO users(wallet) VALUES ($1) ON CONFLICT (wallet) DO NOTHING",
        [wallet]
      );
    } catch (err) {
      console.error("user upsert failed", err);
    }
  }

  const token = jwt.sign({ wallet }, config.jwtSecret, { expiresIn: "7d" });
  res.json({ token, wallet });
});

export default router;