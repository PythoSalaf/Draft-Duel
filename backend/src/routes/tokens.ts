import { Router } from "express";
import { getTokens, getPrices, addPriceClient } from "../services/priceFetcher.js";

const router = Router();

router.get("/tokens", (_req, res) => {
  res.json(getTokens());
});

router.get("/prices", (_req, res) => {
  res.json(getPrices());
});

router.get("/prices/stream", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  const send = (event: string, data: unknown) => {
    res.write(`event: ${event}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  send("prices", getPrices());
  const remove = addPriceClient(send);

  req.on("close", () => {
    remove();
    res.end();
  });
});

export default router;