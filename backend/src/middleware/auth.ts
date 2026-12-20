import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config.js";

export interface AuthedRequest extends Request {
  user?: { wallet: string };
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "missing_token" });
  }
  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, config.jwtSecret) as { wallet: string };
    req.user = { wallet: payload.wallet };
    next();
  } catch {
    return res.status(401).json({ error: "invalid_token" });
  }
}

// Optional auth: never rejects; falls back to a dev wallet so stub flows proceed.
export function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (header && header.startsWith("Bearer ")) {
    try {
      const payload = jwt.verify(header.slice(7), config.jwtSecret) as { wallet: string };
      req.user = { wallet: payload.wallet };
      return next();
    } catch {
      // fall through to dev wallet
    }
  }
  req.user = { wallet: "dev-wallet" };
  next();
}