import { AppError } from "@/lib/errors";
import type { Middleware } from "./types";
const BODY_METHODS = ["POST", "PUT", "PATCH"];
export const withJsonBody: Middleware = (handler) => async (req, res) => {
  if (BODY_METHODS.includes(req.method ?? "")) {
    const contentType = req.headers["content-type"];
    if (!contentType || !contentType.includes("application/json"))
      throw new AppError(415, "Content-Type must be application/json");
    const body = req.body;
    if (typeof body !== "object" || body === null || Array.isArray(body))
      throw new AppError(400, "Send a JSON object");
  }
  return handler(req, res);
};
