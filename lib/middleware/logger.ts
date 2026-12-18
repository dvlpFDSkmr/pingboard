// Adds a request id and logs method, path, status and duration for debugging server-side behaviour.
import { randomUUID } from "crypto";
import type { Middleware } from "./types";
export const withLogger: Middleware = (handler) => async (req, res) => {
  const started = Date.now();
  const incoming = req.headers["x-request-id"];
  const requestId = typeof incoming === "string" && incoming ? incoming : randomUUID().slice(0, 8);
  res.setHeader("x-request-id", requestId);
  res.on("finish", () => {
    console.log(`[${requestId}] ${req.method} ${req.url} → ${res.statusCode} (${Date.now() - started} ms)`);
  });
  return handler(req, res);
};
