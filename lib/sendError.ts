import type { NextApiResponse } from "next";
import type { FieldError } from "@/types";
export function sendError(res: NextApiResponse, status: number, message: string, details?: FieldError[]) {
  return res.status(status).json({ error: message, ...(details ? { details } : {}) });
}
