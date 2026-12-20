// INT-auth smoke check: nonce -> sign -> verify -> GET /me + GET /me/quests.
// Usage: node scripts/smoke-auth.mjs [baseUrl]
import { Keypair } from "@solana/web3.js";
import { ed25519 } from "@noble/curves/ed25519";
import bs58 from "bs58";

const base = process.argv[2] || process.env.API_URL || "http://localhost:5000";

const kp = Keypair.generate();
const wallet = kp.publicKey.toBase58();

const nonceRes = await fetch(`${base}/auth/nonce?wallet=${encodeURIComponent(wallet)}`);
const nonceBody = await nonceRes.json();
if (!nonceRes.ok || !nonceBody.nonce || !nonceBody.message) {
  throw new Error(`GET /auth/nonce failed: ${nonceRes.status} ${JSON.stringify(nonceBody)}`);
}

const sigBytes = ed25519.sign(new TextEncoder().encode(nonceBody.message), kp.secretKey.slice(0, 32));
const signature = bs58.encode(sigBytes);
const verifyRes = await fetch(`${base}/auth/verify`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ wallet, nonce: nonceBody.nonce, signature }),
});
const verifyBody = await verifyRes.json();
if (!verifyRes.ok || !verifyBody.token) {
  throw new Error(`POST /auth/verify failed: ${verifyRes.status} ${JSON.stringify(verifyBody)}`);
}
console.log(`AUTH OK wallet=${wallet} token=${verifyBody.token.slice(0, 12)}...`);

const auth = { Authorization: `Bearer ${verifyBody.token}` };
const meRes = await fetch(`${base}/me`, { headers: auth });
const meBody = await meRes.json();
console.log("GET /me", meRes.status, JSON.stringify(meBody));

const questsRes = await fetch(`${base}/me/quests`, { headers: auth });
const questsBody = await questsRes.json();
console.log("GET /me/quests", questsRes.status, `${(questsBody.quests ?? []).length} quests`);
