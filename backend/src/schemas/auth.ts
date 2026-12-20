import { z } from "zod";

export const nonceQuerySchema = z.object({
  wallet: z.string().min(32).max(64),
});

export const verifyBodySchema = z.object({
  wallet: z.string().min(32).max(64),
  nonce: z.string().min(8),
  signature: z.string().min(1), // base58 or base64? We accept base58
});