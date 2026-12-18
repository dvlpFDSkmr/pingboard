import { AppError } from "@/lib/errors";
import type { Middleware } from "./types";
export const withMethods = (methods: string[]): Middleware => (handler) => async (req, res) => {
  if (!methods.includes(req.method ?? "")) {
    res.setHeader("Allow", methods.join(", "));
    throw new AppError(405, "Method not allowed");
  }
  return handler(req, res);
};
