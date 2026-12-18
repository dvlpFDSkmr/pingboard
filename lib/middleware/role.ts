import { AppError } from "@/lib/errors";
import { currentUser } from "./auth";
import type { Middleware } from "./types";
export const withRole = (role: "USER" | "ADMIN"): Middleware => (handler) => async (req, res) => {
  if (currentUser(req).role !== role) throw new AppError(403, "Admins only");
  return handler(req, res);
};
